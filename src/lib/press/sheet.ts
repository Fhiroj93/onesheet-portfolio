import { stripsOf, type Pose, type Strip } from "./paper";
import type { PressPlace } from "./compose";
import { backOf, blankSheet, printSheet, type SheetText } from "./print";
import { seeded } from "./random";
import { makeGrain, surface, type Pen, type Surface } from "./surface";
import type { Tone } from "./tones";

/** How far the eye is away from the table */
const EYE = 1500;

interface SheetLooks {
  width: number;
  length: number;
  scale: number;
  tone: Tone;
}

/** The sheet of paper: its two sides, the way it bends over the hinge, its shadow, and the old print that flies away. */
export class Sheet {
  private looks: SheetLooks | null = null;
  private front: Surface | null = null;
  private blank: Surface | null = null;
  private back: Surface | null = null;
  /** The back of a fresh print. The ink shines through a little. */
  private pressedBack: Surface | null = null;
  private shadow: Surface | null = null;
  private grain: HTMLCanvasElement | null = null;
  private thrown: { print: Surface; time: number } | null = null;

  /** Forgets everything that belongs to an old size or theme. */
  clear() {
    this.front = this.blank = this.back = this.pressedBack = this.shadow = null;
    this.thrown = null;
  }

  /** Every copy gets its own grain, so no two prints are the same. */
  print(text: SheetText, looks: SheetLooks, copy: number) {
    const { width, length, scale, tone } = looks;
    this.grain ??= makeGrain(seeded(9));
    this.looks = looks;
    this.front = printSheet(width, length, scale, tone, text, this.grain, seeded(4211 + copy * 977));
    this.pressedBack = null;
  }

  /** The old print flies off, and an empty sheet hangs in its place. */
  throwAway() {
    if (this.front) this.thrown = { print: this.front, time: 0 };
    this.front = this.blank = this.back = null;
  }

  /** Moves the print that flies away. Says whether there is one. */
  fly(ms: number): boolean {
    if (!this.thrown) return false;
    this.thrown.time += ms / 330;
    if (this.thrown.time >= 1) this.thrown = null;
    return true;
  }

  draw(pen: Pen, place: PressPlace, pose: Pose, isDown: boolean) {
    if (!this.looks) return;
    const { width, length, scale, tone } = this.looks;
    const { inner } = place;
    const middle = place.width / 2;
    const front = this.front ?? (this.blank ??= blankSheet(width, length, scale, tone));
    const { strips, highest } = stripsOf(pose, { inner, length, eye: EYE });
    this.drawShadow(pen, strips, highest, middle, this.looks);

    const whole = (value: number) => Math.round(value * scale) / scale;
    for (const strip of strips) {
      const picture = strip.isFront ? front : isDown ? (this.pressedBack ??= backOf(front, scale, tone, 0.13)) : (this.back ??= backOf(front, scale, tone, 0));
      const above = whole(strip.top);
      const tall = whole(strip.top + strip.height) - above;
      if (tall <= 0) continue;
      const wide = width * strip.zoom;
      const left = middle - wide / 2;
      const rows = (strip.to - strip.from) * length;
      const from = strip.isFront ? (1 - strip.to) * length : strip.from * length;
      pen.drawImage(picture.canvas, 0, from * scale, picture.canvas.width, Math.max(1, rows * scale), left, above, wide, tall);
      if (strip.shade > 0.01) {
        pen.fillStyle = `rgba(${tone.shadow}, ${(strip.shade * (strip.isFront ? 0.34 : 0.22)).toFixed(3)})`;
        pen.fillRect(left, above, wide, tall);
      }
    }
    if (this.thrown) this.drawThrown(pen, this.thrown, middle, inner, this.looks);
  }

  /** The shadow lies on the table: hard and close when the sheet lies flat, soft and far when it is lifted. */
  private drawShadow(pen: Pen, strips: Strip[], lift: number, middle: number, { width, scale, tone }: SheetLooks) {
    const top = Math.min(...strips.map((strip) => strip.top));
    const bottom = Math.max(...strips.map((strip) => strip.top + strip.height));
    const spread = 10 + lift * 0.16;
    this.shadow ??= softRect(scale, tone);
    pen.globalAlpha = lift > 2 ? 0.75 : 0.5;
    pen.drawImage(this.shadow.canvas, middle - width / 2 - spread + 3 + lift * 0.06, top - spread + 6 + lift * 0.2, width + spread * 2, bottom - top + spread * 2);
    pen.globalAlpha = 1;
  }

  private drawThrown(pen: Pen, { print, time }: { print: Surface; time: number }, middle: number, inner: number, { length, tone }: SheetLooks) {
    pen.save();
    pen.translate(middle, -inner - length / 2 - time * time * (length + inner + 260));
    pen.rotate(time * time * -0.13);
    pen.fillStyle = `rgba(${tone.shadow}, 0.2)`;
    pen.fillRect(-print.width / 2 + 6 + time * 20, -length / 2 + 8 + time * 26, print.width, length);
    pen.drawImage(print.canvas, -print.width / 2, -length / 2, print.width, length);
    pen.restore();
  }
}

/** A dark rectangle with soft edges, stretched to size for every shadow. */
function softRect(scale: number, tone: Tone): Surface {
  const soft = surface(200, 120, Math.min(1, scale));
  soft.pen.shadowColor = `rgba(${tone.shadow}, 0.5)`;
  soft.pen.shadowBlur = 9;
  soft.pen.shadowOffsetX = 400;
  soft.pen.fillRect(-400 + 6, 7, 188, 106);
  return soft;
}
