import type { SheetText } from "./print";
import { setName, type Measure } from "./setting";
import { fontFor, type Pen } from "./surface";

/** Decides how large the name, the line below it and the sheet are, so that the press fits into every window. */

export interface PressPlace {
  width: number;
  height: number;
  /** The middle of the hinge, from the upper edge of the canvas. */
  hinge: number;
  /** From the middle of the hinge to the edge of the sheet. */
  inner: number;
  /** How far the sheet reaches from there. */
  length: number;
}

const measureWith =
  (pen: Pen): Measure =>
  (text) => {
    pen.font = fontFor(text, 100);
    const { width, actualBoundingBoxAscent, actualBoundingBoxDescent } = pen.measureText(text);
    return { width: width / 100, ascent: Math.max(0.3, actualBoundingBoxAscent / 100), descent: Math.max(0, actualBoundingBoxDescent / 100) };
  };

/** Breaks a text into lines, in the font that the pen holds. */
function wrap(pen: Pen, text: string, most: number): string[] {
  const words = text.split(" ");
  const widthOf = (from: number, to?: number) => pen.measureText(words.slice(from, to).join(" ")).width;
  const lines = [""];
  for (const word of words) {
    const longer = `${lines[lines.length - 1]} ${word}`.trim();
    if (pen.measureText(longer).width <= most || !lines[lines.length - 1]) lines[lines.length - 1] = longer;
    else lines.push(word);
  }
  if (lines.length !== 2) return lines;
  // Two lines of about the same length look better than a full one and a lonely word.
  const balance = (cut: number) => Math.abs(widthOf(0, cut) - widthOf(cut));
  const cuts = words.slice(1).map((_, index) => index + 1).filter((cut) => widthOf(0, cut) <= most);
  const best = cuts.reduce((a, b) => (balance(b) < balance(a) ? b : a));
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}

export function composeSheet(pen: Pen, name: string, slogan: string, place: PressPlace): { text: SheetText; width: number } {
  const isSmall = place.width < 700;
  const margin = isSmall ? 18 : 56;
  // A sheet keeps some wall around it, so it stays a sheet.
  const most = isSmall ? place.width - 20 : Math.min(place.width - 64, Math.max(700, place.length * 3.35));
  const size = isSmall ? Math.min(23, place.width / 16.5) : Math.min(46, Math.max(28, place.length * 0.125));
  const leading = size * 1.16;
  pen.font = fontFor("a", size);
  const lines = wrap(pen, slogan, Math.min(most - margin * 2, isSmall ? 330 : 1100));
  const sloganWidth = Math.max(...lines.map((line) => pen.measureText(line).width));
  const near = isSmall ? 14 : Math.max(14, place.length * 0.05);
  const nameNear = near + lines.length * leading + (isSmall ? 8 : place.length * 0.035);
  const room = { width: most - margin * 2, height: place.length - nameNear - (isSmall ? 14 : Math.max(16, place.length * 0.065)) };
  const setting = setName(name, room, measureWith(pen));
  const spare = Math.max(0, room.height - setting.height) / 2;
  // The sheet is as wide as its text needs, but it does not jump with every letter.
  const wanted = Math.max(setting.width, sloganWidth) + margin * 2;
  return { text: { name: setting, nameNear: nameNear + spare, slogan: { lines, size, near, leading } }, width: Math.min(most, Math.ceil(wanted / 40) * 40) };
}
