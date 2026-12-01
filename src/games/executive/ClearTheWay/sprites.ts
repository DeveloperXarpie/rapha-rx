/**
 * Artwork paths. Everything here is cut from `assets-src/FreeMe_Assets_01/` into
 * `public/freeme-assets/` by `npm run freeme:assets`, one folder for each art style.
 *
 * The frame ships as one rail per axis and one corner rather than four of each: the game
 * mirrors them into place, so any style works at any board size with any exit.
 */

import type { FreeMeArt } from '../../../lib/ladders/freeMe';

const BASE = '/freeme-assets';

/** The same fish and the same beacon in every style. */
export const FISH = `${BASE}/fish.webp`;
export const EXIT_ARROW = `${BASE}/exit-arrow.webp`;

export const artPath = (art: FreeMeArt, name: string): string => `${BASE}/${art}/${name}.webp`;

/**
 * Obstacle slabs by shape: `<axis><cells>`, and `s1` for the square. A block is 1x1 or a
 * run of two or three cells on one axis, so these five lists cover the board.
 *
 * The variants within a shape are there so that two blocks side by side read as two
 * objects rather than one long one; `skin.ts` picks between them.
 */
export const SLABS = {
  s1: ['block-1x1-a', 'block-1x1-b'],
  h2: ['block-h2-a', 'block-h2-b', 'block-h2-c', 'block-h2-d'],
  h3: ['block-h3-a', 'block-h3-b'],
  v2: ['block-v2-a', 'block-v2-b'],
  v3: ['block-v3-a', 'block-v3-b'],
} as const;

export type SlabShape = keyof typeof SLABS;
