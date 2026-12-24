import type { SectionKind } from "../headings";

/**
 * The résumé on the desk is a flat list of blocks. Each block is one line of text with a role.
 * A flat list keeps editing simple: split, merge, move and change role are all one small step,
 * and no text can get lost inside a structure we guessed wrong.
 */
export type BlockRole =
  | "name"
  /** Job title or one-line description under the name. */
  | "title"
  | "contact"
  | "heading"
  /** First line of a job, a degree or a project. */
  | "entry"
  /** Dates that belong to the entry above. Shown at the right edge of its line. */
  | "dates"
  /** Company, college, place: any other short line of an entry. */
  | "detail"
  | "bullet"
  | "text";

export interface Block {
  id: string;
  role: BlockRole;
  text: string;
  /** Which kind of section a heading opens. */
  kind?: SectionKind;
}

export interface Sheet {
  blocks: Block[];
}
