import type { BaggageSortParams } from '../dynamicDifficulty';
import { BAGGAGE_SORT } from './anchors.generated';
import { fillLadder, type Anchor } from './fill';
import { BAGGAGE_SORT_SHEET } from './sheet';

/**
 * Baggage Sort's ladder (baggage design spec section 7). The anchors come from the ladder
 * sheet through `npm run ladders:import`. Every level is an anchor and makes exactly one
 * knob harder by one step, so "level up" always changes something.
 */
export const LENGTH = BAGGAGE_SORT.length;
export const ANCHORS: Anchor<BaggageSortParams>[] = BAGGAGE_SORT.anchors;
export const SPEC = BAGGAGE_SORT_SHEET.spec;
export const LADDER = fillLadder(ANCHORS, LENGTH, SPEC);
