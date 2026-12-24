import type { Draft } from "../draft/types";
import { DESIGNS } from "./designs";
import { faviconOf, pageOf, type SitePage } from "./page";
import licence from "./parts/ofl.txt?raw";
import workflow from "./parts/pages.yml?raw";
import { fileName, pictureFiles, type SiteView } from "./view";

/** Collects everything a visitor downloads: the page, its pictures and typefaces, and what GitHub needs to publish it. */

export interface SiteFile {
  path: string;
  data: string | Uint8Array;
}

/** Where the files come from. In the browser that is the network and the picture store, in a test it is the disk. */
export interface Sources {
  font(file: string): Promise<Uint8Array>;
  picture(id: string): Promise<{ data: Uint8Array; type: string } | null>;
  /** The picture that chat apps and social networks show for a link. */
  share(draft: Draft, view: SiteView): Promise<Uint8Array | null>;
}

const ENDINGS: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png", "image/svg+xml": "svg", "image/gif": "gif", "image/avif": "avif" };
const TYPES = Object.fromEntries(Object.entries(ENDINGS).map(([type, ending]) => [ending, type]));

export const siteName = (view: Pick<SiteView, "name">) => `${fileName(view.name === "Your name" ? "" : view.name, "my")}-portfolio`;

function readme(view: SiteView, draft: Draft): string {
  const heading = view.name.replace(/[\\`*_{}[\]<>#|]/g, "\\$&");
  return `# ${heading}

This folder is a complete website. Double-click \`index.html\` to see it.

## Put it online

**Without an account:** open https://app.netlify.com/drop and drag this whole folder onto the page. Claim the site with a free account to keep it.

**With GitHub, free and without an end date:**

1. Create a new public repository on https://github.com/new
2. Choose "uploading an existing file" and drag everything in this folder into the window. Then press "Commit changes".
3. Open Settings, then Pages. Under "Source" choose "Deploy from a branch", then the branch \`main\` and the folder \`/ (root)\`. Press "Save".
4. After a minute the address of your site appears on the same page.

If you push with git, you can choose "GitHub Actions" as the source instead. The file \`.github/workflows/pages.yml\` does the rest.

## What is in here

- \`index.html\` holds all texts
- \`styles.css\` holds the looks. The colours are at the top.
- \`script.js\` ${draft.design.mode === "both" ? "remembers light or dark" : "is a small helper"}. The page works without it.
- \`images\` and \`fonts\` hold the pictures and typefaces. Nothing is loaded from other websites.
- \`share.png\` is the picture people see when somebody shares your link
${view.address ? "" : `
When you know the address of your site, open the page in Onesheet again, fill it in under "Take it home" and download once more. Link previews need it.
`}
The typefaces are free under the SIL Open Font License, see \`fonts/OFL.txt\`.
`;
}

/** The same page for GitHub Pages, Netlify, Vercel or a double click. */
export async function filesOf(draft: Draft, sources: Sources, now: Date): Promise<{ page: SitePage; files: SiteFile[] }> {
  const wanted = pictureFiles(draft);
  const pictures = new Map((await Promise.all([...wanted.keys()].map(async (id) => [id, await sources.picture(id)] as const))).filter((entry): entry is [string, { data: Uint8Array; type: string }] => entry[1] !== null));
  const paths = pictureFiles(draft, Object.fromEntries([...pictures].map(([id, { type }]) => [id, ENDINGS[type] ?? "webp"])));
  // A picture that got lost must not leave a broken frame on the page.
  for (const id of wanted.keys()) if (!pictures.has(id)) paths.delete(id);

  const page = pageOf(draft, now, paths);
  const { faces } = DESIGNS[draft.design.template];
  const share = await sources.share(draft, page.view);
  const isShown = (path: string) => page.body.includes(`"${path}"`);
  const files: SiteFile[] = [
    { path: "index.html", data: page.html },
    { path: "styles.css", data: page.css },
    { path: "script.js", data: page.js },
    { path: "favicon.svg", data: faviconOf(page.view, draft) },
    ...(share ? [{ path: "share.png", data: share }] : []),
    ...[...pictures].flatMap(([id, { data }]) => {
      const path = paths.get(id) as string;
      return isShown(path) ? [{ path, data }] : [];
    }),
    ...(await Promise.all(faces.map(async ({ file }) => ({ path: `fonts/${file}`, data: await sources.font(file) })))),
    { path: "fonts/OFL.txt", data: `${faces.map((face) => face.by).join("\n")}\n\n${licence}` },
    { path: "README.md", data: readme(page.view, draft) },
    // Without this file GitHub Pages runs every site through a program called Jekyll.
    { path: ".nojekyll", data: "" },
    { path: ".github/workflows/pages.yml", data: workflow },
  ];
  return { page, files };
}

const base64 = (data: Uint8Array) => {
  let text = "";
  for (let start = 0; start < data.length; start += 32_768) text += String.fromCharCode(...data.subarray(start, start + 32_768));
  return btoa(text);
};
const bytes = (data: string | Uint8Array) => (typeof data === "string" ? new TextEncoder().encode(data) : data);
const inline = ({ path, data }: SiteFile) => `data:${path.endsWith(".woff2") ? "font/woff2" : (TYPES[path.split(".").at(-1) ?? ""] ?? "application/octet-stream")};base64,${base64(bytes(data))}`;

/** Everything in one HTML file, for an email or a memory stick. */
export function oneFile({ page, files }: { page: SitePage; files: SiteFile[] }): string {
  const find = (path: string) => files.find((file) => file.path === path);
  const css = page.css.replace(/url\("(fonts\/[^"]+)"\)/g, (whole, path: string) => {
    const file = find(path);
    return file ? `url("${inline(file)}")` : whole;
  });
  const icon = find("favicon.svg");
  // Functions as replacements, because a "$&" in somebody's text must stay a "$&".
  return page.html
    .replace(/<meta property="og:image[^>]*>\n?/g, "")
    .replace('<link rel="stylesheet" href="styles.css">', () => `<style>\n${css}</style>`)
    .replace('<script src="script.js"></script>', () => `<script>\n${page.js}</script>`)
    .replace('href="favicon.svg"', () => `href="${icon ? inline(icon) : "data:,"}"`)
    .replace(/ src="(images\/[^"]+)"/g, (whole, path: string) => {
      const file = find(path);
      return file ? ` src="${inline(file)}"` : whole;
    });
}

export async function zipOf(files: SiteFile[]): Promise<Blob> {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  // The files stand at the top, because "Extract all" already makes a folder with the name of the ZIP.
  for (const { path, data } of files) zip.file(path, data);
  return zip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
}
