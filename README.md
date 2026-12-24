<div align="center">
  <img src="docs/logo.svg" width="128" height="128" alt="Mask Before You Ask logo: a ghost wearing a pink mask">

  <h1>Mask Before You Ask</h1>

  <p>
    Hide names, emails, API keys and card numbers before you paste text into an AI chatbot,
    then put them back into the reply. Everything runs in your browser.
  </p>

  <p>
    <a href="https://mask-before-you-ask.vercel.app"><b>Live demo</b></a>
    &nbsp;·&nbsp;
    <a href="docs/ARCHITECTURE.md">Architecture</a>
    &nbsp;·&nbsp;
    <a href="#faq">FAQ</a>
  </p>

  <p>
    <a href="https://github.com/iamrahulmahato/mask-before-you-ask/actions/workflows/ci.yml"><img src="https://github.com/iamrahulmahato/mask-before-you-ask/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
    <img src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white" alt="TypeScript in strict mode">
    <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Built with Vite">
    <img src="https://img.shields.io/badge/tests-Vitest-6E9F18?logo=vitest&logoColor=white" alt="Tested with Vitest">
    <img src="https://img.shields.io/badge/backend-none-2ea44f" alt="No backend">
  </p>
</div>

![The app: a text box with the ghost mascot, in front of a glowing green circle](docs/screenshot-hero.png)

## Overview

People paste private data into AI chatbots every day: a customer's name and email in a support ticket, an API key in a stack trace, a card number in a refund request. Once it is sent, it cannot be taken back.

Mask Before You Ask replaces each private value with a placeholder such as `[EMAIL_1]` before the text is sent. The AI still understands the message and can help with it. When its reply comes back, the app swaps the placeholders for the original values.

In short:

- **What:** a static web app that masks private data in text and restores it in the AI's reply.
- **How:** seven detectors find the data, a vault maps each value to a placeholder, and a restorer reverses it.
- **Architecture:** Model-View-Controller in the browser, with the layer rules enforced by ESLint.
- **Privacy:** no backend, a Content Security Policy that stops the page from sending data, and a mapping that lives only in memory.
- **Quality:** TypeScript in strict mode, unit tests for every model, and CI on every push.

## Example

You paste:

```text
Hi, I'm Priya Sharma (priya.sharma@example.com).
Server 203.0.113.42 fails with:
db_password=Tr0ub4dor&3
```

The app gives you this to send:

```text
Hi, I'm [PERSON_1] ([EMAIL_1]).
Server [IP_1] fails with:
db_password=[SECRET_1]
```

The AI replies, bending some placeholders the way models often do:

```text
Thanks PERSON_1. The login on [ip_1] fails because [SECRET_1] has expired. Reset it and send the logs to [Email_1].
```

Restore gives back:

```text
Thanks Priya Sharma. The login on 203.0.113.42 fails because Tr0ub4dor&3 has expired. Reset it and send the logs to priya.sharma@example.com.
```

By default, the masked text also starts with one line asking the AI to keep the placeholders unchanged. It can be turned off.

## Features

**Detection**

- Seven detectors: email addresses, phone numbers, credit card numbers, API keys and secrets, IP addresses, person names and custom terms.
- The same value always gets the same placeholder for the whole session, so a conversation with the AI stays consistent. Different spellings of one value, such as `4111 1111 1111 1111` and `4111-1111-1111-1111`, share a placeholder.
- When two matches overlap, the longest one wins.
- Each detection type can be turned on or off.

**Review**

- The original text is shown with each item highlighted and labelled with its placeholder.
- Click a highlight to keep a false positive visible. Click it again to mask it again.
- Add custom terms, such as a company or project name, to mask them wherever they appear.
- Hovering a value lights up its placeholder in the masked text.
- A summary such as "Found 2 emails, 1 secret, and 1 name."

**Restore**

- Works when the AI drops the brackets, changes the capitals, or writes `[PERSON 1]`, `(PERSON_1)` or `[PERSON-1]`.
- Placeholders that are not in the session, such as one the AI made up, are flagged and left as they are.
- A session vault table shows each placeholder and the value it hides.

**Everyday use**

- "Try an example" fills in sample text, and "Try a sample reply" builds a pretend AI answer, so both steps can be tried without a chatbot.
- Copy buttons for the masked and the restored text.
- "Clear everything" wipes the text, the mapping, custom terms and kept values, after a second click.
- The page warns before the tab closes while a mapping exists.

**Accessibility**

- Labelled inputs, a skip link, and keyboard support, including Ctrl or Cmd + Enter to mask and restore.
- Type labels are shown as text, not only as colour.
- The summary and the restore notice are announced to screen readers.
- No animation when the system asks for reduced motion.

![The review window: original text with labelled highlights, the masked text and the detection settings](docs/screenshot-review.png)

## What it detects

| Type | Placeholder | Finds | Leaves alone |
| --- | --- | --- | --- |
| Email | `[EMAIL_1]` | `priya.sharma@example.com` | `@handle`, `user@localhost`, `priya@` |
| Phone | `[PHONE_1]` | `+44 20 7946 0958`, `(212) 555-0147`, `020 7946 0958`, `06 12 34 56 78`, and digits after words like "phone:" or "call me at" | Dates, order and invoice numbers, plain runs of digits, versions, times, IP addresses |
| Card | `[CARD_1]` | 13 to 19 digits that pass the Luhn check and start with 2 to 6 | Numbers that fail the Luhn check, mixed separators, parts of longer numbers |
| Secret | `[SECRET_1]` | AWS access key IDs, GitHub tokens, OpenAI-style `sk-` keys, Stripe keys, JWTs, private key blocks, and values after `password=`, `secret:`, `token:`, `api_key=` or `Bearer` | Everyday words like "the secret to good soup", and values under 4 characters |
| IP | `[IP_1]` | IPv4 and IPv6, including `::1` and `2001:db8::1` | Octets over 255, version strings like `1.2.3.4.5`, times, MAC addresses, `std::vector` |
| Person | `[PERSON_1]` | Full names, then later mentions of each part of a full name | Places and companies, and common words such as "Hope" or "mark" |
| Custom term | `[TERM_1]` | Your terms as whole words, in any capitalisation | The same letters inside a longer word, such as "Ava" in "Java" |

Names are found with [compromise](https://github.com/spencermountain/compromise), a small rule-based NLP library that runs in the browser. Titles stay visible (`Dr. [PERSON_1]`), because they help the AI and identify nobody.

## Privacy and security

| Measure | What it does |
| --- | --- |
| No backend | The app is a set of static files. There is no server, analytics, external font or CDN. |
| Content Security Policy | The production build sets `connect-src 'none'`, so the browser blocks every `fetch`, XHR, WebSocket and beacon from the page. |
| Trusted Types | The same policy makes the browser reject `innerHTML` with a plain string. |
| No HTML injection | User text reaches the page only through `textContent` and DOM nodes. An ESLint rule bans `innerHTML`, `outerHTML`, `insertAdjacentHTML` and `document.write`. |
| Memory only | The mapping is a JavaScript object and is never written to `localStorage`. Closing the tab erases it. |
| HTTP headers | On Vercel, `vercel.json` adds `frame-ancestors 'none'`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` and `Permissions-Policy`. |
| Fake test data | Tests and examples use documented fakes. Token-shaped fakes are joined from parts, so GitHub secret scanning never sees a full token. |

The full policy:

```text
default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; font-src 'self';
connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none';
require-trusted-types-for 'script'; trusted-types 'none'
```

A small Vite plugin adds it at build time only, because the dev server needs inline scripts and a WebSocket for hot reload.

## Architecture

The app uses Model-View-Controller entirely in the browser.

| Layer | Job | Rule, enforced by ESLint |
| --- | --- | --- |
| Models | Detection, placeholders, the mapping, settings | No DOM, storage or network, and no imports from views or controllers |
| Views | Render the UI and report what the user does | No business logic, and only type imports from models |
| Controllers | Take a user action, call the models and pass the result to a view | No DOM access |

```mermaid
flowchart LR
    User((User)) -- "clicks, typing" --> Views
    Views -- "user action" --> Controllers
    Controllers -- "call" --> Models
    Models -. "change event" .-> Controllers
    Controllers -- "render(state)" --> Views
```

Each detector is its own class behind a shared `Detector` interface. The engine only sees that interface, so adding a detector does not change the engine. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) has the full diagrams, what happens on each click, and the reasons behind each design decision.

```text
src/
  main.ts            Creates the models, views and controllers and connects them
  models/            Detectors, MaskingEngine, PlaceholderVault, Restorer, SettingsModel
  views/             MaskView, RestoreView, SettingsView, the mascot and visual effects
  controllers/       MaskController, RestoreController, SettingsController
  styles/main.css    All styles
tests/               Unit tests for the models
docs/                Architecture notes, screenshots and the logo
```

## Tech stack

| Tool | Why |
| --- | --- |
| TypeScript, strict mode | Catches mistakes at build time. `noUncheckedIndexedAccess` is on as well. |
| Vite | Dev server with hot reload and a small static build. |
| Plain HTML and CSS | Three views do not need a framework, and plain TypeScript makes the MVC split easy to see. |
| compromise | Name detection in the browser, with no model download. |
| Fontsource | Bundles the Ubuntu fonts, so no request goes to a font CDN. |
| Vitest | Unit tests that share Vite's config. |
| ESLint with typescript-eslint | Type-aware rules, plus rules that keep the MVC layers apart. |
| GitHub Actions, Vercel, GitHub Pages | Lint, test and build on every push, and static hosting. |

## Getting started

Requires Node.js 20.19 or newer.

```bash
git clone https://github.com/iamrahulmahato/mask-before-you-ask.git
cd mask-before-you-ask
npm install
npm run dev
```

Then open http://localhost:5173.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm test` | Runs the unit tests once |
| `npm run test:watch` | Runs the tests on every change |
| `npm run lint` | ESLint, including the MVC layer rules |
| `npm run typecheck` | TypeScript check without a build |
| `npm run build` | Type-checks and builds into `dist/` |
| `npm run preview` | Serves the build with the Content Security Policy on |

## Testing

Unit tests cover every model:

- **Detectors:** each has cases it must find and cases it must leave alone, such as dates for the phone detector.
- **Masking engine:** the same value gets the same placeholder, overlaps keep the longest match, turned-off types are skipped, and kept values stay visible.
- **Vault, settings and restorer:** numbering, normalisation, clearing, and every placeholder variant the restorer accepts.
- **Round trip:** masking and then restoring gives back the original text exactly.
- **Performance:** 100 KB of text is masked in under 5 seconds.

CI runs lint, the tests and the build on every push and pull request.

## Deployment

- **Vercel** builds every push to `main` and serves `dist/` with the headers in `vercel.json`.
- **GitHub Pages** gets a second copy from the GitHub Actions workflow.

Both are static hosts. The Content Security Policy is part of the page, so it applies on both.

## Limitations

- Detection is pattern-based and can miss things, such as unusual formats, names compromise does not know, or secrets without a keyword in front. Always read the masked text before you send it.
- Name detection works best on English text and can mark some capitalised words as names.
- The mapping lives in one tab. Reloading or closing the tab loses it.
- "Priya Sharma" and a later "Priya" are different values, so they get different placeholders.
- Masking removes identifiers, not meaning. A detailed description can still identify someone.
- Only the Vercel copy blocks being embedded in other sites. GitHub Pages cannot send that header.
- Tested in Chrome.

## Roadmap

- A browser extension that masks text in the chatbot's own text box and restores replies in place.
- Name and address detection with a small AI model running in the browser, for better results in more languages.
- More detectors, such as postal addresses and IBANs.
- An optional encrypted export of the mapping, so a conversation can be restored later.

## FAQ

<details>
<summary><b>Why is there no backend?</b></summary>

The whole point is that private text stays on the device. Any server, even a careful one, would have to be trusted with exactly the data the user wants to protect. Running everything in the browser removes that question, and the app can be hosted as static files.

</details>

<details>
<summary><b>How do you know no data leaves the browser?</b></summary>

No code sends data, and the browser enforces it as well. The production build sets a Content Security Policy with `connect-src 'none'`, so `fetch`, XHR and WebSockets are blocked even if a dependency tried to use them. The browser's network tab shows the page loading its own files and nothing else.

</details>

<details>
<summary><b>How does MVC work without a framework?</b></summary>

Models are plain TypeScript classes that hold the logic and data. Views own the DOM: they render state and report user actions through methods such as `onMask(handler)`. Controllers connect the two. `main.ts` creates everything and wires it together, and ESLint rules stop a model from touching the DOM or a view from calling model code.

</details>

<details>
<summary><b>How does the same value always get the same placeholder?</b></summary>

`PlaceholderVault` keeps two maps: value to placeholder, and placeholder to value. It normalises a value before looking it up: lower case for emails and names, digits only for phones and cards. So `Priya@Example.com` and `priya@example.com` share `[EMAIL_1]`, and the numbering carries on across messages in the same session.

</details>

<details>
<summary><b>What happens when two detectors match overlapping text?</b></summary>

The engine keeps the longest match, because it is usually the more complete reading: an email beats a name found inside it. Ties go to the earlier position, then to the detector listed first. Values the user chose to keep visible are resolved last, so they can never hide a different secret that overlaps them.

</details>

<details>
<summary><b>How do you avoid false positives, like dates flagged as phone numbers?</b></summary>

Each detector checks more than the shape. The phone detector accepts only known formats, rejects dates, and ignores numbers after words like "order" or "invoice". Card numbers must pass the Luhn checksum and start with a real card network digit. Every detector has tests for text it must leave alone.

</details>

<details>
<summary><b>What if the AI changes the placeholders?</b></summary>

The restorer accepts common changes: missing brackets, other bracket types, lower case, and a space or hyphen instead of the underscore. To avoid changing normal prose like "term 1 of the contract", a token without brackets must be upper case or use `_` or `-`. Placeholders that are not in the vault are flagged instead of guessed.

</details>

<details>
<summary><b>How are names detected, and why not an AI model?</b></summary>

Names come from compromise, a small rule-based NLP library. It runs in the browser with no model download and no server, which keeps the privacy promise. It misses some names, so the app also searches for each part of a full name it finds, and users can add custom terms. A small in-browser model is on the roadmap.

</details>

<details>
<summary><b>How do you prevent XSS when showing pasted text?</b></summary>

User text only ever reaches the page through `textContent` and DOM nodes, never as HTML. ESLint bans `innerHTML` and similar APIs, and the Content Security Policy turns on Trusted Types, so the browser would reject `innerHTML` with a plain string even if one slipped through.

</details>

<details>
<summary><b>Why keep the mapping in memory instead of localStorage?</b></summary>

`localStorage` would leave private values on disk after the tab is closed. In memory, closing the tab erases them. The cost is that a reload loses the mapping, so the page warns before it closes while a mapping exists.

</details>

<details>
<summary><b>How would you add a new detector, for example for IBANs?</b></summary>

Write an `IbanDetector` class that implements `Detector`, add `IBAN` to `ENTITY_INFO` in `types.ts`, and add the detector to the list in `main.ts`. TypeScript then points to the one switch that needs a new case: how the vault normalises values. Give the type a colour in `main.css` and write a test file with cases to find and to ignore. The settings toggle, the summary and the restorer pick up the new type from `ENTITY_INFO`.

</details>

<details>
<summary><b>How is it tested?</b></summary>

Vitest covers every model. Each detector has cases it must find and cases it must leave alone. Other tests check placeholder numbering, the overlap rules, every placeholder variant the restorer accepts, a full mask-then-restore round trip, and that 100 KB of text is masked in under 5 seconds. CI runs lint, the tests and the build on every push.

</details>

<details>
<summary><b>Why no UI framework?</b></summary>

The UI has three views and a few dozen elements. A framework would add a dependency and a layer between the code and the DOM. Plain TypeScript keeps the bundle small and makes the MVC split easy to see.

</details>

<details>
<summary><b>How do the fake secrets in the tests avoid GitHub secret scanning?</b></summary>

Examples use values that are documented as fake, such as AWS's `AKIAIOSFODNN7EXAMPLE` and the `4111 1111 1111 1111` test card. Token-shaped test values are joined from parts at runtime, so the source never contains a complete token.

</details>

<details>
<summary><b>What would you improve next?</b></summary>

A browser extension that works inside the chatbot's own text box, a small in-browser model for better name and address detection, and more detectors such as IBANs. The roadmap above lists them.

</details>

## Author

Built by **Rahul Mahato** ([@iamrahulmahato](https://github.com/iamrahulmahato)). If this project helped you, a star on the repo is appreciated.
