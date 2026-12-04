import { describe, expect, it } from 'vitest';
import { fork, mulberry32 } from '../rng';
import { sampleResident, type Resident } from '../profiles';
import { playerFor } from '../player';
import { BASELINE } from '../variant';
import { spotFocusAdapter } from '../adapters/spotFocus';
import { ladderLength } from '../../ladders';
import { spotFocusOutcome } from '../../roundOutcome';
import { GIVE_UP_DELAY_S } from '../../../games/attention/SpotFocus/timing';

const ctx = { day: 0, minutesIntoDay: 0, recentFails: 0, roundsPlayed: 5 };
const play = (r: Resident, level: number, seed: number) =>
  spotFocusAdapter.playRound(level, BASELINE, playerFor(r, ctx, fork(seed, 'p')), fork(seed, 'g'), {
    idlePauseMs: BASELINE.idlePauseMs,
  });
const bot = (id: 'perfectBot' | 'weakBot') => sampleResident(id, mulberry32(1), id);

describe('Spot Focus adapter', () => {
  it('the perfect bot finds everything at level 1 and the top, with no wrong taps', () => {
    for (const level of [1, ladderLength('spot-focus')]) {
      const x = play(bot('perfectBot'), level, 1);
      expect(x.outcome).toBe('clear');
      expect(x.metrics.falseTaps).toBe(0);
    }
  });

  it('the weak bot gives up on the top level, never before the button appears', () => {
    const rounds = Array.from({ length: 10 }, (_, s) => play(bot('weakBot'), ladderLength('spot-focus'), s));
    expect(rounds.filter((x) => x.gaveUp).length).toBeGreaterThanOrEqual(8);
    for (const x of rounds.filter((y) => y.gaveUp)) expect(x.boardSeconds).toBeGreaterThanOrEqual(GIVE_UP_DELAY_S);
  });

  it("judges with the game's own rule, never runs to the cap, and is deterministic", () => {
    const r = sampleResident('mci', mulberry32(3), 'm');
    for (let s = 0; s < 12; s++) {
      const x = play(r, 1 + 2 * s, s);
      expect(x.outcome).toBe(spotFocusOutcome({
        found: x.metrics.differencesFound as number, total: x.metrics.totalDifferences as number,
        falseTaps: x.metrics.falseTaps as number, gaveUp: x.gaveUp,
      }));
      expect(x.timedOut).toBe(false);
    }
    expect(play(r, 9, 2)).toEqual(play(r, 9, 2));
  });
});
