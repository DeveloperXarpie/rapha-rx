import { BAG_PX, BELT_END, BIN_Y, LANES, LANE_PAINT_TOP, LANE_SCALE, type Size } from './geometry';

/** A fourth bag does not fit under the signs. */
export const MAX_CAPACITY = 3;

/** Bag indices in a lane, front first. A bag holds its place until it fades from the bin. */
export type LaneQueue = readonly number[];

/**
 * How big a bag is drawn once it is in a lane: LANE_SCALE, unless a full lane of that
 * size would not then fit between the bin's floor and the lane's painted top. Only the
 * Large bag is cut down (to about 0.64); before QC #22 three Large bags were stacked
 * 15% into each other and the bin bag ran up into the one behind it.
 */
export function laneScale(size: Size): number {
  return Math.min(LANE_SCALE, (BIN_Y - LANE_PAINT_TOP) / (MAX_CAPACITY * BAG_PX[size].h));
}

/**
 * Where the k-th bag of a lane rests (its wheels): the bin, then the belt's end, then
 * stacked upward one drawn bag height at a time, so no two bags ever overlap. A bag in
 * the bin that stands taller than the belt's end pushes the queue up above it.
 */
export function stopY(k: number, size: Size): number {
  if (k === 0) return BIN_Y;
  const h = BAG_PX[size].h * laneScale(size);
  return Math.min(BELT_END, BIN_Y - h) - (k - 1) * h;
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
