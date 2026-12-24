import type { Block } from "./blocks";
import { seeded, seedOf } from "./random";
import { fontFor, surface, type Pen, type Surface } from "./surface";
import type { Tone } from "./tones";

/** Draws the wood blocks, the furniture that holds them, and the roller. Everything is seen from above, lit from the upper left. */

const PAD = 14;

export interface BlockPictures {
  wood: Surface;
  /** Only the inked face of the letter, laid over the wood as far as the roller has come. */
  ink: Surface;
}

/** Runs `draw` with the letter turned upside down around its foot, the way type looks to the printer. */
function mirrored(pen: Pen, x: number, y: number, draw: () => void) {
  pen.save();
  pen.translate(x, y);
  pen.scale(1, -1);
  draw();
  pen.restore();
}

export function drawBlock(block: Block, tone: Tone, scale: number): BlockPictures {
  const { width, height, text, size } = block;
  const random = seeded(seedOf(text) + Math.round(width * 7) + block.id * 131);
  const wood = surface(width + PAD * 2, height + PAD * 2, scale);
  const ink = surface(width + PAD * 2, height + PAD * 2, scale);
  const { pen } = wood;
  const isQuad = !text.trim();
  // Small gaps between the blocks make it a row of pieces, not one plank.
  const [x, y, w, h] = [PAD + 0.6, PAD + 0.6, width - 1.2, height - 1.2];

  pen.fillStyle = `rgba(${tone.shadow}, 0.55)`;
  pen.fillRect(x + 3, y + 5, w, h);
  if (isQuad) {
    // A space is a lower piece of wood that never touches the paper.
    pen.fillStyle = tone.metal;
    pen.fillRect(x, y, w, h);
    pen.fillStyle = `rgba(${tone.shadow}, 0.4)`;
    pen.fillRect(x, y, w, 5);
    return { wood, ink };
  }

  pen.fillStyle = tone.wood;
  pen.fillRect(x, y, w, h);
  pen.save();
  pen.beginPath();
  pen.rect(x, y, w, h);
  pen.clip();
  pen.strokeStyle = tone.woodGrain;
  const wave = random() * 6;
  for (let line = random() * 9; line < h; line += 5 + random() * 11) {
    pen.lineWidth = 0.6 + random() * 1.3;
    pen.globalAlpha = 0.35 + random() * 0.4;
    pen.beginPath();
    pen.moveTo(x, y + line);
    pen.bezierCurveTo(x + w * 0.3, y + line + wave, x + w * 0.65, y + line - wave, x + w, y + line + wave * 0.4);
    pen.stroke();
  }
  pen.restore();
  pen.fillStyle = tone.woodLight;
  pen.fillRect(x, y, w, 1.6);
  pen.fillRect(x, y, 1.6, h);
  pen.fillStyle = tone.woodDark;
  pen.fillRect(x, y + h - 3.4, w, 3.4);
  pen.fillRect(x + w - 1.8, y, 1.8, h);

  const depth = Math.max(2, Math.min(7, size * 0.022));
  const foot = PAD + block.foot;
  const font = fontFor(text, size);
  pen.font = font;
  pen.fillStyle = tone.side;
  for (let step = depth; step > 0; step -= 1) mirrored(pen, PAD + step * 0.45, foot + step, () => pen.fillText(text, 0, 0));
  pen.fillStyle = tone.face;
  mirrored(pen, PAD, foot, () => pen.fillText(text, 0, 0));

  ink.pen.font = font;
  ink.pen.fillStyle = tone.ink;
  mirrored(ink.pen, PAD, foot, () => ink.pen.fillText(text, 0, 0));
  // Wet ink shines where the light falls on it.
  ink.pen.globalCompositeOperation = "source-atop";
  const shine = ink.pen.createLinearGradient(0, PAD, width * 0.35, PAD + height);
  shine.addColorStop(0, tone.inkLight);
  shine.addColorStop(0.32, tone.ink);
  shine.addColorStop(0.8, tone.ink);
  shine.addColorStop(1, tone.inkDeep);
  ink.pen.fillStyle = shine;
  ink.pen.globalAlpha = 0.85;
  ink.pen.fillRect(0, 0, ink.width, ink.height);
  return { wood, ink };
}

export function placeBlock(pen: Pen, block: Block, { wood, ink }: BlockPictures, rollerAt: number) {
  const away = block.state === "set" ? 0 : Math.max(0, block.y - block.homeY);
  pen.save();
  pen.translate(block.x, block.y);
  if (block.turn) pen.rotate(block.turn);
  // A block in the air is a little closer to the eye.
  const zoom = block.zoom * (1 + Math.min(0.06, away / 5000));
  if (zoom !== 1) pen.scale(zoom, zoom);
  const [left, top] = [-block.width / 2 - PAD, -block.height / 2 - PAD];
  pen.drawImage(wood.canvas, left, top, wood.width, wood.height);
  const reached = Math.min(1, Math.max(0, (rollerAt - (block.x - block.width / 2)) / block.width));
  if (block.ink > 0 && reached < 1) {
    // What is left on the letter from the print before.
    pen.globalAlpha = block.ink;
    pen.drawImage(ink.canvas, left, top, ink.width, ink.height);
    pen.globalAlpha = 1;
  }
  if (reached > 0) {
    pen.beginPath();
    pen.rect(left, top, (reached === 1 ? PAD * 2 : PAD) + block.width * reached, ink.height);
    pen.clip();
    pen.drawImage(ink.canvas, left, top, ink.width, ink.height);
  }
  pen.restore();
}

interface Slug {
  lines: string[];
  size: number;
  near: number;
  leading: number;
}

/**
 * Long bars of wood hold the type in place: lying ones above and below it, standing ones at both sides.
 * The line under the name is one solid slug.
 */
export function drawBed(width: number, height: number, inside: number, tone: Tone, scale: number, slug: Slug): Surface {
  const bed = surface(width, height, scale);
  const { pen } = bed;
  const random = seeded(77);
  pen.fillStyle = tone.bed;
  pen.fillRect(0, 0, width, height);
  const middle = width / 2;
  const bar = (x: number, y: number, wide: number, tall: number) => {
    pen.fillStyle = tone.furniture[Math.floor(random() * tone.furniture.length)];
    pen.fillRect(x + 1, y + 1, wide - 2, tall - 2);
    pen.fillStyle = tone.furnitureLight;
    pen.globalAlpha = 0.5;
    pen.fillRect(x + 1, y + 1, wide - 2, 1);
    pen.fillRect(x + 1, y + 1, 1, tall - 2);
    pen.globalAlpha = 1;
    pen.fillStyle = tone.furnitureDark;
    pen.fillRect(x + 1, y + tall - 3, wide - 2, 2);
    pen.fillRect(x + wide - 3, y + 1, 2, tall - 2);
  };
  const thick = [34, 58, 22, 84, 40, 26, 66];
  for (let y = 0, row = 0; y < height; y += thick[row++ % thick.length]) bar(middle - inside / 2, y, inside, thick[row % thick.length]);
  for (const side of [-1, 1]) {
    for (let away = inside / 2, row = side + 2; away < width / 2; away += thick[row++ % thick.length]) {
      const wide = thick[row % thick.length];
      bar(side > 0 ? middle + away : middle - away - wide, 0, wide, height + 4);
    }
  }

  pen.font = fontFor("a", slug.size);
  slug.lines.forEach((text, index) => {
    const wide = pen.measureText(text).width + slug.size * 0.9;
    const tall = slug.leading;
    const top = slug.near + (slug.lines.length - 1 - index) * slug.leading;
    const left = middle - wide / 2;
    pen.fillStyle = `rgba(${tone.shadow}, 0.6)`;
    pen.fillRect(left + 3, top + 4, wide, tall);
    pen.fillStyle = tone.wood;
    pen.fillRect(left, top + 0.5, wide, tall - 1);
    pen.fillStyle = tone.woodLight;
    pen.fillRect(left, top + 0.5, wide, 1.4);
    pen.fillStyle = tone.woodDark;
    pen.fillRect(left, top + tall - 2.5, wide, 2);
    const foot = top + slug.leading * 0.27;
    pen.textAlign = "center";
    pen.fillStyle = tone.woodLight;
    mirrored(pen, middle + 0.8, foot + 1.4, () => pen.fillText(text, 0, 0));
    pen.fillStyle = tone.text;
    mirrored(pen, middle, foot, () => pen.fillText(text, 0, 0));
    pen.textAlign = "left";
  });
  return bed;
}

/** The ink roller. Its axis stands upright on the screen, so it rolls from left to right. */
export function drawRoller(pen: Pen, x: number, top: number, bottom: number, wide: number, tone: Tone) {
  const left = x - wide / 2;
  const tall = bottom - top;
  pen.fillStyle = `rgba(${tone.shadow}, 0.45)`;
  pen.fillRect(left + 12, top + 10, wide, tall);

  // The frame reaches around the roller and goes on as the handle.
  pen.strokeStyle = tone.metal;
  pen.lineWidth = Math.max(5, wide * 0.1);
  pen.lineJoin = "round";
  pen.beginPath();
  pen.moveTo(x, top - 14);
  pen.lineTo(x + wide * 0.82, top - 14);
  pen.lineTo(x + wide * 0.82, top + tall * 0.42);
  pen.stroke();
  pen.fillStyle = tone.woodDark;
  pen.fillRect(x + wide * 0.82 - wide * 0.17, top + tall * 0.4, wide * 0.34, tall * 0.62);
  pen.fillStyle = tone.wood;
  pen.fillRect(x + wide * 0.82 - wide * 0.17, top + tall * 0.4, wide * 0.24, tall * 0.62);

  const round = pen.createLinearGradient(left, 0, left + wide, 0);
  round.addColorStop(0, tone.inkDeep);
  round.addColorStop(0.2, tone.ink);
  round.addColorStop(0.34, tone.inkLight);
  round.addColorStop(0.5, tone.ink);
  round.addColorStop(1, tone.inkDeep);
  pen.fillStyle = round;
  pen.fillRect(left, top, wide, tall);
  // Thicker spots of ink travel around the roller, so one can see it turn.
  pen.fillStyle = tone.inkDeep;
  for (let spot = 0; spot < 9; spot++) {
    const around = (spot * 0.37 + x / (wide * 1.57)) % 1;
    const squeeze = Math.sin(Math.PI * around);
    pen.globalAlpha = 0.28 * squeeze;
    pen.fillRect(left + wide * (0.5 - 0.5 * Math.cos(Math.PI * around)), top + tall * ((spot * 0.618) % 1) * 0.86, Math.max(1, wide * 0.09 * squeeze), tall * 0.1);
  }
  pen.globalAlpha = 1;
  pen.fillStyle = tone.metalLight;
  pen.fillRect(x - wide * 0.12, top - 18, wide * 0.24, 18);
}
