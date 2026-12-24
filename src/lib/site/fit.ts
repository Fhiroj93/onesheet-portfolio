import { html } from "./html";

/**
 * Sets a name so that it fills the width of the page exactly, without a script in the finished site.
 * The widths of the letters are read out of the typefaces, in hundredths of the type size.
 */

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .-'’@_+/";
const WIDTHS = {
  // Libre Caslon Condensed, bold
  caslon: [62, 60, 64, 70, 58, 54, 68, 73, 34, 32, 64, 55, 85, 70, 69, 55, 69, 62, 51, 62, 65, 62, 96, 66, 59, 58, 46, 52, 44, 53, 48, 33, 46, 55, 28, 26, 53, 28, 80, 55, 51, 54, 52, 39, 37, 32, 53, 49, 76, 52, 49, 45, 51, 36, 47, 45, 47, 44, 48, 42, 49, 48, 20, 22, 35, 17, 20, 73, 54, 39, 30],
  // Archivo, extra bold
  archivo: [75, 74, 75, 76, 70, 64, 82, 79, 33, 63, 77, 62, 91, 79, 81, 70, 81, 75, 70, 68, 78, 73, 98, 74, 73, 68, 62, 63, 61, 63, 62, 35, 63, 63, 29, 29, 61, 29, 94, 63, 64, 63, 63, 41, 58, 38, 63, 57, 86, 61, 57, 54, 62, 62, 62, 62, 63, 62, 62, 62, 62, 62, 19, 32, 33, 26, 28, 100, 53, 65, 30],
  // Sofia Sans Extra Condensed, extra bold
  sofia: [43, 42, 45, 45, 38, 37, 45, 46, 20, 20, 43, 34, 55, 46, 45, 40, 45, 43, 39, 38, 45, 43, 61, 42, 42, 38, 36, 38, 37, 38, 37, 28, 37, 38, 19, 18, 38, 19, 57, 38, 38, 38, 38, 28, 34, 30, 38, 37, 53, 38, 37, 34, 42, 35, 38, 39, 42, 39, 41, 38, 42, 41, 13, 22, 33, 17, 24, 64, 36, 42, 30],
  // Gasoek One
  gasoek: [81, 75, 77, 76, 66, 65, 77, 78, 36, 53, 78, 66, 94, 76, 77, 74, 81, 75, 73, 75, 74, 77, 103, 80, 76, 71, 64, 71, 66, 70, 66, 47, 69, 70, 33, 42, 69, 39, 99, 68, 67, 70, 70, 54, 61, 45, 68, 70, 95, 69, 71, 60, 72, 72, 72, 72, 72, 72, 72, 72, 72, 72, 26, 30, 40, 27, 28, 113, 54, 63, 40],
};

export type Face = keyof typeof WIDTHS;

/** The width of a text at a type size of 1. Letters outside the table are guessed, rather too wide than too narrow. */
export function emWidth(text: string, face: Face, tracking = 0): number {
  let sum = 0;
  for (const letter of text.normalize("NFD")) {
    if (/\p{Mn}/u.test(letter)) continue;
    const known = LETTERS.indexOf(letter);
    sum += (known >= 0 ? WIDTHS[face][known] / 100 : /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u.test(letter) ? 1.02 : 0.74) + tracking;
  }
  return sum;
}

/** The wider half of a row of words that is broken in two as evenly as it can be. */
function halfOf(words: number[], space: number): number {
  const width = (part: number[]) => part.reduce((sum, word) => sum + word, 0) + space * (part.length - 1);
  return Math.min(...words.slice(1).map((_, index) => Math.max(width(words.slice(0, index + 1)), width(words.slice(index + 1)))));
}

/**
 * Three numbers for the style sheet: the widest line, the longest word for narrow screens, and the number of lines.
 * A name wider than "most" goes on two lines, because one line would make it small.
 */
export function measure(words: number[], space: number, most: number) {
  const whole = words.reduce((sum, word) => sum + word, 0) + space * (words.length - 1);
  const rows = whole > most && words.length > 1 ? 2 : 1;
  const round = (width: number) => (Math.max(0.5, width) * 1.012).toFixed(3);
  return html`style="--line:${round(rows > 1 ? halfOf(words, space) : whole)};--longest:${round(Math.max(...words))};--rows:${rows}"${rows > 1 && html` class="two"`}`;
}

export function fit(text: string, face: Face, { tracking = 0, most = Infinity } = {}) {
  const words = text.split(/\s+/).filter(Boolean);
  return measure(words.map((word) => emWidth(word, face, tracking)), emWidth(" ", face, tracking), most);
}
