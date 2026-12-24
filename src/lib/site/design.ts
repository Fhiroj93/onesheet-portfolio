import type { TemplateId } from "../draft/types";
import type { Html } from "./html";
import type { SiteView } from "./view";

/** What a design has to bring. A new one is a file with markup, a style sheet and a line in designs.ts. */

export interface Typeface {
  /** File in public/fonts, copied into the finished site. */
  file: string;
  family: string;
  weight: string;
  /** The copyright line of its licence. */
  by: string;
}

export interface Colours {
  id: string;
  name: string;
  /** Each colour for light and for dark. `paper` and `ink` must be there. */
  values: Record<"paper" | "ink", [light: string, dark: string]> & Record<string, [light: string, dark: string]>;
}

export interface Design {
  id: TemplateId;
  name: string;
  /** What it looks like, in a few words. */
  look: string;
  /** Who it suits. */
  suits: string;
  faces: Typeface[];
  /** The first one is used when nothing is chosen. */
  colours: [Colours, ...Colours[]];
  styles: string;
  /** A small script of its own, if the design needs one. The page must work without it. */
  script?: string;
  body(view: SiteView, options: { hasBothThemes: boolean }): Html;
}
