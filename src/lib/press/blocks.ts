import type { NameSetting } from "./setting";
import { SHOULDER } from "./setting";

/** Wood blocks with weight. They shoot in from the edge, bounce off the line, shove their neighbours and come to rest. */

export interface Block {
  id: number;
  text: string;
  line: number;
  /** The middle of the block, from the middle of the hinge. */
  x: number;
  y: number;
  speedX: number;
  speedY: number;
  turn: number;
  spin: number;
  /** Where it belongs. */
  homeX: number;
  homeY: number;
  width: number;
  height: number;
  size: number;
  /** Distance from the upper edge of the block to the foot of the letter. */
  foot: number;
  /** Drawn larger or smaller than its real size while it changes from one size to the next. */
  zoom: number;
  state: "waiting" | "coming" | "set" | "leaving";
  /** Time until it starts, in ms. */
  wait: number;
  /** How much ink is on the letter, 0 to 1. */
  ink: number;
}

const GRAVITY = 9200;
const BOUNCE = 0.24;
const STIFF = 480;
const DAMP = 27;
const isSpace = (text: string) => !text.trim();

/** Finds the letters that stay when one text becomes another, so that only the changed blocks move. */
export function keptLetters(before: string[], after: string[]): Map<number, number> {
  const table = Array.from({ length: before.length + 1 }, () => new Uint16Array(after.length + 1));
  for (let i = before.length - 1; i >= 0; i--) {
    for (let j = after.length - 1; j >= 0; j--) {
      table[i][j] = before[i] === after[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const kept = new Map<number, number>();
  for (let i = 0, j = 0; i < before.length && j < after.length; ) {
    if (before[i] === after[j]) kept.set(j++, i++);
    else if (table[i + 1][j] >= table[i][j + 1]) i++;
    else j++;
  }
  return kept;
}

export class Forme {
  blocks: Block[] = [];
  /** Counts the hard landings since it was last read. The press shakes a little with each. */
  thuds = 0;
  private count = 0;

  /**
   * Gives every block its place. `near` is the distance from the hinge to the first line, `edge` to the edge the blocks come from.
   * With `calm` everything is in place at once.
   */
  arrange(setting: NameSetting, near: number, edge: number, calm: boolean) {
    const present = this.blocks.filter((block) => block.state !== "leaving");
    const wanted: Omit<Block, "id" | "x" | "y" | "speedX" | "speedY" | "turn" | "spin" | "zoom" | "state" | "wait" | "ink">[] = [];
    // The last line stands closest to the hinge, as in a mirror.
    let away = near;
    for (let index = setting.lines.length - 1; index >= 0; index--) {
      const line = setting.lines[index];
      const shoulder = line.size * SHOULDER;
      const height = line.ascent + line.descent + shoulder * 2;
      const row = line.blocks.map((block) => ({ text: block.text, line: index, homeX: block.x + block.width / 2 - line.width / 2, homeY: away + height / 2, width: block.width, height, size: line.size, foot: line.descent + shoulder }));
      wanted.unshift(...row);
      away += height + setting.gap;
    }
    const kept = keptLetters(present.map((block) => block.text), wanted.map((block) => block.text));
    const used = new Set(kept.values());
    let late = 0;
    const next = wanted.map((place, index): Block => {
      const old = present[kept.get(index) ?? -1];
      if (old) return { ...old, ...place, zoom: (old.size * old.zoom) / place.size, ...(calm ? { x: place.homeX, y: place.homeY, zoom: 1, turn: 0, state: "set" } : {}) };
      const wait = calm ? 0 : late++ * 62;
      return {
        ...place,
        id: ++this.count,
        x: place.homeX,
        y: calm ? place.homeY : edge + place.height,
        speedX: 0,
        speedY: -900,
        turn: calm ? 0 : (((this.count * 37) % 11) - 5) * 0.02,
        spin: 0,
        zoom: 1,
        state: calm ? "set" : "waiting",
        wait,
        ink: 0,
      };
    });
    const leaving = calm ? [] : present.filter((_, index) => !used.has(index)).map((block): Block => ({ ...block, state: "leaving", speedY: -160, spin: block.id % 2 ? 2.4 : -2.4 }));
    this.blocks = [...leaving, ...next].filter((block) => !isSpace(block.text) || block.state !== "leaving");
    this.edge = edge;
  }
  private edge = 0;

  /** Moves everything on. Returns false when all blocks are at rest. */
  step(ms: number): boolean {
    const parts = Math.max(1, Math.ceil(ms / 8));
    const dt = ms / parts / 1000;
    let awake = false;
    for (let part = 0; part < parts; part++) awake = this.part(dt);
    this.blocks = this.blocks.filter((block) => block.state !== "leaving" || block.y < this.edge + block.height * 1.2);
    return awake;
  }

  private part(dt: number): boolean {
    let awake = false;
    for (const block of this.blocks) {
      if (block.state === "waiting") {
        awake = true;
        block.wait -= dt * 1000;
        if (block.wait <= 0) block.state = "coming";
        continue;
      }
      if (block.state === "leaving") {
        awake = true;
        block.speedY += GRAVITY * 0.8 * dt;
        block.y += block.speedY * dt;
        block.turn += block.spin * dt;
        continue;
      }
      if (block.state === "coming") {
        awake = true;
        block.speedY -= GRAVITY * dt;
        block.y += block.speedY * dt;
        if (block.y <= block.homeY) {
          block.y = block.homeY;
          const force = Math.abs(block.speedY);
          if (force > 700) this.thud(block, force);
          block.speedY = force > 500 ? force * BOUNCE : 0;
          if (!block.speedY) block.state = "set";
        }
      } else {
        block.speedY += ((block.homeY - block.y) * STIFF - block.speedY * DAMP) * dt;
        block.y += block.speedY * dt;
      }
      block.speedX += ((block.homeX - block.x) * STIFF - block.speedX * DAMP) * dt;
      block.spin += (-block.turn * STIFF * 1.4 - block.spin * DAMP) * dt;
      block.x += block.speedX * dt;
      block.turn += block.spin * dt;
      block.zoom += (1 - block.zoom) * Math.min(1, dt * 16);
      const isMoving = Math.abs(block.speedX) + Math.abs(block.speedY) > 3 || Math.abs(block.x - block.homeX) + Math.abs(block.y - block.homeY) > 0.25 || Math.abs(block.turn) > 0.001 || Math.abs(1 - block.zoom) > 0.002;
      if (isMoving) awake = true;
      else if (block.state === "set") Object.assign(block, { x: block.homeX, y: block.homeY, turn: 0, spin: 0, speedX: 0, speedY: 0, zoom: 1 });
    }
    return awake;
  }

  /** A landing block pushes the others in its line aside. The closest ones get the most. */
  private thud(from: Block, force: number) {
    this.thuds++;
    for (const block of this.blocks) {
      if (block === from || block.state !== "set") continue;
      const away = block.x - from.x;
      const near = 1 / (1 + Math.abs(away) / (from.width + 1));
      const push = force * near * (block.line === from.line ? 0.14 : 0.04);
      block.speedX += Math.sign(away || 1) * push;
      block.speedY += push * 0.5;
      block.spin += Math.sign(away || 1) * near * 1.3;
    }
  }

  at(x: number, y: number): Block | undefined {
    return this.blocks.find((block) => block.state === "set" && !isSpace(block.text) && Math.abs(block.x - x) < block.width / 2 && Math.abs(block.y - y) < block.height / 2);
  }

  /** Knocks one block out of its place, for a visitor who pokes it. */
  poke(x: number, y: number): boolean {
    const block = this.at(x, y);
    if (!block) return false;
    Object.assign(block, { state: "coming", speedY: 1150, spin: x < block.x ? 3 : -3 });
    return true;
  }
}
