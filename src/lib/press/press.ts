import { onFrame } from "../motion/ticker";
import { Forme, type Block } from "./blocks";
import { composeSheet, type PressPlace } from "./compose";
import { closing, flapping, lying, peeling, type Pose } from "./paper";
import type { SheetText } from "./print";
import { Sheet } from "./sheet";
import type { Pen, Surface } from "./surface";
import type { Tone } from "./tones";
import { drawBed, drawBlock, drawRoller, placeBlock, type BlockPictures } from "./wood";

/**
 * A small hand press on a canvas, seen from above. A sheet hangs over a hinge. Below the hinge lies the type, upside down.
 * It draws only while something moves. At rest it costs nothing.
 */

/** One print goes through these steps. "held" and "falling" happen only when somebody takes the sheet in the hand. */
type Step = "inking" | "closing" | "pressed" | "peeling" | "flapping";
type Phase = "rest" | "held" | "falling" | Step;
const TIMES: Record<Step, number> = { inking: 600, closing: 480, pressed: 130, peeling: 760, flapping: 480 };
const NEXT: Record<Step, Phase> = { inking: "closing", closing: "pressed", pressed: "peeling", peeling: "flapping", flapping: "rest" };
const isStep = (phase: Phase): phase is Step => phase in TIMES;
const PAUSE = 520;

/** The sheet starts slowly and falls faster and faster. */
const slowIn = (t: number) => t * t * (1.6 - 0.6 * t);
/** The moment of the fall at which the sheet has turned this far. */
function momentOf(turn: number): number {
  let [low, high] = [0, 1];
  for (let round = 0; round < 14; round++) {
    const middle = (low + high) / 2;
    if (slowIn(middle) < turn) low = middle;
    else high = middle;
  }
  return high;
}
const smooth = (t: number) => t * t * (3 - 2 * t);

export interface PressOptions {
  tone: Tone;
  slogan: string;
  calm: boolean;
}

export class Press {
  private readonly pen: Pen;
  private readonly forme = new Forme();
  private readonly pictures = new Map<string, BlockPictures>();
  private place: PressPlace | null = null;
  private scale = 1;
  private name = "";
  private printed: string | null = null;
  private text: SheetText | null = null;
  private readonly sheet = new Sheet();
  /** How wide the sheet is. */
  private width = 0;
  private bed: Surface | null = null;
  private phase: Phase = "rest";
  private time = 0;
  private pause = 0;
  private jolt = 0;
  private copies = 0;
  private stop: (() => void) | null = null;
  private waiting: (() => void)[] = [];
  /** How far a hand has turned the sheet, 0 to 1, and how far from the hinge it holds it. */
  private hand = 0;
  private grip = 1;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private options: PressOptions,
  ) {
    this.pen = canvas.getContext("2d") as Pen;
  }

  /** Fits the press to its place on the page. Whatever hangs on the sheet is set again in the new size. */
  resize(place: PressPlace) {
    this.place = place;
    // More than two pixels for each point cannot be seen and costs a lot of memory.
    this.scale = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(place.width * this.scale);
    this.canvas.height = Math.round(place.height * this.scale);
    this.settle();
  }

  paint(tone: Tone) {
    if (tone === this.options.tone) return;
    this.options.tone = tone;
    this.settle();
  }

  calmDown(calm: boolean) {
    this.options.calm = calm;
    if (calm) this.settle();
  }

  /** Puts everything in its final place at once and shows the current name as a finished print. */
  private settle() {
    if (!this.place) return;
    this.pictures.clear();
    this.compose(true);
    this.phase = "rest";
    this.bed = null;
    this.sheet.clear();
    this.makePrint();
    for (const block of this.forme.blocks) block.ink = this.copies || this.options.calm ? this.options.tone.residue : 0;
    this.draw();
    this.finish();
  }

  /** Sets the type for the current name. */
  private compose(calm: boolean) {
    const { place } = this;
    if (!place) return;
    const { text, width } = composeSheet(this.pen, this.name || " ", this.options.slogan, place);
    if (width !== this.width) this.bed = null;
    this.text = text;
    this.width = width;
    this.forme.arrange(text.name, place.inner + text.nameNear, place.height - place.hinge, calm);
  }

  private makePrint() {
    if (!this.place || !this.text) return;
    this.sheet.print(this.text, { width: this.width, length: this.place.length, scale: this.scale, tone: this.options.tone }, this.copies);
    this.printed = this.name;
  }

  /** Shows a name for the first time, without any movement. */
  show(name: string) {
    this.name = name;
    this.settle();
  }

  /** Changes the name. The new letters drop in, and after a short pause the press prints them. */
  write(name: string) {
    if (name === this.name) return;
    this.name = name;
    if (this.options.calm || !this.place) {
      this.copies++;
      this.settle();
      return;
    }
    this.compose(false);
    this.pause = PAUSE;
    this.wake();
  }

  /** Prints now. Resolves when the sheet hangs again. */
  print(): Promise<void> {
    return new Promise((resolve) => {
      this.waiting.push(resolve);
      if (this.options.calm || !this.place) {
        this.settle();
        return;
      }
      if (this.phase === "rest") this.pause = 1;
      this.wake();
    });
  }

  /** The name on the sheet is the current one, and nothing moves. */
  get isDone() {
    return this.phase === "rest" && this.printed === this.name && this.pause <= 0;
  }

  isOnBlock(x: number, y: number): boolean {
    return Boolean(this.place && this.forme.at(x - this.place.width / 2, y - this.place.hinge));
  }

  /** Knocks a block out of its place. It falls back and shoves the others. */
  poke(x: number, y: number) {
    if (this.phase !== "rest" || this.options.calm || !this.place) return;
    if (this.forme.poke(x - this.place.width / 2, y - this.place.hinge)) this.wake();
  }

  get isHeld() {
    return this.phase === "held";
  }

  /** Takes the sheet in the hand. */
  grab(x: number, y: number): boolean {
    if (this.phase !== "rest" || this.options.calm || !this.place || !this.isOnSheet(x, y)) return false;
    this.grip = this.place.hinge - y;
    this.hand = 0;
    this.phase = "held";
    return true;
  }

  /** The point that was taken stays under the hand. */
  pull(y: number) {
    if (this.phase !== "held" || !this.place) return;
    this.hand = Math.acos(Math.max(-1, Math.min(1, (this.place.hinge - y) / this.grip))) / Math.PI;
    this.wake();
  }

  /** Past the middle the sheet falls on the type and prints. Before that it falls back. */
  letGo() {
    if (this.phase !== "held") return;
    if (this.hand > 0.45) {
      this.enter("closing");
      this.time = momentOf(this.hand);
    } else this.phase = this.hand > 0.01 ? "falling" : "rest";
    this.wake();
  }

  /** Is this point on the hanging sheet? */
  isOnSheet(x: number, y: number): boolean {
    const { place } = this;
    return Boolean(place && Math.abs(x - place.width / 2) < this.width / 2 && y > place.hinge - place.inner - place.length && y < place.hinge - place.inner);
  }

  /** Jumps to the end, for example when the press is scrolled out of sight. */
  skip() {
    if (this.phase === "rest" && !this.stop) return;
    this.settle();
  }

  destroy() {
    this.stop?.();
    this.stop = null;
    this.waiting = [];
  }

  private wake() {
    this.stop ??= onFrame((ms) => {
      const goesOn = this.frame(ms);
      if (!goesOn) this.stop = null;
      return goesOn;
    });
  }

  private finish() {
    const done = this.waiting;
    this.waiting = [];
    for (const resolve of done) resolve();
  }

  private enter(phase: Phase) {
    this.phase = phase;
    this.time = 0;
    if (phase === "inking") this.sheet.throwAway();
    if (phase === "closing") for (const block of this.forme.blocks) block.ink = 1;
    if (phase === "pressed") {
      this.jolt = 1;
      this.copies++;
      this.makePrint();
      for (const block of this.forme.blocks) block.ink = this.options.tone.residue;
    }
    if (phase === "rest") this.finish();
  }

  private frame(ms: number): boolean {
    let isMoving = this.forme.step(ms);
    if (this.forme.thuds) {
      this.jolt = Math.max(this.jolt, 0.32);
      this.forme.thuds = 0;
    }
    if (this.pause > 0 && this.phase === "rest") {
      this.pause -= ms;
      if (this.pause <= 0) {
        // Nobody inks type that still rolls around.
        if (isMoving) this.pause = 1;
        else this.enter("inking");
      }
      isMoving = true;
    }
    if (this.phase === "falling") {
      this.hand -= ms * (0.0004 + Math.max(0, 0.5 - this.hand) * 0.005);
      if (this.hand <= 0) {
        this.hand = 0;
        this.phase = "rest";
      }
      isMoving = true;
    }
    if (isStep(this.phase)) {
      // Somebody typed on while the press was running: finish this sheet quickly, then print the new name.
      const hurry = this.printed !== this.name && this.phase !== "inking" && this.phase !== "closing" ? 2.2 : 1;
      this.time += (ms * hurry) / TIMES[this.phase];
      if (this.time >= 1) this.enter(NEXT[this.phase]);
      isMoving = true;
    }
    if (this.sheet.fly(ms)) isMoving = true;
    if (this.jolt > 0.01) {
      this.jolt *= Math.exp(-ms / 70);
      isMoving = true;
    } else this.jolt = 0;
    this.draw();
    if (!isMoving && this.phase === "rest" && this.printed !== this.name) {
      this.pause = PAUSE;
      return true;
    }
    return isMoving;
  }

  private pose(): Pose {
    switch (this.phase) {
      case "held":
      case "falling":
        return closing(this.hand);
      case "closing":
        return closing(slowIn(this.time));
      case "pressed":
        return closing(1);
      case "peeling":
        return peeling(smooth(this.time));
      case "flapping":
        return flapping(this.time);
      default:
        return lying;
    }
  }

  private picturesOf(block: Block): BlockPictures {
    const key = `${block.id}|${block.size.toFixed(1)}|${block.width.toFixed(1)}`;
    let pictures = this.pictures.get(key);
    if (!pictures) {
      if (this.pictures.size > 80) this.pictures.clear();
      pictures = drawBlock(block, this.options.tone, this.scale);
      this.pictures.set(key, pictures);
    }
    return pictures;
  }

  private draw() {
    const { pen, place, scale, text } = this;
    if (!place || !text) return;
    const { tone } = this.options;
    const middle = place.width / 2;
    this.bed ??= drawBed(place.width, place.height - place.hinge, this.width, tone, scale, { ...text.slogan, near: place.inner + text.slogan.near });

    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, this.canvas.width, this.canvas.height);
    // Whole pixels only, or the strips of the paper show seams.
    const shake = Math.round(this.jolt * 5 * scale) / scale;
    pen.setTransform(scale, 0, 0, scale, 0, Math.round(place.hinge * scale));
    pen.drawImage(this.bed.canvas, 0, 0, place.width, place.height - place.hinge);
    pen.translate(0, shake);

    const isInking = this.phase === "inking";
    const wide = Math.max(54, Math.min(118, place.width * 0.082));
    const half = this.width / 2;
    const rollerAt = isInking ? -half - wide + smooth(this.time) * (this.width + wide * 2.6) : -Infinity;
    pen.save();
    pen.translate(middle, 0);
    for (const block of this.forme.blocks) if (block.state === "set") placeBlock(pen, block, this.picturesOf(block), rollerAt);
    for (const block of this.forme.blocks) if (block.state === "coming" || block.state === "leaving") placeBlock(pen, block, this.picturesOf(block), -Infinity);
    if (isInking) drawRoller(pen, rollerAt, place.inner + 6, place.height - place.hinge + 10, wide, tone);
    pen.restore();

    const isDown = this.phase === "pressed" || this.phase === "peeling";
    this.sheet.draw(pen, place, this.pose(), isDown);
  }
}
