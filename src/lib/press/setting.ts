/**
 * Works out how a name is set in wood type: where it breaks, how large each line is and where every block stands.
 * Like on old posters, each line gets the size that fills the width.
 */

/** The space a text takes at a type size of 1. */
export interface Extent {
  width: number;
  ascent: number;
  descent: number;
}
export type Measure = (text: string) => Extent;

export interface TypeBlock {
  text: string;
  /** Left edge, from the left end of the line. */
  x: number;
  width: number;
}

export interface TypeLine {
  text: string;
  size: number;
  width: number;
  ascent: number;
  descent: number;
  blocks: TypeBlock[];
}

export interface NameSetting {
  lines: TypeLine[];
  width: number;
  height: number;
  /** Space between two lines. */
  gap: number;
}

const MOST_LINES = 3;
const MOST_WORDS = 8;
/** Lines of one poster may differ in size, but not wildly. */
const BIGGEST_JUMP = 2.2;
/** Wood around the letter, above and below, as a part of the type size. */
export const SHOULDER = 0.045;

/** Letters of these scripts are written in one stroke, so a word is one block. */
const JOINED = /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Mongolian}\p{Script=Nko}]/u;
/** After this sign an Indian letter melts into the next one. */
const VIRAMA = /[\u094d\u09cd\u0a4d\u0acd\u0b4d\u0c4d\u0ccd\u0d4d]$/;
export const isRightToLeft = (text: string) => /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/u.test(text);

/** Splits a text into the pieces a printer would keep as single blocks. */
export function piecesOf(text: string): string[] {
  if (JOINED.test(text)) return text.split(/(\s+)/).filter(Boolean);
  const pieces: string[] = [];
  for (const { segment } of new Intl.Segmenter("en", { granularity: "grapheme" }).segment(text)) {
    if (pieces.length && VIRAMA.test(pieces[pieces.length - 1])) pieces[pieces.length - 1] += segment;
    else pieces.push(segment);
  }
  return pieces;
}

/** Every way to put the words on at most `most` lines, in their order. */
export function breakings(words: string[], most: number): string[][] {
  if (most <= 1 || words.length <= 1) return [[words.join(" ")]];
  const result = [[words.join(" ")]];
  for (let cut = 1; cut < words.length; cut++) {
    for (const rest of breakings(words.slice(cut), most - 1)) result.push([words.slice(0, cut).join(" "), ...rest]);
  }
  return result;
}

/** Wood type came in fixed sizes. With steps, the blocks keep their size while somebody types. */
const STEP = Math.log(1.055);
const fixedSize = (size: number) => Math.exp(Math.floor(Math.log(size) / STEP + 1e-6) * STEP);

function setLine(text: string, size: number, extent: Extent, measure: Measure): TypeLine {
  const pieces = piecesOf(text);
  const blocks: TypeBlock[] = [];
  let before = "";
  let x = 0;
  for (const piece of pieces) {
    // Measured with everything in front of it, so letters stand as close as the typeface wants them.
    const width = (measure(before + piece).width - (before ? measure(before).width : 0)) * size;
    blocks.push({ text: piece, x, width });
    before += piece;
    x += width;
  }
  if (isRightToLeft(text)) for (const block of blocks) block.x = x - block.x - block.width;
  return { text, size, width: x, ascent: extent.ascent * size, descent: extent.descent * size, blocks };
}

export function setName(name: string, box: { width: number; height: number }, measure: Measure): NameSetting {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const all = words.length > MOST_WORDS ? [...words.slice(0, MOST_WORDS - 1), words.slice(MOST_WORDS - 1).join(" ")] : words;
  if (!all.length) return { lines: [], width: 0, height: 0, gap: 0 };

  let best: { rows: string[]; sizes: number[]; extents: Extent[]; area: number } | undefined;
  for (const rows of breakings(all, MOST_LINES)) {
    const extents = rows.map(measure);
    const heights = extents.map(({ ascent, descent }) => ascent + descent + SHOULDER * 2);
    const widest = extents.map(({ width }) => box.width / Math.max(width, 0.2));
    const smallest = Math.min(...widest);
    const wanted = widest.map((size) => Math.min(size, smallest * BIGGEST_JUMP));
    const tall = wanted.reduce((sum, size, index) => sum + size * heights[index], 0);
    const sizes = wanted.map((size) => fixedSize(size * Math.min(1, box.height / tall)));
    const area = sizes.reduce((sum, size, index) => sum + size * size * extents[index].width * heights[index], 0);
    if (!best || area > best.area * 1.03) best = { rows, sizes, extents, area };
  }
  const { rows, sizes, extents } = best as NonNullable<typeof best>;
  const lines = rows.map((row, index) => setLine(row, sizes[index], extents[index], measure));
  const gap = 2;
  return {
    lines,
    gap,
    width: Math.max(...lines.map((line) => line.width)),
    height: lines.reduce((sum, line) => sum + line.ascent + line.descent + line.size * SHOULDER * 2, 0) + gap * (lines.length - 1),
  };
}
