/** Baggage Sort's art, prepared by scripts/prepare_baggage_sort_assets.py. */
import { SIZE_NAMES, type Size } from './geometry';
import type { BagSpec } from './round';

const BASE = '/baggage-assets';

export const BOARD_SRC = `${BASE}/board.webp`;

export function bagSrc(size: Size, colour: number): string {
  return `${BASE}/bag-${SIZE_NAMES[size]}-${colour}.png`;
}

/** Everything a round draws, decoded before its first bag comes in. */
export function roundSpriteUrls(schedule: readonly BagSpec[]): string[] {
  return [...new Set([BOARD_SRC, ...schedule.map((b) => bagSrc(b.size, b.colour))])];
}
