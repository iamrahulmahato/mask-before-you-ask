# Mask Before You Ask

Hide names, emails, phone numbers, API keys and card numbers before you paste text into an AI chatbot, then put them back into the reply. Everything runs in your browser.

**Live demo: [mask-before-you-ask.vercel.app](https://mask-before-you-ask.vercel.app)**

<!-- Replace with a short GIF of the full flow (example, mask, copy, sample reply, restore), e.g. docs/demo.gif -->
![Mask Before You Ask: the hero with the text box and the ghost mascot](docs/screenshot-hero.png)

![The review window: original text with labelled highlights, masked text and detection settings](docs/screenshot-review.png)

## The problem

People paste private data into ChatGPT and similar tools every day: a customer's name and email in a support ticket, an API key in a stack trace, a card number in a refund request. Once it is sent, it is out of your hands.

Mask Before You Ask swaps each private value for a placeholder such as `[EMAIL_1]` or `[PERSON_1]` before you send the text. The AI can still help, because it sees the structure of your message. When you paste its reply back, the placeholders turn into your real values again.

## Features

- **Seven detectors**: email addresses, phone numbers (common international formats), credit card numbers (checked with the Luhn algorithm), API keys and secrets (AWS, GitHub, OpenAI-style `sk-`, Stripe, JWTs, private key blocks, and values after `password=`, `secret=`, `token:` and similar), IPv4 and IPv6 addresses, person names (with [compromise](https://github.com/spencermountain/compromise)), and your own custom terms.
- **Consistent placeholders**: the same value always gets the same placeholder, across the whole session. If "Priya" appears three times, all three become the same placeholder, so a whole conversation with the AI stays consistent.
- **Fewer false positives**: dates, order numbers, invoice references, version numbers and times are not flagged as phone numbers. When two matches overlap, the longest one wins.
- **Review before sending**: the original text is shown with every item highlighted and labelled by type. Click a highlight to keep it visible (for false positives), click again to mask it again.
- **Tolerant restore**: works when the AI drops the brackets, changes the capitals, or writes `[PERSON 1]` or `(PERSON_1)`. Placeholders it does not recognise are flagged.
- **Try it in 10 seconds**: "Try an example" fills in sample text, and "Try a sample reply" builds a pretend AI answer from your placeholders, so you can test Restore without visiting a chatbot.
- **Settings**: turn each detection type on or off, add custom terms, and choose whether to add a line asking the AI to keep the placeholders unchanged.
- **Summary and copy buttons**: "Found 2 emails, 1 secret, and 1 name." plus one-click copy for the masked and the restored text.
- **Clear everything**: wipes the text, the mapping, custom terms and kept values (it asks for a second click first).
- **Accessible**: labelled inputs, full keyboard support (Ctrl/Cmd + Enter to mask and restore), type labels shown as text and not only as colour, and all animation switched off when the system asks for reduced motion. Checked with axe-core: no violations.

## Privacy guarantee

Your text never leaves your device.

- **No backend.** The app is a set of static files. There is no server to send anything to, no analytics, and no external fonts or CDNs (fonts are bundled).
- **The browser enforces it.** The production build ships a Content Security Policy with `default-src 'self'` and `connect-src 'none'`, so the browser itself blocks `fetch`, XHR, WebSockets and beacons from the page.
- **Memory only.** The placeholder map is kept in a JavaScript object and never written to `localStorage`. Closing the tab erases it, and the page warns you before that happens.
- **No HTML injection.** User text reaches the page only through `textContent` and DOM nodes. An ESLint rule bans `innerHTML`, and the policy's Trusted Types setting makes the browser reject it as well.

## How it works

1. You paste text and click **Mask**.
2. Each enabled detector returns the spans it thinks are private. The masking engine drops spans you chose to keep visible, keeps the longest span where two overlap, and asks the vault for a placeholder for each value.
3. The vault returns the existing placeholder for a value it has seen before, or creates the next one (`[EMAIL_1]`, `[EMAIL_2]`...).
4. You copy the masked text and send it to the AI.
5. You paste the reply and click **Restore**. The restorer finds placeholder-like tokens, looks them up in the vault and swaps in the original values.

The code follows the Model-View-Controller pattern in the browser. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for diagrams and the reasons behind each design decision.

## Tech stack

| Part | Choice |
| --- | --- |
| Language | TypeScript in strict mode |
| Build and dev server | Vite |
| UI | Plain HTML and CSS, no framework |
| Name detection | compromise (rule-based NLP that runs in the browser) |
| Fonts | Ubuntu and Ubuntu Mono, bundled with Fontsource |
| Tests | Vitest (165 unit tests for the models) |
| Linting | ESLint with typescript-eslint, plus rules that enforce the MVC layers |
| CI and hosting | GitHub Actions and GitHub Pages |

## Run it locally

You need Node.js 20.19 or newer (CI uses Node 24).

```bash
npm install
npm run dev        # development server at http://localhost:5173
npm test           # unit tests
npm run lint       # ESLint, including the architecture rules
npm run build      # type-check and production build into dist/
npm run preview    # serve the production build, with the Content Security Policy active
```

The Content Security Policy is only added to the production build, because the dev server needs inline scripts and a WebSocket for hot reload. Use `npm run preview` to see the app exactly as it is deployed.

## Deployment

- **Vercel** builds the app with `npm run build` and serves `dist/`. `vercel.json` adds HTTP security headers, including `frame-ancestors 'none'` so no other site can embed the app in a frame.
- **GitHub Actions** (`.github/workflows/ci.yml`) runs lint, tests and the build on every push and pull request, and deploys `main` to GitHub Pages as a second copy.

The main Content Security Policy is written into the page itself at build time, so both hosts enforce it.

## Limitations

- **Detection can miss things.** It is pattern-based. Unusual formats, names that compromise does not know, and secrets without a keyword in front of them can slip through. **Always read the masked text before you send it.**
- **Name detection is English-focused.** compromise works best on English text, and it can mark some capitalised words as names. Click a highlight to keep a false positive visible.
- **The mapping lives in one tab.** Reloading or closing the tab loses it, so a reply can only be restored in the tab that masked the text.
- **Partial mentions get their own placeholder.** "Priya Sharma" and a later "Priya" are different values, so they become `[PERSON_1]` and `[PERSON_2]`.
- **The AI can still infer context.** Masking removes identifiers, not meaning. A detailed description of a person can identify them without a name.
- **Framing protection is Vercel only.** A `<meta>` policy cannot set `frame-ancestors`, and GitHub Pages cannot send custom headers, so only the Vercel copy blocks being embedded in other sites.

## Future ideas

- A browser extension that masks text inside the ChatGPT or Claude text box and restores replies in place.
- AI-based name and address detection with a small model running locally in the browser (for example through WebGPU), for better recall in any language.
- More detectors: postal addresses, IBANs, national ID numbers.
- Optional encrypted export of the mapping, so a conversation can be restored on another day.
