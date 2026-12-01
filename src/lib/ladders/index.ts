import { LADDER as MARKET_MEMORY } from './marketMemory';
import { LADDER as SPOT_FOCUS } from './spotFocus';
import { LADDER as SERVE_GUESTS } from './serveGuests';
import { LADDER as STATION_MASTER } from './stationMaster';
import { LADDER as BAGGAGE_SORT } from './baggageSort';
import { LADDER as FREE_ME } from './freeMe';

/**
 * The numbered difficulty ladders (plan 3a). These games read their round parameters
 * from a ladder row instead of interpolating a 0-1 score. Bump the version whenever a
 * value changes; every round logs it (DIFFICULTY_RULES S9).
 */
export const LADDER_VERSION = '0.5';

const LADDERS: Record<string, readonly unknown[]> = {
  'market-memory': MARKET_MEMORY,
  'spot-focus': SPOT_FOCUS,
  'serve-guests': SERVE_GUESTS,
  'train-yard': STATION_MASTER,
  'baggage-sort': BAGGAGE_SORT,
  'clear-the-way': FREE_ME,
};

export const LADDER_GAMES = Object.keys(LADDERS);

export function isLadderGame(gameId: string): boolean {
  return gameId in LADDERS;
}

export function ladderLength(gameId: string): number {
  return LADDERS[gameId]?.length ?? 0;
}

/** The parameters for a level, clamped to the ladder. */
export function ladderParams(gameId: string, level: number): unknown {
  const ladder = LADDERS[gameId];
  if (!ladder) throw new Error(`no ladder for ${gameId}`);
  return ladder[Math.max(1, Math.min(ladder.length, level)) - 1];
}
