# Onesheet

Turn a résumé, a GitHub username or just your name into a finished portfolio website that you own, in about ten minutes.

| Light | Dark |
| --- | --- |
| ![Onesheet in the light theme: a hand press with a sheet above the hinge and the same name upside down in wood type below it](docs/light.png) | ![The same press in the dark theme, with a tomato red sheet](docs/dark.png) |

**Try it:** https://onesheet-portfolio.vercel.app (free, no account, nothing you add is uploaded)

## What it does

- Starts from whatever you have: your name, a résumé (PDF, Word or text), a public GitHub profile, or a sample to play with.
- Gives you drawers for a first line, About, projects, experience, skills, education, awards, writing and contact. You choose the order, hide what you do not need, and click on the page to edit that part.
- Tells you in plain words what is missing, for example a project without a result.
- Has four designs that do not look like each other: a newspaper front page, a station sign, a computer printout and a cut-paper flyer. Each comes in three colours, light and dark.
- Shows the real page while you type, as wide as a computer, a tablet or a phone.
- Hands you the finished site as a ZIP (HTML, CSS, a small script, pictures, typefaces, a README and a GitHub Pages workflow) or as one HTML file. It works with a double click, prints well, and asks no other website for anything.
- Explains how to publish it for free on Netlify, GitHub Pages or Vercel.
- With your own API key (Google Gemini, OpenAI, Anthropic or any compatible server), it can suggest clearer sentences. You accept or reject every one. Everything else works without a key.

## How it works

Everything runs in the browser. There is no server code.

1. `src/lib/documents` and `src/lib/resume` read a résumé. `src/lib/draft` turns it, or a GitHub profile, into a draft. Every word comes from the source. Private details such as a date of birth are left out, and the visitor is told.
2. `src/lib/site` turns a draft into a website. Pages are built with a small `html` function that escapes every value by default, and links go through `safeUrl`, which only lets `http`, `https`, `mailto` and `tel` pass. `tests/site.test.ts` fills every field with hostile text to prove it.
3. The preview is the same page in a sandboxed frame without access to the site around it. New versions reach it as messages.
4. `src/lib/press` is the hand press on the first page: wood blocks with weight, an ink roller, and paper that bends over its hinge. It draws on one canvas and sleeps when nothing moves.

### Add your own design

A design is three things in `src/lib/site/templates`: a file with the markup, a style sheet, and one line in `src/lib/site/designs.ts`. The style sheet you edit is the file people download, so please keep it readable.

## Privacy

Your draft and your pictures stay in your browser, and one button deletes them. There are no cookies and no analytics. If you ask for a GitHub profile or connect an AI, your browser talks straight to GitHub or to that provider. The details are on the [privacy page](https://onesheet-portfolio.vercel.app/privacy).

## Run it on your computer

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
git clone https://github.com/Fhiroj93/onesheet-portfolio.git
cd onesheet-portfolio
corepack enable        # makes pnpm available
pnpm install
pnpm dev               # open http://localhost:3000
```

There are no environment variables to set. Before you send a change, run `pnpm check` (lint, types, unit tests, build). The browser tests run with `pnpm build` and then `pnpm e2e`.

## Put your own copy online

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/Fhiroj93/onesheet-portfolio)

Change the name, the address and the links in `src/config/site.ts`. That is the only file with personal details in it.

## Where things are

```
src/app              pages, styles, social image
src/components       press (first screen), wall (designs), studio (editor)
src/lib/draft        the draft, importers, saving, hints
src/lib/site         designs, page builder, download, preview
src/lib/press        the hand press
src/lib/ai           talks to the AI provider of the visitor
src/lib/assistant    prompts, and the check for invented facts
tests, e2e           unit tests and browser tests
```

## Help out

Good first contributions are listed in [ROADMAP.md](ROADMAP.md), and [CONTRIBUTING.md](CONTRIBUTING.md) explains the steps. A new colour for one of the designs is a nice first pull request: it is one line.

## Licence

The code is under the [MIT licence](LICENSE). The typefaces are under the SIL Open Font License, see `public/fonts/OFL.txt`. The websites you make with Onesheet belong to you.

Made by [Fhiroj Shaik](https://github.com/Fhiroj93). They also teach free [AI courses](https://learn-with-fhiroj-courses.netlify.app/) and make videos on [YouTube](https://www.youtube.com/@lwf_123f) and [Instagram](https://www.instagram.com/learn.with.fhiroj/). Questions? Write to [fhirojshaik231@gmail.com](mailto:fhirojshaik231@gmail.com).
