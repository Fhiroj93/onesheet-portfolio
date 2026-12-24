import { onFrame, prefersCalm } from "./ticker";

/**
 * A wide roller paints the wall while the page scrolls. New browsers do it in the style sheet alone (see wall.css).
 * This does the same for the others. Only transforms change, and nothing runs while nobody scrolls.
 */

/** Where the roller stands in the window, from the top. The style sheet has the same number. */
const HEIGHT = 0.8;
/** The pattern on the roller repeats after this many pixels. */
const PATTERN = 180;

interface Wall {
  wall: HTMLElement;
  paint: HTMLElement;
  way: HTMLElement;
  grain: HTMLElement;
}

export function rollWall({ wall, paint, way, grain }: Wall): () => void {
  if (prefersCalm() || CSS.supports("animation-timeline: view()")) return () => {};
  let stop: (() => void) | null = null;
  let top = 0;
  let tall = 0;
  let shown = -1;

  const place = (y: number) => {
    paint.style.transform = way.style.transform = `translateY(${(y - tall).toFixed(1)}px)`;
    // The front of a roller moves with half the way it covers.
    grain.style.transform = `translateY(${((y * 0.64) % PATTERN).toFixed(1)}px)`;
  };
  const frame = (ms: number) => {
    const goal = Math.max(0, Math.min(tall, scrollY + innerHeight * HEIGHT - top));
    // Heavy things start late and stop late.
    shown = shown < 0 ? goal : shown + (goal - shown) * (1 - Math.exp(-ms / 70));
    const isThere = Math.abs(goal - shown) < 0.4;
    if (isThere) stop = null;
    place(shown);
    return !isThere;
  };
  const wake = () => {
    if (scrollY + innerHeight < top - 200 || scrollY > top + tall + 200) return;
    stop ??= onFrame(frame);
  };
  const sizes = new ResizeObserver(() => {
    const box = wall.getBoundingClientRect();
    top = box.top + scrollY;
    tall = box.height;
    shown = -1;
    stop ??= onFrame(frame);
  });
  sizes.observe(wall);
  sizes.observe(document.documentElement);
  addEventListener("scroll", wake, { passive: true });
  return () => {
    stop?.();
    sizes.disconnect();
    removeEventListener("scroll", wake);
  };
}
