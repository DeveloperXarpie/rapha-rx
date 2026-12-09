/**
 * Baggage Sort board geometry, in the background's own pixel space (941 x 1672), from the
 * approved prototype (docs/baggage-sort/prototype-v4.html).
 */

export const CANVAS_W = 941;
export const CANVAS_H = 1672;

/**
 * The band that must stay on screen: the whole of the outer lanes, rails and bins
 * included. The art's frames run to x 0 and x 940 at the bins, so nothing can be
 * cropped. It was the drop bands (30..920) until QC #19: on a phone that cut the outer
 * rails and bins off at the screen edges.
 */
export const SAFE_X = [0, CANVAS_W] as const;

/** Where the header's back and sound buttons sit: the old safe band's edges. */
export const HEADER_X = [30, 920] as const;

/** Edge colours of the background art, for the leftover height above and below. */
export const GROUND = { top: '#7BCCFE', bottom: '#E6C08C' } as const;

/** Where wheels sit on the top belt. */
export const BELT_Y = 634;
/** A drop at or below this is aimed at a lane. */
export const DROP_LINE = 700;
export const LANE_TOP = 940;
/** The lane belts' painted top, where `tl` and `tr` are measured. */
export const LANE_PAINT_TOP = 912;
export const BELT_END = 1262;
export const BIN_Y = 1394;
export const LANE_SCALE = 0.8;

/** tiny, small, medium, large */
export type Size = 0 | 1 | 2 | 3;
export const SIZE_NAMES = ['tiny', 'small', 'medium', 'large'] as const;

export const BAG_PX: Record<Size, { w: number; h: number }> = {
  0: { w: 110, h: 106 },
  1: { w: 137, h: 138 },
  2: { w: 165, h: 169 },
  3: { w: 191, h: 252 },
};

/** The belt each bag needs to itself: a Large bag and a little air. */
export const MIN_BAG_GAP_PX = BAG_PX[3].w + 20;

/** Inner edges of a lane belt (top and bottom), its bin centre, and its drop band. */
export interface LaneGeom {
  tl: number; tr: number; bl: number; br: number; bin: number; x0: number; x1: number;
}

export const LANES: readonly LaneGeom[] = [
  { tl: 60, tr: 205, bl: 45, br: 182, bin: 103, x0: 30, x1: 240 },
  { tl: 280, tr: 425, bl: 268, br: 415, bin: 343, x0: 240, x1: 467 },
  { tl: 505, tr: 655, bl: 512, br: 665, bin: 590, x0: 467, x1: 697 },
  { tl: 735, tr: 885, bl: 748, br: 902, bin: 838, x0: 697, x1: 920 },
];

/** The lane under a stage point, or null. */
export function laneAt(x: number, y: number): Size | null {
  if (y < DROP_LINE) return null;
  const i = LANES.findIndex((l) => x >= l.x0 && x < l.x1);
  return i < 0 ? null : (i as Size);
}
