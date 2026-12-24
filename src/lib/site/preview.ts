import { designList } from "./designs";
import type { SitePage } from "./page";
import bridge from "./parts/preview.js?raw";
import themeScript from "./parts/theme.js?raw";

/**
 * The preview shows the same page that gets downloaded. Only the paths differ: typefaces come from this site,
 * and pictures are handed over as messages, because the frame may not reach into our storage.
 */

const NOTHING = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E";

export interface PreviewPage {
  body: string;
  css: string;
}

export function previewOf(page: SitePage, origin: string): PreviewPage {
  return {
    // Quotes inside texts are always escaped, so this can only match a real picture.
    body: page.body.replace(/ src="(images\/[^"]+)"/g, ` src="${NOTHING}" data-file="$1"`),
    css: page.css.replace(/url\("fonts\//g, `url("${origin}/fonts/`),
  };
}

/** The design can change while the frame stays, so it holds the scripts of all of them. */
const scripts = [themeScript, ...new Set(designList.map((design) => design.script ?? ""))].join("\n");

/** The first document of the frame. Later versions are sent as messages. */
export function frameOf(page: SitePage, origin: string, { isStill = false, theme }: { isStill?: boolean; theme?: "light" | "dark" } = {}): string {
  const { body, css } = previewOf(page, origin);
  const style = isStill ? "html{overflow:hidden}" : "header#top,section[id],article[id]{cursor:pointer}";
  return `<!doctype html><html lang="en"${theme ? ` data-theme="${theme}"` : ""}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Preview</title><style id="site-styles">${css}</style><style>${style}</style><script>${scripts}</script></head><body>${body}<script>${bridge}</script></body></html>`;
}
