import type { Draft } from "../draft/types";
import { coloursOf, DESIGNS } from "./designs";
import { escapeHtml, html, jsonForScript, type Html } from "./html";
import base from "./parts/base.css?raw";
import theme from "./parts/theme.js?raw";
import { viewOf, type SiteView } from "./view";

/** Puts one site together: a page, a style sheet and a small script. All paths are relative, so it works in any folder. */

export interface SitePage {
  view: SiteView;
  html: string;
  /** Only what stands inside <body>, for the preview. */
  body: string;
  css: string;
  js: string;
}

function head(view: SiteView, draft: Draft): Html {
  const { paper } = coloursOf(draft.design).values;
  const address = view.address?.replace(/(?<!\/)$/, "/");
  const [light, dark] = draft.design.mode === "light" ? [paper[0], paper[0]] : draft.design.mode === "dark" ? [paper[1], paper[1]] : paper;
  const person = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: view.name,
    ...(view.role && { jobTitle: view.role }),
    ...(address && { url: address }),
    ...(view.links.length && { sameAs: view.links.map((link) => link.href) }),
  };
  return html`<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${view.title}</title>
<meta name="description" content="${view.description}">
<meta name="author" content="${view.name}">
${light === dark ? html`<meta name="theme-color" content="${light}">` : html`<meta name="theme-color" content="${light}" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="${dark}" media="(prefers-color-scheme: dark)">`}
<meta property="og:type" content="website">
<meta property="og:title" content="${view.title}">
<meta property="og:description" content="${view.description}">
${address ? html`<meta property="og:url" content="${address}">
<meta property="og:image" content="${address}share.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${view.title}">
<link rel="canonical" href="${address}">` : ""}
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="styles.css">
<script src="script.js"></script>
<script type="application/ld+json">${jsonForScript(person)}</script>`;
}

function stylesOf(draft: Draft): string {
  const design = DESIGNS[draft.design.template];
  const colours = coloursOf(draft.design);
  const scheme = draft.design.mode === "both" ? "light dark" : draft.design.mode;
  const names = Object.entries(colours.values).map(([name, [light, dark]]) => `  --${name}: ${draft.design.mode === "both" ? `light-dark(${light}, ${dark})` : draft.design.mode === "dark" ? dark : light};`);
  const faces = design.faces.map(({ file, family, weight }) => `@font-face {\n  font-family: "${family}";\n  src: url("fonts/${file}") format("woff2");\n  font-weight: ${weight};\n  font-display: swap;\n}`);
  return [`/* ${design.name}, in the colours "${colours.name}". Change the colours here${draft.design.mode === "both" ? ": first for light, then for dark" : ""}. */\n:root {\n  color-scheme: ${scheme};\n${names.join("\n")}\n}`, ...faces, base.trim(), design.styles.trim(), ""].join("\n\n");
}

/** Empty lines are left by parts that are not on this page. */
const tidy = (text: string) => text.replace(/\n\s*\n+/g, "\n");

export function pageOf(draft: Draft, now: Date, files?: Map<string, string>): SitePage {
  const view = viewOf(draft, now, files);
  const design = DESIGNS[draft.design.template];
  const inner = html`<a class="skip" href="#main">Skip to the content</a>${design.body(view, { hasBothThemes: draft.design.mode === "both" })}`;
  const body = tidy(inner.text).trim();
  const page = html`<!doctype html>
<html lang="en">
<head>
${head(view, draft)}
</head>
<body>`;
  return { view, body, html: `${tidy(page.text)}\n${body}\n</body>\n</html>\n`, css: stylesOf(draft), js: [draft.design.mode === "both" && theme, design.script].filter(Boolean).join("\n") || "// This page needs no script.\n" };
}

/** The small picture in the browser tab: the initials on the paper of the page. */
export function faviconOf(view: SiteView, draft: Draft): string {
  const { paper, ink } = coloursOf(draft.design).values;
  const side = draft.design.mode === "dark" ? 1 : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="${ink[side]}"/><text x="32" y="33" fill="${paper[side]}" font-family="Georgia, serif" font-weight="700" font-size="${view.initials.length > 1 ? 32 : 42}" text-anchor="middle" dominant-baseline="central">${escapeHtml(view.initials)}</text></svg>\n`;
}
