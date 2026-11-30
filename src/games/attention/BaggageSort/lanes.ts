import { BAG_PX, BELT_END, BIN_Y, LANES, LANE_PAINT_TOP, LANE_SCALE, type Size } from './geometry';

/** A fourth bag does not fit under the signs. */
export const MAX_CAPACITY = 3;

/** Bag indices in a lane, front first. A bag holds its place until it fades from the bin. */
export type LaneQueue = readonly number[];

/** Where the k-th bag of a lane rests: the bin, the belt's end, then stacked upward. */
export function stopY(k: number, size: Size): number {
  if (k === 0) return BIN_Y;
  return BELT_END - (k - 1) * BAG_PX[size].h * LANE_SCALE * 0.85;
}

/** The lane's centre line at a height: the slanted belt, then the bin. */
export function laneX(lane: Size, y: number): number {
  const l = LANES[lane];
  if (y > BELT_END) return l.bin;
  const t = Math.max(0, Math.min(1, (y - LANE_PAINT_TOP) / (BELT_END - LANE_PAINT_TOP)));
  return ((l.tl + l.tr) / 2) * (1 - t) + ((l.bl + l.br) / 2) * t;
}

export function isFull(q: LaneQueue, capacity: number): boolean {
  return q.length >= capacity;
}
