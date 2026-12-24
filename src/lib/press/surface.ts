/** Small helpers for drawing on canvases that nobody sees until they are copied to the page. */

export type Pen = CanvasRenderingContext2D;

export interface Surface {
  canvas: HTMLCanvasElement;
  pen: Pen;
  width: number;
  height: number;
}

/** A canvas measured in CSS pixels, with `scale` real pixels for each of them. */
export function surface(width: number, height: number, scale: number): Surface {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(width * scale));
  canvas.height = Math.max(1, Math.ceil(height * scale));
  const pen = canvas.getContext("2d") as Pen;
  pen.scale(scale, scale);
  return { canvas, pen, width, height };
}

const DISPLAY = /^[\p{Script=Latin}\p{Script=Devanagari}\p{N}\p{P}\p{S}\p{M}\s]*$/u;

/** Rozha One has Latin and Devanagari letters. For other scripts the heaviest typeface of the device takes over. */
export const fontFor = (text: string, size: number) =>
  DISPLAY.test(text) ? `${size}px "Rozha One", Georgia, serif` : `800 ${size}px "Rozha One", "Noto Serif", "Nirmala UI", "Noto Sans", Georgia, serif`;

/**
 * One tile of worn printing: small gaps where the paper stayed dry, and faint streaks of wood grain.
 * The tile repeats without a seam. Opaque means "no ink here".
 */
export function makeGrain(random: () => number): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const pen = canvas.getContext("2d") as Pen;
  const image = pen.createImageData(size, size);
  const field = (cellsX: number, cellsY: number) => {
    const values = Float32Array.from({ length: cellsX * cellsY }, random);
    const at = (x: number, y: number) => values[(y % cellsY) * cellsX + (x % cellsX)];
    const smooth = (t: number) => t * t * (3 - 2 * t);
    return (x: number, y: number) => {
      const u = (x / size) * cellsX;
      const v = (y / size) * cellsY;
      const [i, j] = [Math.floor(u), Math.floor(v)];
      const [s, t] = [smooth(u - i), smooth(v - j)];
      return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
    };
  };
  const pressure = field(5, 5);
  const speck = field(110, 110);
  const streak = field(5, 128);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const thin = pressure(x, y);
      const gap = Math.max(0, speck(x, y) - (0.97 - thin * 0.2)) * 9;
      const line = Math.max(0, streak(x, y) * thin - 0.63) * 1.6;
      image.data[(y * size + x) * 4 + 3] = Math.min(1, gap + line) * 255;
    }
  }
  pen.putImageData(image, 0, 0);
  return canvas;
}
