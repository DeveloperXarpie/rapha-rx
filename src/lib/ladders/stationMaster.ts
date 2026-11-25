import type { StationMasterParams } from '../dynamicDifficulty';
import { STATION_MASTER } from './anchors.generated';
import { fillLadder, type Anchor } from './fill';
import { STATION_MASTER_SHEET } from './sheet';

/**
 * Station Master's ladder (DIFFICULTY_RULES 3.2, revamp spec section 7): station count,
 * study time per station, grey hold, similar colours. The anchors come from the ladder
 * sheet through `npm run ladders:import`. Every level is an anchor and changes exactly one
 * knob by one step: 5 stations, 5 holds of 500 ms and 13 study cuts of 125 ms over 23
 * levels, so "level up" always changes something.
 */
export const LENGTH = STATION_MASTER.length;
export const ANCHORS: Anchor<StationMasterParams>[] = STATION_MASTER.anchors;
export const SPEC = STATION_MASTER_SHEET.spec;
export const LADDER = fillLadder(ANCHORS, LENGTH, SPEC);
