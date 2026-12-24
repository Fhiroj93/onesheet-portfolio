import { prefersCalm } from "../motion/ticker";
import { Press } from "./press";
import { DARK, LIGHT } from "./tones";

/** Connects the press to the page: its size, the pointer, the theme, and the moment it leaves the screen. */

export interface MountedPress {
  write(name: string): void;
  /** Resolves when the current name hangs on the sheet. Prints it if it does not. */
  finish(): Promise<void>;
  print(): void;
  paint(isDark: boolean): void;
  destroy(): void;
}

interface Parts {
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  bar: HTMLElement;
  name: string;
  slogan: string;
  isDark: boolean;
}

/** The part of the typeface with these letters must be there before anything is measured. */
async function lettersFor(text: string) {
  try {
    await document.fonts.load('100px "Rozha One"', text);
  } catch {
    // Without the typeface the press uses the next one in the list.
  }
}

export async function mountPress({ stage, canvas, bar, name, slogan, isDark }: Parts): Promise<MountedPress> {
  await lettersFor(name + slogan);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const press = new Press(canvas, { tone: isDark ? DARK : LIGHT, slogan, calm: prefersCalm() });
  let size = "";
  let wanted = name;

  const fit = () => {
    const box = stage.getBoundingClientRect();
    const hinge = bar.getBoundingClientRect();
    const inner = hinge.height / 2;
    const head = Number.parseFloat(getComputedStyle(stage).getPropertyValue("--head")) || 0;
    const gap = box.width < 700 ? 6 : 12;
    const next = [box.width, box.height, hinge.top - box.top, hinge.height].map(Math.round).join();
    if (next === size || !box.width) return;
    size = next;
    press.resize({ width: box.width, height: box.height, hinge: hinge.top - box.top + inner, inner, length: Math.max(80, hinge.top - box.top - head - gap) });
  };
  press.show(name);
  fit();

  const sizes = new ResizeObserver(fit);
  sizes.observe(stage);
  sizes.observe(bar);
  const sight = new IntersectionObserver(([entry]) => entry.isIntersecting || press.skip());
  sight.observe(stage);
  const calm = () => press.calmDown(motion.matches);
  motion.addEventListener("change", calm);

  const stop = new AbortController();
  const at = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top] as const;
  };
  const listen = (type: "pointerdown" | "pointermove" | "pointerup" | "pointercancel", handle: (event: PointerEvent) => void) => canvas.addEventListener(type, handle, { signal: stop.signal });
  let start: readonly [number, number] | null = null;
  listen("pointerdown", (event) => {
    if (event.button !== 0) return;
    start = at(event);
    // On a touch screen this movement scrolls the page, so there the sheet only answers to a tap.
    if (event.pointerType !== "touch" && press.grab(...start)) canvas.setPointerCapture(event.pointerId);
  });
  listen("pointermove", (event) => {
    const [x, y] = at(event);
    if (press.isHeld) press.pull(y);
    else canvas.style.cursor = press.isOnSheet(x, y) ? "grab" : press.isOnBlock(x, y) ? "pointer" : "";
  });
  listen("pointerup", (event) => {
    const [x, y] = at(event);
    const isTap = start && Math.hypot(x - start[0], y - start[1]) < 8;
    start = null;
    if (press.isHeld) press.letGo();
    if (!isTap) return;
    if (press.isOnSheet(x, y)) void press.print();
    else press.poke(x, y);
  });
  listen("pointercancel", () => {
    start = null;
    press.letGo();
  });

  return {
    write(text) {
      wanted = text;
      if (document.fonts.check('100px "Rozha One"', text)) press.write(text);
      else void lettersFor(text).then(() => text === wanted && press.write(text));
    },
    print: () => void press.print(),
    async finish() {
      if (press.isDone) return;
      // A hidden tab draws nothing, so the press would never finish. Nobody should wait for that.
      await Promise.race([press.print(), new Promise((resolve) => setTimeout(resolve, 4500))]);
    },
    paint: (dark) => press.paint(dark ? DARK : LIGHT),
    destroy() {
      stop.abort();
      sizes.disconnect();
      sight.disconnect();
      motion.removeEventListener("change", calm);
      press.destroy();
    },
  };
}
