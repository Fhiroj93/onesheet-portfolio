/**
 * How a sheet of paper bends while it swings down on the type and is peeled off again.
 *
 * The sheet hangs on a hinge and only bends around lines parallel to it. So its shape is one curve, seen from the side.
 * A pose gives the angle of the paper at every distance from the hinge (0 to 1):
 * 0 = lies on the upper side with the print up, half a turn = lies face down on the type.
 */
export type Pose = (distance: number) => number;

const { PI, sin, cos, min, max } = Math;

/** Lies flat and shows the print. */
export const lying: Pose = () => 0;

/** Swings over the hinge. A hand pulls the free edge first, then the air holds it back until it slaps down. */
export function closing(time: number): Pose {
  const turn = PI * time;
  const bend = 0.62 * sin(2 * PI * time);
  return (distance) => max(0, min(PI, turn + bend * distance));
}

/** Peels from the free edge back to the hinge. The curl rolls over the type and gets tighter near the end. */
export function peeling(time: number): Pose {
  const front = 1 - time;
  const radius = 0.17 * min(1, front / 0.4) ** 0.8 + 0.0001;
  return (distance) => (distance <= front ? PI : max(0, PI - (distance - front) / radius));
}

/** After the peel the free edge flaps once or twice. */
export function flapping(time: number): Pose {
  const height = 0.34 * (1 - time) ** 2 * Math.abs(sin(PI * 2 * time));
  return (distance) => height * distance;
}

export interface Strip {
  /** Distances from the hinge at both ends, 0 to 1. */
  from: number;
  to: number;
  /** Place on the screen, measured from the hinge. Down is positive. */
  top: number;
  height: number;
  /** Things closer to the eye look larger. */
  zoom: number;
  /** True when the printed side is seen. */
  isFront: boolean;
  /** 0 = in full light, 1 = turned away from it. */
  shade: number;
}

/** The light comes from the upper edge of the screen. */
const LIGHT = { y: -0.42, z: 0.91 };

/**
 * Cuts the bent sheet into strips and says where each one is on the screen. Strips later in the list lie on top.
 * `inner` is the distance from the hinge to the sheet, `length` the sheet itself, `eye` how far away the viewer is.
 */
export function stripsOf(pose: Pose, { inner, length, eye, strips = 90 }: { inner: number; length: number; eye: number; strips?: number }): { strips: Strip[]; highest: number; free: { y: number; z: number } } {
  const result: Strip[] = [];
  const start = pose(0);
  let y = -cos(start) * inner;
  let z = sin(start) * inner;
  let highest = z;
  const place = () => {
    const zoom = eye / max(eye * 0.2, eye - z);
    return { screen: y * zoom, zoom };
  };
  let last = place();
  const part = length / strips;
  for (let index = 0; index < strips; index++) {
    const angle = pose((index + 0.5) / strips);
    y -= cos(angle) * part;
    z = max(0, z + sin(angle) * part);
    highest = max(highest, z);
    const next = place();
    const isFront = next.screen < last.screen;
    const facing = (sin(angle) * LIGHT.y + cos(angle) * LIGHT.z) * (isFront ? 1 : -1);
    const strip: Strip = {
      from: index / strips,
      to: (index + 1) / strips,
      top: min(last.screen, next.screen),
      height: Math.abs(next.screen - last.screen),
      zoom: (last.zoom + next.zoom) / 2,
      isFront,
      shade: max(0, min(1, 1 - facing / LIGHT.z)),
    };
    const before = result.at(-1);
    // Flat parts become one long strip, so a resting sheet costs almost nothing.
    if (before && before.isFront === isFront && Math.abs(before.shade - strip.shade) < 0.004 && Math.abs(before.zoom - strip.zoom) < 0.0004) {
      before.to = strip.to;
      before.height += strip.height;
      before.top = min(before.top, strip.top);
    } else result.push(strip);
    last = next;
  }
  return { strips: result, highest, free: { y, z } };
}
