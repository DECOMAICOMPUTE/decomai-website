import type { BlockId } from "@/data/content";

export type BayId = BlockId | "software";
export type Rect = [x: number, y: number, width: number, height: number];

// The logo's five bays on its 100-unit grid (docs/BRAND.md). In the diagrams each
// bay holds one building block; the lit bay is always your software.
export const bayRects: Record<BayId, Rect> = {
  gpu: [6, 6, 34, 52],
  storage: [6, 64, 34, 30],
  memory: [46, 6, 48, 24],
  software: [46, 36, 48, 28],
  network: [46, 70, 48, 24],
};

// The same bays grown across the gutters until they touch: one block, seams visible.
export const wholeRects: Record<BayId, Rect> = {
  gpu: [6, 6, 37, 55],
  storage: [6, 61, 37, 33],
  memory: [43, 6, 51, 27],
  software: [43, 33, 51, 34],
  network: [43, 67, 51, 27],
};

export const bayOrder: BayId[] = ["gpu", "memory", "storage", "network", "software"];
