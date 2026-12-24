/**
 * Builds HTML in which nothing a visitor typed can become code.
 *
 *   html`<h1>${name}</h1>`   the name is always escaped
 *
 * Only a value made by `html` itself goes in unchanged, so forgetting to escape is not possible.
 * Attributes must stand in double quotes. Links go through `safeUrl` first.
 */

export class Html {
  constructor(readonly text: string) {}
  toString() {
    return this.text;
  }
}

type Value = Html | string | number | null | undefined | false | Value[];

const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
/** Control characters are not allowed in HTML, not even escaped. Tabs and line breaks are fine. */
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\ufffe\uffff]/g;

export const escapeHtml = (text: string) => text.replace(CONTROL, "").replace(/[&<>"']/g, (letter) => ENTITIES[letter]);

function write(value: Value): string {
  if (value instanceof Html) return value.text;
  if (Array.isArray(value)) return value.map(write).join("");
  if (value === null || value === undefined || value === false) return "";
  return escapeHtml(String(value));
}

export function html(parts: TemplateStringsArray, ...values: Value[]): Html {
  return new Html(parts.reduce((text, part, index) => text + write(values[index - 1]) + part));
}

export const joined = (values: (Html | string)[], between: string) => new Html(values.map(write).join(escapeHtml(between)));

/** Data for search engines. "</script>" inside a value would end the script, so "<" is written as a code. */
export const jsonForScript = (data: unknown) => new Html(JSON.stringify(data).replace(CONTROL, "").replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029"));

const ALLOWED = new Set(["http:", "https:", "mailto:", "tel:"]);

/**
 * Returns the address when it is a web page, an email address or a phone number, and null for everything else.
 * "javascript:", "data:" and hidden forms such as "java\nscript:" never get through, because the browser's own parser decides.
 */
export function safeUrl(address: string): string | null {
  const text = address.trim();
  if (!text || text.length > 2000) return null;
  const withScheme = /^[a-z][a-z\d+.-]*:/i.test(text) && !/^[\w.-]+:\d+(?:\/|$)/.test(text) ? text : text.startsWith("//") ? `https:${text}` : `https://${text}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return null;
  }
  if (!ALLOWED.has(url.protocol)) return null;
  const isWeb = url.protocol === "http:" || url.protocol === "https:";
  if (isWeb && !/^(?:[^.]+\.)+[^.]{2,}$|^localhost$/.test(url.hostname)) return null;
  // A name and password in front of the host are only used to make a false address look real.
  if (isWeb && (url.username || url.password)) return null;
  return url.href;
}
