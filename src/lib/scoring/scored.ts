import type { RoundRecord } from '../db';

/**
 * The rounds a skill score is made from: finished rounds inside the category's ten
 * minutes. Since v6 the round log also holds extra, test, left and interrupted rounds;
 * before v6 it held only finished core rounds, which is why a missing field counts.
 */
export function isScoredRound(r: RoundRecord): boolean {
  return (r.bucket ?? 'core') === 'core' && (r.endState ?? 'finished') === 'finished' && r.helped !== true;
}

/** When a round ended: `endedAt` since v6, `at` on older rows. */
export function roundEnd(r: RoundRecord): number {
  return r.endedAt ?? r.at ?? 0;
}
