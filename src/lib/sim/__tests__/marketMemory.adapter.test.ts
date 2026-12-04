import { describe, expect, it } from 'vitest';
import { fork, mulberry32 } from '../rng';
import { sampleResident, type Resident } from '../profiles';
import { playerFor } from '../player';
import { BASELINE } from '../variant';
import { marketMemoryAdapter } from '../adapters/marketMemory';
import { tapCrate, walkMs } from '../rules/marketMemory';
import { ladderLength } from '../../ladders';
import { marketMemoryOutcome } from '../../roundOutcome';
import { isSecondTripPending, requestSecondTrip } from '../../../games/memory/MarketMemory/secondTrip';
import type { RoundContext } from '../types';

const ctx = { day: 0, minutesIntoDay: 0, recentFails: 0, roundsPlayed: 5 };
const play = (r: Resident, level: number, seed: number, extra: Partial<RoundContext> = {}) =>
  marketMemoryAdapter.playRound(level, BASELINE, playerFor(r, ctx, fork(seed, 'p')), fork(seed, 'g'), {
    idlePauseMs: BASELINE.idlePauseMs, ...extra,
  });
const bot = (id: 'perfectBot' | 'weakBot') => sampleResident(id, mulberry32(1), id);

describe('Shopping List screen rules (copied)', () => {
  it('a picked crate unpicks, and a full cart refuses', () => {
    expect(tapCrate(['a'], 'a', 3)).toEqual([]);
    expect(tapCrate(['a', 'b'], 'c', 2)).toEqual(['a', 'b']);
    expect(tapCrate(['a'], 'b', 2)).toEqual(['a', 'b']);
  });

  it('the walk is cover, retention and reveal', () => {
    expect(walkMs(1500)).toBe(120 + 40 + 1500 + 120);
  });
});

describe('Shopping List adapter', () => {
  it('the perfect bot clears level 1 and the top level', () => {
    for (const level of [1, ladderLength('market-memory')]) expect(play(bot('perfectBot'), level, 1).outcome).toBe('clear');
  });

  it('the weak bot fails the top level in most seeds', () => {
    const fails = Array.from({ length: 10 }, (_, s) => play(bot('weakBot'), ladderLength('market-memory'), s))
      .filter((x) => x.outcome === 'fail');
    expect(fails.length).toBeGreaterThanOrEqual(8);
  });

  it('studying the list is study time and longer lists take longer to study', () => {
    const r = sampleResident('typical', mulberry32(3), 't');
    const a = play(r, 1, 1);
    const b = play(r, ladderLength('market-memory'), 1);
    expect(a.studySeconds).toBeGreaterThan(0);
    expect(b.studySeconds).toBeGreaterThan(a.studySeconds);
  });

  it("judges with the game's own rule, is deterministic and always picks something", () => {
    const r = sampleResident('mci', mulberry32(3), 'm');
    for (let s = 0; s < 10; s++) {
      const x = play(r, 1 + 2 * s, s);
      expect(x.outcome).toBe(marketMemoryOutcome(x.metrics as never));
      expect((x.metrics.correct as number) + (x.metrics.wrong as number)).toBeGreaterThan(0);
    }
    expect(play(r, 9, 2)).toEqual(play(r, 9, 2));
  });

  it('runs the second trip on the first list: a hold, never a move of the ladder', () => {
    const r = sampleResident('typical', mulberry32(3), 't');
    const visit = { id: 'sim:t:0:memory:1', round: 0 };
    const first = play(r, 5, 1, { visit });
    play(r, 5, 2, { visit: { ...visit, round: 1 } });
    requestSecondTrip(visit.id);
    const trip = play(r, 5, 3, { visit: { ...visit, round: 2 }, secondTripHeldSeconds: 400 });
    expect(trip.outcome).toBe('hold');
    expect(trip.metrics.secondTrip).toBe(true);
    expect(trip.metrics.listLength).toBe(first.metrics.listLength);
    expect(trip.studySeconds).toBe(0);
    expect(isSecondTripPending(visit.id)).toBe(false);
  });
});
