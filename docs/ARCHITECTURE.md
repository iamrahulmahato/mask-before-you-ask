# Architecture

Mask Before You Ask is a static TypeScript app. It uses the Model-View-Controller (MVC) pattern, entirely in the browser.

## MVC in this app

| Layer | Job | Rule |
| --- | --- | --- |
| Model | Logic and data: detection, placeholders, the mapping, settings | Never touches the DOM, storage or network |
| View | Renders the UI and reports what the user does | No business logic. May import model types, never model code |
| Controller | Takes a user action, calls the model and passes the result to the view | Does not touch the DOM |

Every action follows the same path: user action → view → controller → model → controller → view.

```mermaid
flowchart LR
    User((User))

    subgraph Views["Views (DOM only)"]
        MV[MaskView]
        RV[RestoreView]
        SV[SettingsView]
    end

    subgraph Controllers
        MC[MaskController]
        RC[RestoreController]
        SC[SettingsController]
    end

    subgraph Models["Models (no DOM)"]
        ME[MaskingEngine]
        D["Detectors (7)"]
        PV[PlaceholderVault]
        R[Restorer]
        SM[SettingsModel]
    end

    User -- "clicks, typing" --> Views
    MV -- "onMask(text)" --> MC
    RV -- "onRestore(reply)" --> RC
    SV -- "onToggleType, onAddTerm" --> SC

    MC --> ME
    ME --> D
    ME --> PV
    ME --> SM
    RC --> R
    R --> PV
    SC --> SM

    MC -- "render(state)" --> MV
    RC -- "render(state)" --> RV
    SC -- "render(state)" --> SV

    SM -. "change event" .-> MC
    SM -. "change event" .-> SC
    PV -. "change event" .-> RC
```

Solid arrows are direct calls. Dotted arrows are change events: the vault and the settings extend a small `Observable` class, and controllers subscribe to them. This is how a settings change masks the text again without the settings code knowing about masking.

### How the rules are enforced

`eslint.config.js` has rules per folder, so code that breaks the layers fails the lint step:

- `src/models/` may not use `window`, `document`, `localStorage`, `fetch` or similar globals, and may not import views or controllers.
- `src/views/` may import only types from models, and may not import controllers.
- `src/controllers/` may not use `document`.
- All of `src/` is banned from `innerHTML`, `outerHTML`, `insertAdjacentHTML` and `document.write`.

## Folders and files

```
src/
  main.ts                 Creates the models, views and controllers and connects them
  models/
    types.ts              Shared types, and ENTITY_INFO: the data types and their labels
    Observable.ts         Small observer base class for the vault and the settings
    overlaps.ts           pickLongest(): keeps the longest of overlapping matches
    detectors/
      Detector.ts         The shared interface and helpers
      EmailDetector.ts    One class per kind of data
      PhoneDetector.ts
      CreditCardDetector.ts
      ApiKeyDetector.ts
      IpAddressDetector.ts
      NameDetector.ts
      CustomTermDetector.ts
    MaskingEngine.ts      Runs the detectors, resolves overlaps, gets placeholders
    PlaceholderVault.ts   Placeholder to original value, in memory only
    Restorer.ts           Puts original values back into the AI reply
    SettingsModel.ts      Enabled types, custom terms, kept-visible values, instruction toggle
    samples.ts            The example text and the sample AI reply
  views/
    MaskView.ts           Text box, review panes, summary, copy and clear buttons
    RestoreView.ts        Reply box, restored text, warnings, vault table, leave-page warning
    SettingsView.ts       Detection switches, custom terms, kept-visible list
    StarDropView.ts       The "Made by" card (no model, so no controller)
    dom.ts                Small DOM helpers: query, h, svg, icon, copyText
    components/Mascot.ts  The ghost mascot. It has moods, and views choose which one to show
    effects/              Decoration: particles, ribbons, typewriter, scramble
  controllers/
    MaskController.ts
    RestoreController.ts
    SettingsController.ts
  styles/main.css         All styles, including the reduced-motion rules
tests/                    Vitest unit tests for the models
```

Views attach to elements that already exist in `index.html` instead of building the page from strings. This keeps the markup readable and lets the Content Security Policy stay strict.

## What happens when the user clicks Mask

```mermaid
sequenceDiagram
    actor User
    participant MV as MaskView
    participant MC as MaskController
    participant ME as MaskingEngine
    participant D as Detectors
    participant PV as PlaceholderVault

    User->>MV: clicks Mask (or Ctrl+Enter)
    MV->>MC: onMask(text)
    MC->>MC: empty text? ask view to show a hint and stop
    MC->>ME: mask(text)
    ME->>D: detect(text) for each enabled detector
    D-->>ME: matches (type, start, end, value)
    ME->>ME: split off kept-visible values, keep the longest of overlaps
    ME->>PV: placeholderFor(type, value) for each match
    PV-->>ME: existing or new placeholder, e.g. [EMAIL_1]
    ME-->>MC: MaskResult (segments, masked text, counts)
    MC->>MC: build view state (summary sentence, chips)
    MC->>MV: render(state, animate)
    MV-->>User: highlights, masked text, mascot puts its mask on
```

1. `MaskView` catches the submit and calls the handler the controller registered with `onMask`.
2. `MaskController` checks that the text is not empty, keeps it so settings changes can mask it again, and calls `MaskingEngine.mask()`.
3. The engine runs every enabled detector. Each returns a list of `Match` objects.
4. Matches the user chose to keep visible are set aside. `pickLongest()` resolves overlaps in the rest: longest first, then the earlier position, then detector order.
5. For each match, `PlaceholderVault.placeholderFor()` returns the existing placeholder or creates the next one. Values are normalised first (lower case for emails and names, digits only for phones and cards), so different spellings share a placeholder.
6. The engine returns `segments`, the input split into plain, masked and kept pieces. Both panes are drawn from this one list. It also returns the exact text to copy, with the optional instruction line.
7. The controller builds the summary sentence with `summarize()` and calls `MaskView.render()`, which builds the highlights with DOM nodes and `textContent`.

## What happens when the user clicks Restore

```mermaid
sequenceDiagram
    actor User
    participant RV as RestoreView
    participant RC as RestoreController
    participant R as Restorer
    participant PV as PlaceholderVault

    User->>RV: pastes the AI reply, clicks Restore
    RV->>RC: onRestore(reply)
    RC->>R: restore(reply)
    R->>R: find tokens like [EMAIL_1], EMAIL_1, [email 1], (PERSON-1)
    R->>PV: find("EMAIL_1")
    PV-->>R: original value, or nothing
    R-->>RC: RestoreResult (text, segments, unknown placeholders)
    RC->>RV: render(result)
    RV-->>User: restored text, warning for unknown placeholders
```

1. `RestoreView` passes the reply text to the controller through `onRestore`.
2. `RestoreController` calls `Restorer.restore()`.
3. One regular expression finds every token that looks like a known type followed by a number: with or without brackets, in any case, with `_`, `-`, a space or nothing in between.
4. To avoid changing normal prose such as "term 1 of the contract", a token without brackets must be upper case or use `_` or `-`.
5. Brackets are removed only when they pair up, so the `)` in "(ask PERSON_1)" stays.
6. Tokens that are not in the vault, and bracketed tokens with unknown types such as `[NAME_1]`, are listed as unknown and left as they are.
7. The view shows the restored text with each value highlighted in its type colour, and a warning for anything unknown.

## Design decisions

**Client-side only.** The app promises that private text stays on the device. A server would have to be trusted with exactly the data the user wants to protect. Running everything in the browser removes that question. MVC still applies, because it is about separating responsibilities, not about where a server is.

**A Content Security Policy in the production build.** `connect-src 'none'` makes the browser enforce the "no network" promise, even if a dependency later tries to send data. `require-trusted-types-for 'script'` makes the browser reject `innerHTML` with plain strings, which backs up the lint rule. A small Vite plugin adds the policy on `vite build` only, because the dev server needs inline scripts and a WebSocket. The build avoids `data:` URLs so the policy can stay strict.

**No UI framework.** The UI has three views and a few dozen elements. A framework would add a dependency and a layer between the code and the DOM. Plain TypeScript shows the MVC split directly and keeps the bundle small; compromise is most of it.

**One class per detector.** Every detector implements the same two-member `Detector` interface. The engine does not know which detectors exist; `main.ts` passes in a list. A new detector is one new file and one line in that list, and it can be tested on its own. A new kind of data also needs an entry in `ENTITY_INFO`, a case in the vault's normalisation (TypeScript points to it) and a colour in `main.css`.

**Longest match wins.** A longer span is usually the more complete reading: `priya@example.com` beats a name match on `priya` inside it. Masked spans are chosen before kept-visible ones, so a value the user chose to show cannot hide a different secret that overlaps it.

**Memory only.** `localStorage` would leave private values on disk after the tab closes. The cost is that a reload loses the mapping, so the page warns before it closes.

**Fake test data.** Test and example values are reserved or documented fakes: AWS's `AKIAIOSFODNN7EXAMPLE`, the 4111 1111 1111 1111 test card, `example.com` and 555-01xx numbers. Token-shaped fakes are joined from parts at runtime, so the source never holds a complete token and GitHub secret scanning does not block pushes.
