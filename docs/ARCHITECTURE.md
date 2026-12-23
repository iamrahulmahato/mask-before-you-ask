# Architecture

Mask Before You Ask is a static web app written in TypeScript. It uses the Model-View-Controller (MVC) pattern, entirely in the browser.

## MVC in this app

| Layer | Job | Rule |
| --- | --- | --- |
| **Model** | All logic and data: detection, placeholders, the mapping, settings | Never touches the DOM, storage or network |
| **View** | Renders the UI and reports what the user does | No business logic; may import model *types*, never model code |
| **Controller** | Connects the two: takes a user action, calls the model, gives the result to the view | Does not touch the DOM itself |

Every interaction follows the same path: **user action → view → controller → model → controller → view**.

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

Solid arrows are direct calls. Dotted arrows are change events: models extend a small `Observable` class, and controllers subscribe to them. That is how a settings change re-masks the text instantly without the settings code knowing the masking code exists.

### The rules are enforced, not just documented

`eslint.config.js` contains rules per folder, so breaking the architecture fails the build:

- `src/models/**` may not use `window`, `document`, `localStorage`, `fetch` and similar globals, and may not import views or controllers.
- `src/views/**` may import only *types* from models (`import type`), never model code, and may not import controllers.
- `src/controllers/**` may not use `document`.
- All of `src/` is banned from `innerHTML`, `outerHTML`, `insertAdjacentHTML` and `document.write`.

## Folders and files

```
src/
  main.ts                 Composition root: creates models, views and controllers and wires them together
  models/
    types.ts              Shared types and ENTITY_INFO, the list of data types and their labels
    Observable.ts         Tiny observer base class used by the vault and the settings
    overlaps.ts           pickLongest(): keeps the longest of overlapping matches
    detectors/
      Detector.ts         The shared interface, plus small helpers every detector uses
      EmailDetector.ts    One class per kind of data...
      PhoneDetector.ts
      CreditCardDetector.ts
      ApiKeyDetector.ts
      IpAddressDetector.ts
      NameDetector.ts
      CustomTermDetector.ts
    MaskingEngine.ts      Runs detectors, resolves overlaps, asks the vault for placeholders
    PlaceholderVault.ts   Placeholder <-> original value, in memory only
    Restorer.ts           Puts original values back into the AI reply
    SettingsModel.ts      Enabled types, custom terms, kept-visible values, instruction toggle
    samples.ts            The "Try an example" text and the sample AI reply builder
  views/
    MaskView.ts           Hero text box, review panes, summary, copy and clear buttons
    RestoreView.ts        Reply box, restored output, warnings, vault table, leave-page guard
    SettingsView.ts       Detection switches, custom terms, kept-visible list
    StarDropView.ts       The "Made by" card that drops down once per visit (no model, so no controller)
    dom.ts                Safe DOM helpers (query, h, svg, copyText)
    components/Mascot.ts  The ghost mascot; it only knows moods, views decide which one
    effects/              Decorative motion: particles, ribbons, typewriter, scramble
  controllers/
    MaskController.ts
    RestoreController.ts
    SettingsController.ts
  styles/main.css         All styling, including the reduced-motion override
tests/                    Vitest unit tests for every model
```

Views bind to elements that already exist in `index.html` instead of building the page from strings. This keeps the markup readable and lets the CSP stay strict.

## What happens when the user clicks "Mask"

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

1. `MaskView` hears the submit and calls the handler the controller registered with `onMask`.
2. `MaskController` checks the text is not empty, remembers it (so settings changes can re-mask it), and calls `MaskingEngine.mask()`.
3. The engine runs every enabled detector. Each returns a list of `Match` objects.
4. Matches whose value the user kept visible are set aside. `pickLongest()` resolves overlaps among the rest: longest first, then earlier position, then detector order.
5. For each remaining match the engine asks `PlaceholderVault.placeholderFor()`, which normalises the value (lower case for emails and names, digits only for phones and cards) so different spellings share one placeholder.
6. The engine returns `segments`: the input split into plain, masked and kept pieces. One list drives both panes. It also returns the exact text to copy, including the optional instruction line.
7. The controller turns the counts into a sentence with `summarize()` and calls `MaskView.render()`, which builds the highlights with DOM nodes and `textContent` and plays the animation.

## What happens when the user clicks "Restore"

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

1. `RestoreView` reports the reply text through `onRestore`.
2. `RestoreController` passes it to `Restorer.restore()`.
3. One regular expression finds every token that looks like a known placeholder type followed by a number, with or without brackets, in any capitalisation, with `_`, `-`, a space or nothing in between.
4. To avoid replacing normal prose ("term 1 of the contract"), a token without brackets must be upper case or use `_` or `-`.
5. Brackets are only removed when they pair up, so the `)` in "(ask PERSON_1)" stays.
6. Tokens that are not in the vault, and bracketed shapes with unknown types such as `[NAME_1]`, are collected as unknown placeholders and left untouched.
7. The view shows the restored text with each value highlighted in its type colour, plus a warning listing anything unknown.

## Key design decisions

**Client-side only.** The whole promise is that private text stays on the device. Any server, even a well-meaning one, would mean trusting it with exactly the data the user is trying to protect. Running everything in the browser removes that question. MVC still applies: it is about separating responsibilities, not about where the server is.

**A Content Security Policy in the production build.** Saying "we make no network requests" is a claim; `connect-src 'none'` makes the browser enforce it, even against a future dependency that tries to phone home. `require-trusted-types-for 'script'` makes the browser reject `innerHTML` with plain strings, which backs up the lint rule at runtime. The policy is injected by a small Vite plugin that only runs on `vite build`, because the dev server needs inline scripts and a WebSocket for hot reload. Build settings avoid `data:` URLs so the policy can stay strict.

**No UI framework.** The UI has three views and a few dozen elements. A framework would add a dependency, a build step and a layer between the code and the DOM. Plain TypeScript shows the MVC split directly, which is the point of the project, and keeps the bundle small (compromise is most of it).

**One class per detector.** Every detector implements the same two-member `Detector` interface. The engine does not know which detectors exist; `main.ts` passes in a list. Adding a postal-address detector means one new file and one line in that list. Each detector can be tested on its own, with "should catch" and "should not catch" cases.

**Longest match wins on overlap.** A longer span is almost always the more complete reading: `priya@example.com` beats a name match on `priya` inside it. Masked spans are picked before kept-visible ones, so a value the user chose to show can never shield a different secret that overlaps it.

**The mapping is in memory only.** `localStorage` would leave private values on disk after the tab closes. The trade-off is that a reload loses the mapping, so the page warns before it closes while a mapping exists.

**Fake secrets that scanners ignore.** Test and example values are obviously fake (AWS's documented `AKIAIOSFODNN7EXAMPLE`, the 4111 1111 1111 1111 test card, `example.com`, 555-01xx numbers). Token-shaped fakes are assembled from parts at runtime, so the source never contains a complete token and GitHub secret scanning does not block pushes.
