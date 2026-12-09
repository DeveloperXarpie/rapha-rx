import { describe, expect, it } from 'vitest';
import { fork, mulberry32, withSeededMathRandom } from '../rng';
import { sampleResident, type Resident } from '../profiles';
import { playerFor } from '../player';
import { BASELINE } from '../variant';
import { ROUND_CAP_S, TouchClock } from '../adapters/harness';
import { baggageSortAdapter } from '../adapters/baggageSort';
import { ladderLength } from '../../ladders';
import { baggageSortOutcome } from '../../roundOutcome';

const ctx = { day: 0, minutesIntoDay: 0, recentFails: 0, roundsPlayed: 5 };
const play = (r: Resident, level: number, seed: number) =>
  baggageSortAdapter.playRound(level, BASELINE, playerFor(r, ctx, fork(seed, 'p')), fork(seed, 'g'), {
    idlePauseMs: BASELINE.idlePauseMs,
  });
const bot = (id: 'perfectBot' | 'weakBot') => sampleResident(id, mulberry32(1), id);

describe('withSeededMathRandom', () => {
  it('swaps Math.random for the run and restores it, even on a throw', () => {
    const original = Math.random;
    const a = withSeededMathRandom(mulberry32(4), () => [Math.random(), Math.random()]);
    const b = withSeededMathRandom(mulberry32(4), () => [Math.random(), Math.random()]);
    expect(a).toEqual(b);
    expect(() => withSeededMathRandom(mulberry32(4), () => { throw new Error('x'); })).toThrow('x');
    expect(Math.random).toBe(original);
  });
});

describe('TouchClock', () => {
  it('counts seconds past the idle pause as idle, never while studying', () => {
    const c = new TouchClock(30_000);
    c.touch(0);
    for (let t = 0; t < 60; t++) c.tick(t, 1, false);
    expect(c.idleSeconds).toBeCloseTo(30, 0);
    const s = new TouchClock(30_000);
    s.touch(0);
    for (let t = 0; t < 60; t++) s.tick(t, 1, true);
    expect(s.idleSeconds).toBe(0);
  });

  it('starts the 30 s again when a study phase ends, as the app does (IdleTimer, QC bug 1)', () => {
    const c = new TouchClock(30_000);
    c.touch(0);
    c.tick(0, 15, true); // Station Master's study and hold, no touch
    for (let t = 15; t < 45; t++) c.tick(t, 1, false);
    expect(c.idleSeconds).toBe(0);
    c.tick(45, 1, false);
    expect(c.idleSeconds).toBe(1);
  });
});

describe('Baggage Sort adapter', () => {
  it('the perfect bot clears level 1 and the top level', () => {
    expect(play(bot('perfectBot'), 1, 1).outcome).toBe('clear');
    expect(play(bot('perfectBot'), ladderLength('baggage-sort'), 1).outcome).toBe('clear');
  });

  it('the weak bot fails level 10 in most seeds', () => {
    const fails = Array.from({ length: 10 }, (_, s) => play(bot('weakBot'), 10, s)).filter((r) => r.outcome === 'fail');
    expect(fails.length).toBeGreaterThanOrEqual(8);
  });

  it('is deterministic per seed', () => {
    const r = sampleResident('typical', mulberry32(2), 't');
    expect(play(r, 6, 3)).toEqual(play(r, 6, 3));
  });

  it("judges every round with the game's own outcome rule", () => {
    const r = sampleResident('mci', mulberry32(2), 'm');
    for (let s = 0; s < 20; s++) {
      const round = play(r, 1 + (s % 12), s);
      expect(round.outcome).toBe(baggageSortOutcome(round.metrics as never));
      expect(round.boardSeconds).toBeGreaterThan(0);
      expect(round.boardSeconds).toBeGreaterThan(0.9); // the round-end card alone is 0.9 s
    }
  });

  it('a resident who never grabs still ends the round: bags fall into the cart', () => {
    const frozen: Resident = { ...bot('perfectBot'), traits: { ...bot('perfectBot').traits, reactMs: 1e9 } };
    const round = play(frozen, 1, 1);
    expect(round.timedOut).toBe(false);
    expect(round.metrics.durationSeconds).toBeLessThan(ROUND_CAP_S); // the game ended it, not the cap
    expect(round.actions).toBe(0);
  });
});

describe('Baggage Sort adapter: review fixes', () => {
  it('the round-end card is board time, as GameShell credits it (I1)', () => {
    const x = play(sampleResident('typical', mulberry32(2), 't'), 3, 1);
    expect(x.fixedSeconds).toBe(0);
    expect(x.boardSeconds).toBeGreaterThan((x.metrics.durationSeconds as number) - 0.5 + 0.9);
  });
});

describe('Baggage Sort adapter: first play', () => {
  it('a first-timer who misreads the rules does so for the first few bags, not every bag', () => {
    const base = bot('perfectBot');
    const unsure: Resident = { ...base, traits: { ...base.traits, firstPlayConfusion: 1 } };
    const first = { day: 0, minutesIntoDay: 0, recentFails: 0, roundsPlayed: 0 };
    const rounds = Array.from({ length: 20 }, (_, s) => baggageSortAdapter.playRound(
      1, BASELINE, playerFor(unsure, first, fork(s, 'p')), fork(s, 'g'), { idlePauseMs: BASELINE.idlePauseMs },
    ));
    const lostOnLives = rounds.filter((x) => (x.metrics as { endedOnLives: boolean }).endedOnLives).length;
    expect(lostOnLives).toBeLessThanOrEqual(6);
  });
});
