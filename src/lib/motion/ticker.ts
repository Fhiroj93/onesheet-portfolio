/**
 * One frame loop for the whole page. It stops by itself when nobody needs it,
 * and the browser pauses it when the tab is hidden.
 */
export type Frame = (ms: number) => boolean | void;

const frames = new Set<Frame>();
let request = 0;
let last = 0;

function loop(now: number) {
  // A slow frame or a hidden tab must not make things jump, so one step is never longer than 50 ms.
  const ms = Math.max(0, Math.min(50, now - last));
  last = now;
  for (const frame of [...frames]) if (frame(ms) === false) frames.delete(frame);
  request = frames.size ? requestAnimationFrame(loop) : 0;
}

/** Calls `frame` on every frame until it returns false or the returned function is called. */
export function onFrame(frame: Frame): () => void {
  frames.add(frame);
  if (!request) {
    last = performance.now();
    request = requestAnimationFrame(loop);
  }
  return () => void frames.delete(frame);
}

export const prefersCalm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
