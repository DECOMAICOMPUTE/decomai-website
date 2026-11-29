// Poses for the 3D lit grid, as pure functions of time (hero) or scroll progress
// (Engine). Geometry comes from the logo (lib/bays.ts), so the flat end state is the
// symbol itself. Kept free of Three.js so it stays cheap to reason about and test.
import { bayOrder, bayRects, wholeRects, type BayId, type Rect } from "@/lib/bays";

export const WALL = 4;
export const ROOM_HEIGHT = 15;
export const FLAT = 0.6;
export const HERO_SECONDS = 3.4;
export const LAST_STEP = 5;

export type BayPose = {
  id: BayId;
  rect: Rect;
  /** Wall height, or block height for the lit bay. */
  height: number;
  /** How far the hardware inside rises, 0 to 1. */
  lift: number;
  /** 0 is dormant, 1 is switched on (Signal). */
  glow: number;
  label: number;
};

export type LitPose = {
  tilt: number;
  spin: number;
  bays: BayPose[];
  lid: number;
  litOpacity: number;
};

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (edge0: number, edge1: number, value: number) => {
  const t = clamp((value - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixRect = (a: Rect, b: Rect, t: number): Rect => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t)];

// The brand's "lights on" keyframes, as opacity over 0..1 of the flicker.
const FLICKER: [number, number][] = [
  [0, 0],
  [0.18, 0],
  [0.2, 1],
  [0.22, 0.15],
  [0.25, 1],
  [0.27, 0.35],
  [0.3, 1],
];
export function lightsOn(t: number) {
  if (t >= 0.3) return 1;
  for (let i = 1; i < FLICKER.length; i++) {
    const [t1, v1] = FLICKER[i];
    if (t <= t1) {
      const [t0, v0] = FLICKER[i - 1];
      return v0 + (v1 - v0) * ((t - t0) / (t1 - t0 || 1));
    }
  }
  return 1;
}

const TILT = 0.92;
const SPIN = -0.52;

// The logo, flat, with the brand's lights-on flicker; then it tips back, the rooms rise, the hardware lifts, and the lit bay
// switches on with the brand flicker. Then it stays still.
export function heroPose(seconds: number): LitPose {
  const turn = smooth(0.45, 1.9, seconds);
  const rise = smooth(0.7, 2.0, seconds);
  const bays = bayOrder.map((id, i): BayPose => {
    const software = id === "software";
    return {
      id,
      rect: bayRects[id],
      height: software ? mix(FLAT, ROOM_HEIGHT + 9, smooth(1.5, 2.6, seconds)) : mix(FLAT, ROOM_HEIGHT, rise),
      lift: software ? 0 : smooth(1.6 + i * 0.12, 2.5 + i * 0.12, seconds) * 0.55,
      glow: 0,
      label: smooth(2.3, 3.0, seconds),
    };
  });
  return {
    tilt: TILT * turn,
    spin: SPIN * turn,
    bays,
    lid: 0,
    litOpacity: lightsOn(clamp(seconds / 1.2)),
  };
}

// Engine: 0 is one block; 1 to 4 switch on GPU, memory, storage and network; 5 is
// your software switched on, flattening into the logo.
export function enginePose(progress: number): LitPose {
  const p = clamp(progress, 0, LAST_STEP);
  const split = smooth(0.1, 0.85, p);
  const flatten = smooth(4.35, 5, p);
  const blocks = bayOrder.filter((id) => id !== "software");

  const bays = bayOrder.map((id): BayPose => {
    if (id === "software") {
      return {
        id,
        rect: mixRect(wholeRects[id], bayRects[id], split),
        height: mix(0, ROOM_HEIGHT + 9, smooth(3.9, 4.45, p)) * (1 - flatten) + FLAT * flatten,
        lift: 0,
        glow: 1,
        label: smooth(4.05, 4.4, p) * (1 - smooth(4.7, 5, p)),
      };
    }
    const step = blocks.indexOf(id) + 1;
    const near = clamp(1 - Math.abs(p - step) / 0.75);
    return {
      id,
      rect: mixRect(wholeRects[id], bayRects[id], split),
      height: mix(ROOM_HEIGHT, FLAT, flatten),
      lift: near * (1 - flatten),
      glow: near,
      label: split * (1 - flatten) * (p > 4.4 ? 0 : 1),
    };
  });

  return {
    tilt: TILT * (1 - flatten),
    // A slow orbit while you scroll, so the object turns as the story moves.
    spin: (SPIN + 0.34 * Math.min(1, p / 4.3)) * (1 - flatten),
    bays,
    lid: 1 - split,
    litOpacity: 1,
  };
}
