import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../rng';
import {
  RULES, equilibriumClearRate, rule, simulateDays, stepRule, upFirstProbability, type RuleState,
} from '../staircase';
import { nextLevel } from '../../ladders/movement';
import type { RoundOutcome } from '../../roundOutcome';

describe('rng', () => {
  it('is deterministic per seed', () => {
    const a = mulberry32(7);
    const b = mulberry32(7);
    const xs = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(xs);
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
  });
});

describe('stepRule', () => {
  it("baseline matches the app's nextLevel for every state and outcome", () => {
    const base = rule('baseline');
    const outcomes: RoundOutcome[] = ['clear', 'hold', 'fail'];
    for (let level = 1; level <= 30; level++) {
      for (let failStreak = 0; failStreak <= 1; failStreak++) {
        for (const o of outcomes) {
          const s: RuleState = { level, clearStreak: 0, failStreak, warm: false };
          const got = stepRule(base, s, o, 30);
          const want = nextLevel({ level, failStreak }, o, 30);
          expect({ level: got.level, failStreak: got.failStreak }).toEqual(want);
        }
      }
    }
  });

  it('two-up needs two clears in a row; a hold breaks the run', () => {
    const r = rule('twoUp');
    let s: RuleState = { level: 5, clearStreak: 0, failStreak: 0, warm: false };
    s = stepRule(r, s, 'clear', 30);
    expect(s.level).toBe(5);
    s = stepRule(r, s, 'hold', 30);
    s = stepRule(r, s, 'clear', 30);
    expect(s.level).toBe(5);
    s = stepRule(r, s, 'clear', 30);
    expect(s.level).toBe(6);
    s = stepRule(r, s, 'fail', 30);
    expect(s.level).toBe(5);
  });

  it('warm-up climbs on every clear until the first non-clear of the day', () => {
    const r = rule('twoUpWarm');
    let s: RuleState = { level: 1, clearStreak: 0, failStreak: 0, warm: true };
    s = stepRule(r, s, 'clear', 30);
    s = stepRule(r, s, 'clear', 30);
    expect(s.level).toBe(3);
    s = stepRule(r, s, 'hold', 30);
    expect(s.warm).toBe(false);
    s = stepRule(r, s, 'clear', 30);
    expect(s.level).toBe(3);
  });

  it('never leaves 1..maxLevel', () => {
    const r = rule('oneUpOneDown');
    expect(stepRule(r, { level: 1, clearStreak: 0, failStreak: 0, warm: false }, 'fail', 30).level).toBe(1);
    expect(stepRule(r, { level: 30, clearStreak: 0, failStreak: 0, warm: false }, 'clear', 30).level).toBe(30);
  });
});

describe('equilibrium', () => {
  it('reproduces the transformed-staircase targets with no holds', () => {
    expect(equilibriumClearRate(rule('baseline'), 0)).toBeCloseTo(1 - Math.SQRT1_2, 3); // 0.293
    expect(equilibriumClearRate(rule('downAfter3'), 0)).toBeCloseTo(1 - 0.5 ** (1 / 3), 3); // 0.206
    expect(equilibriumClearRate(rule('oneUpOneDown'), 0)).toBeCloseTo(0.5, 3);
    expect(equilibriumClearRate(rule('twoUp'), 0)).toBeCloseTo(Math.SQRT1_2, 3); // 0.707
    expect(equilibriumClearRate(rule('threeUp'), 0)).toBeCloseTo(0.5 ** (1 / 3), 3); // 0.794
  });

  it('holds lower the baseline clear rate', () => {
    expect(equilibriumClearRate(rule('baseline'), 0.4)).toBeLessThan(equilibriumClearRate(rule('baseline'), 0));
  });

  it('up-first probability is 0.5 at equilibrium', () => {
    const r = rule('twoUp');
    const c = equilibriumClearRate(r, 0.2);
    expect(upFirstProbability(r, c, 0.2 * (1 - c))).toBeCloseTo(0.5, 4);
  });

  it('a long run without the daily reset settles at the analytic rate', () => {
    for (const id of ['baseline', 'twoUp'] as const) {
      const out = simulateDays({
        rule: rule(id), ability: 15, slope: 1.5, holdShare: 0, roundsPerDay: 4000, days: 1,
        maxLevel: 30, seed: 3,
      });
      expect(out.settledClearRate).toBeCloseTo(equilibriumClearRate(rule(id), 0), 1);
    }
  });
});

describe('simulateDays', () => {
  const base = { ability: 12, slope: 1.5, holdShare: 0.25, roundsPerDay: 6, days: 500, maxLevel: 30 };

  it('is deterministic per seed', () => {
    const a = simulateDays({ ...base, rule: rule('baseline'), seed: 1 });
    const b = simulateDays({ ...base, rule: rule('baseline'), seed: 1 });
    expect(a).toEqual(b);
  });

  it('a strong player under the baseline climbs one level per round', () => {
    const out = simulateDays({ ...base, ability: 60, rule: rule('baseline'), seed: 1 });
    expect(out.meanPeakLevel).toBeCloseTo(1 + base.roundsPerDay, 5);
  });

  it('two-up halves the climb of a strong player; warm-up restores it', () => {
    const slow = simulateDays({ ...base, ability: 60, rule: rule('twoUp'), seed: 1 });
    const warm = simulateDays({ ...base, ability: 60, rule: rule('twoUpWarm'), seed: 1 });
    expect(slow.meanPeakLevel).toBeCloseTo(1 + base.roundsPerDay / 2, 5);
    expect(warm.meanPeakLevel).toBeCloseTo(1 + base.roundsPerDay, 5);
  });

  it('reports finite rates even with no settled rounds', () => {
    const out = simulateDays({ ...base, ability: 60, rule: rule('baseline'), seed: 1 });
    expect(Number.isNaN(out.settledClearRate)).toBe(false);
  });

  it('every rule in RULES runs', () => {
    for (const r of RULES) expect(simulateDays({ ...base, rule: r, seed: 2 }).rounds).toBe(3000);
  });
});
