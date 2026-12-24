# Mask Before You Ask

Hide names, emails, phone numbers, API keys and card numbers before you paste text into an AI chatbot, then put them back into the reply. Everything runs in your browser.

Live demo: [mask-before-you-ask.vercel.app](https://mask-before-you-ask.vercel.app)

![The text box with the ghost mascot](docs/screenshot-hero.png)

![Original text with labelled highlights, the masked text and the detection settings](docs/screenshot-review.png)

## The problem

People paste private data into AI chatbots: a customer's name and email in a support ticket, an API key in a stack trace, a card number in a refund request. Once it is sent, it is out of their hands.

This app replaces each private value with a placeholder such as `[EMAIL_1]` before you send the text. The AI can still help, because it sees the structure of the message. When you paste its reply back, the placeholders turn back into your values.

## Features

- Finds email addresses, phone numbers, credit card numbers (checked with the Luhn algorithm), IPv4 and IPv6 addresses, person names (with [compromise](https://github.com/spencermountain/compromise)) and custom terms you add.
- Finds API keys and secrets: AWS, GitHub, OpenAI-style `sk-` and Stripe keys, JWTs, private key blocks, and values after words like `password=` or `token:`.
- The same value always gets the same placeholder for the whole session, so a conversation with the AI stays consistent.
- Dates, order numbers, versions and times are not flagged as phone numbers. When two matches overlap, the longest wins.
- The original text is shown with each item highlighted and labelled by type. Click a highlight to keep a false positive visible.
- Restore still works when the AI drops the brackets, changes the capitals or writes `[PERSON 1]`. Placeholders it does not know are flagged.
- "Try an example" fills in sample text, and "Try a sample reply" builds a pretend AI answer, so both steps can be tried without a chatbot.
- Each detection type can be turned off. An optional first line asks the AI to keep the placeholders unchanged.
- A summary such as "Found 2 emails, 1 secret, and 1 name.", copy buttons for both results, and a "Clear everything" button.
- Keyboard support (Ctrl or Cmd + Enter to mask and restore), labelled inputs, type labels shown as text and not only as colour, and no animation when the system asks for reduced motion.

## Privacy guarantee

Your text never leaves your device.

- There is no backend, analytics, external font or CDN. The app is a set of static files.
- The production build sets a Content Security Policy with `connect-src 'none'`, so the browser blocks every `fetch`, XHR and WebSocket from the page.
- The placeholder map is kept in memory and never written to `localStorage`. Closing the tab erases it, and the page warns you first.
- User text is shown with `textContent` and DOM nodes only. A lint rule bans `innerHTML`, and Trusted Types in the policy make the browser reject it too.

## How it works

1. You paste text and click Mask.
2. Each enabled detector returns the spans it thinks are private. The masking engine drops the ones you chose to keep visible, keeps the longest where two overlap, and gets a placeholder for each value from the vault.
3. You copy the masked text and send it to the AI.
4. You paste the reply and click Restore. The restorer finds placeholder-like tokens and puts the original values back.

The code uses the Model-View-Controller pattern in the browser. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains the layers, what happens on each click and the design decisions.

## Tech stack

- TypeScript in strict mode, built with Vite
- Plain HTML and CSS, no UI framework
- compromise for name detection
- Ubuntu and Ubuntu Mono fonts, bundled with Fontsource
- Vitest for unit tests, ESLint with typescript-eslint
- GitHub Actions for CI, hosted on Vercel and GitHub Pages

## Run it locally

Requires Node.js 20.19 or newer.

```bash
npm install
npm run dev        # development server at http://localhost:5173
npm test           # unit tests
npm run lint       # ESLint, including the MVC layer rules
npm run build      # type-check and build into dist/
npm run preview    # serve the build, with the Content Security Policy on
```

The dev server runs without the Content Security Policy, because it needs inline scripts and a WebSocket for hot reload. Use `npm run preview` to test the app as it is deployed.

## Deployment

Vercel builds every push to `main` and serves `dist/`. `vercel.json` adds HTTP security headers, including `frame-ancestors 'none'`. The GitHub Actions workflow runs lint, tests and the build on every push, and also deploys `main` to GitHub Pages.

## Limitations

- Detection is pattern-based and can miss things, such as unusual formats, names compromise does not know, or secrets without a keyword in front. Always read the masked text before you send it.
- Name detection works best on English text and can mark some capitalised words as names.
- The mapping lives in one tab. Reloading or closing the tab loses it.
- "Priya Sharma" and a later "Priya" are different values, so they get different placeholders.
- Masking removes identifiers, not meaning. A detailed description can still identify someone.
- Only the Vercel copy blocks being embedded in other sites. GitHub Pages cannot send that header, and a `<meta>` policy cannot set `frame-ancestors`.

## Future ideas

- A browser extension that masks text in the chatbot's text box and restores replies in place.
- Name and address detection with a small AI model running in the browser, for better results in more languages.
- More detectors, such as postal addresses and IBANs.
- An optional encrypted export of the mapping, so a conversation can be restored later.
