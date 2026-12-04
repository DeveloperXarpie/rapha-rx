import type { RoundOutcome } from '../roundOutcome';
import { mulberry32 } from './rng';

/**
 * Ladder movement rules as transformed staircases (Levitt 1971), studied without any game:
 * where each rule settles and how far it lets a resident climb in one day. The baseline is
 * the app's rule (movement.ts: up one on a clear, down one after two fails in a row, a hold
 * repeats the level and breaks a run); a test holds the two equal. The others are candidates
 * for the owner; none is in the app.
 */
export interface MoveRule {
  id: RuleId;
  label: string;
  /** Clears in a row to go up one. */
  upAfter: number;
  /** Fails in a row to go down one. */
  downAfter: number;
  /** Each day, climb on every clear until the first round that is not a clear. */
  warmUp: boolean;
}

export type RuleId =
  | 'baseline' | 'downAfter3' | 'oneUpOneDown' | 'twoUp' | 'twoUpWarm' | 'threeUp' | 'threeUpWarm';

export const RULES: readonly MoveRule[] = [
  { id: 'baseline', label: 'Today: up 1 per clear, down after 2 fails', upAfter: 1, downAfter: 2, warmUp: false },
  { id: 'downAfter3', label: 'Up 1 per clear, down after 3 fails', upAfter: 1, downAfter: 3, warmUp: false },
  { id: 'oneUpOneDown', label: 'Up 1 per clear, down after 1 fail', upAfter: 1, downAfter: 1, warmUp: false },
  { id: 'twoUp', label: 'Up after 2 clears in a row, down after 1 fail', upAfter: 2, downAfter: 1, warmUp: false },
  { id: 'twoUpWarm', label: 'As above, with a daily warm-up', upAfter: 2, downAfter: 1, warmUp: true },
  { id: 'threeUp', label: 'Up after 3 clears in a row, down after 1 fail', upAfter: 3, downAfter: 1, warmUp: false },
  { id: 'threeUpWarm', label: 'As above, with a daily warm-up', upAfter: 3, downAfter: 1, warmUp: true },
];

export function rule(id: RuleId): MoveRule {
  const r = RULES.find((x) => x.id === id);
  if (!r) throw new Error(`no rule ${id}`);
  return r;
}

export interface RuleState {
  level: number;
  clearStreak: number;
  failStreak: number;
  /** In the day's warm-up: no round other than a clear yet. */
  warm: boolean;
}

export function stepRule(r: MoveRule, s: RuleState, outcome: RoundOutcome, maxLevel: number): RuleState {
  if (outcome === 'clear') {
    if (s.warm) return { level: Math.min(maxLevel, s.level + 1), clearStreak: 0, failStreak: 0, warm: true };
    const k = s.clearStreak + 1;
    if (k >= r.upAfter) return { level: Math.min(maxLevel, s.level + 1), clearStreak: 0, failStreak: 0, warm: false };
    return { level: s.level, clearStreak: k, failStreak: 0, warm: false };
  }
  if (outcome === 'hold') return { level: s.level, clearStreak: 0, failStreak: 0, warm: false };
  const j = s.failStreak + 1;
  if (j >= r.downAfter) return { level: Math.max(1, s.level - 1), clearStreak: 0, failStreak: 0, warm: false };
  return { level: s.level, clearStreak: 0, failStreak: j, warm: false };
}

/**
 * At one level with fixed chances c (clear) and h (hold), the chance that the rule moves
 * up before it moves down, starting from no streak. Absorbing Markov chain, solved by
 * iteration.
 */
export function upFirstProbability(r: MoveRule, c: number, h: number): number {
  const f = 1 - c - h;
  const C = new Array<number>(r.upAfter).fill(0.5); // clear streak k (C[0]: no streak)
  const F = new Array<number>(r.downAfter).fill(0.5); // fail streak j (F[0] unused)
  const afterClear = (k: number) => (k + 1 >= r.upAfter ? 1 : C[k + 1]);
  const afterFail = (j: number) => (j + 1 >= r.downAfter ? 0 : F[j + 1]);
  for (let it = 0; it < 200000; it++) {
    let delta = 0;
    for (let k = 0; k < r.upAfter; k++) {
      const v = c * afterClear(k) + h * C[0] + f * afterFail(0);
      delta = Math.max(delta, Math.abs(v - C[k]));
      C[k] = v;
    }
    for (let j = 1; j < r.downAfter; j++) {
      const v = c * afterClear(0) + h * C[0] + f * afterFail(j);
      delta = Math.max(delta, Math.abs(v - F[j]));
      F[j] = v;
    }
    if (delta < 1e-13) break;
  }
  return C[0];
}

/**
 * The clear rate at which the rule stops drifting: up-first and down-first equally likely.
 * `holdShare` is the share of non-clear rounds that are holds (0 for Free Me, which has none).
 */
export function equilibriumClearRate(r: MoveRule, holdShare: number): number {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 60; i++) {
    const c = (lo + hi) / 2;
    const p = upFirstProbability(r, c, holdShare * (1 - c));
    if (p < 0.5) lo = c; else hi = c;
  }
  return (lo + hi) / 2;
}

export interface DayRunOptions {
  rule: MoveRule;
  /** The level at which this player clears half the time. */
  ability: number;
  /** How quickly clears fall off around `ability`, in levels. */
  slope: number;
  holdShare: number;
  roundsPerDay: number;
  days: number;
  maxLevel: number;
  seed: number;
  /** Level each day starts at; the app's rule is 1. */
  startLevel?: number;
}

export interface DayRunStats {
  rounds: number;
  meanPeakLevel: number;
  meanEndLevel: number;
  clearRate: number;
  clearOrHoldRate: number;
  /** Clear rate after the day's first non-clear round (the climb excluded); null if none. */
  settledClearRate: number | null;
  /** Mean 1-based round of the day's first fail; days without one count as roundsPerDay + 1. */
  meanFirstFailRound: number;
  endsOnClearShare: number;
  /** Runs of 3 or more fails in a row, per 100 rounds. */
  failRuns3Per100: number;
  /** Visible level drops per day. */
  dropsPerDay: number;
}

/** A logistic player: chance of a clear at `level`. */
export function clearChance(level: number, ability: number, slope: number): number {
  return 1 / (1 + Math.exp((level - ability) / slope));
}

/**
 * Days played under a rule by a fixed logistic player: no learning, no fatigue, every day
 * starting fresh (the app resets to level 1 daily). Structural, not a resident model.
 */
export function simulateDays(o: DayRunOptions): DayRunStats {
  const rng = mulberry32(o.seed);
  let rounds = 0, clears = 0, holds = 0, settledRounds = 0, settledClears = 0;
  let peakSum = 0, endSum = 0, firstFailSum = 0, endsOnClear = 0, failRuns3 = 0, drops = 0;
  for (let d = 0; d < o.days; d++) {
    let s: RuleState = { level: o.startLevel ?? 1, clearStreak: 0, failStreak: 0, warm: o.rule.warmUp };
    let peak = s.level, settled = false, firstFail = 0, run = 0;
    let last: RoundOutcome = 'hold';
    for (let i = 1; i <= o.roundsPerDay; i++) {
      const pc = clearChance(s.level, o.ability, o.slope);
      const x = rng();
      const outcome: RoundOutcome = x < pc ? 'clear' : x < pc + o.holdShare * (1 - pc) ? 'hold' : 'fail';
      rounds++;
      if (settled) { settledRounds++; if (outcome === 'clear') settledClears++; }
      if (outcome === 'clear') clears++;
      else {
        settled = true;
        if (outcome === 'hold') holds++;
      }
      if (outcome === 'fail') {
        if (!firstFail) firstFail = i;
        run++;
        if (run === 3) failRuns3++;
      } else run = 0;
      const next = stepRule(o.rule, s, outcome, o.maxLevel);
      if (next.level < s.level) drops++;
      s = next;
      peak = Math.max(peak, s.level);
      last = outcome;
    }
    peakSum += peak;
    endSum += s.level;
    firstFailSum += firstFail || o.roundsPerDay + 1;
    if (last === 'clear') endsOnClear++;
  }
  return {
    rounds,
    meanPeakLevel: peakSum / o.days,
    meanEndLevel: endSum / o.days,
    clearRate: clears / rounds,
    clearOrHoldRate: (clears + holds) / rounds,
    settledClearRate: settledRounds ? settledClears / settledRounds : null,
    meanFirstFailRound: firstFailSum / o.days,
    endsOnClearShare: endsOnClear / o.days,
    failRuns3Per100: (failRuns3 / rounds) * 100,
    dropsPerDay: drops / o.days,
  };
}
