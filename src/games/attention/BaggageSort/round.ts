/**
 * Baggage Sort's round (design spec sections 4 and 6). Pure: every event returns a new
 * state, and time is whatever clock the caller passes (the board's, which stops on pause).
 */
import type { BaggageSortParams } from '../../../lib/dynamicDifficulty';
import type { Size } from './geometry';

export const LIVES = 3;

/** The most distinct sizes come first; the near neighbours join as the ladder rises. */
export const SIZES_IN_PLAY: Record<2 | 3 | 4, readonly Size[]> = {
  2: [0, 3],
  3: [0, 2, 3],
  4: [0, 1, 2, 3],
};

export interface BagSpec {
  /** Spawn order. */
  index: number;
  size: Size;
  /** 1-based sprite colour. */
  colour: number;
  spawnAtMs: number;
}

export type BagOutcome = 'hit' | 'wrong' | 'miss';

export interface DropRecord {
  bag: number;
  size: Size;
  lane: Size;
  correct: boolean;
  full: boolean;
  t: number;
}

export interface RoundState {
  schedule: readonly BagSpec[];
  /** Each bag's first resolution (spec 6); nothing that happens later changes it. */
  outcome: (BagOutcome | null)[];
  outcomeAt: (number | null)[];
  /** Times each bag has reached the belt's end. */
  laps: number[];
  /** In a bin, or lost. */
  done: boolean[];
  drops: DropRecord[];
  lives: number;
  over: null | 'lives' | 'done';
}

function shuffle<T>(xs: readonly T[], rng: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** The sizes of the first, middle and last third: n/3 each, the middle takes a remainder. */
function thirdSizes(n: number): [number, number, number] {
  const n3 = Math.floor(n / 3);
  return [n3, n - 2 * n3, n3];
}

export function dealSchedule(p: BaggageSortParams, rng: () => number): BagSpec[] {
  const inPlay = SIZES_IN_PLAY[p.sizes];
  const sizes = thirdSizes(p.bagCount).flatMap((count) => {
    // Shuffled first, so an uneven third gives its odd bags to a random size.
    const order = shuffle(inPlay, rng);
    return shuffle(Array.from({ length: count }, (_, i) => order[i % order.length]), rng);
  });
  return sizes.map((size, index) => ({
    index,
    size,
    colour: 1 + Math.floor(rng() * p.colours),
    spawnAtMs: index * p.spawnIntervalMs,
  }));
}

export function createRound(schedule: readonly BagSpec[]): RoundState {
  return {
    schedule,
    outcome: schedule.map(() => null),
    outcomeAt: schedule.map(() => null),
    laps: schedule.map(() => 0),
    done: schedule.map(() => false),
    drops: [],
    lives: LIVES,
    over: null,
  };
}

const replaceAt = <T>(xs: readonly T[], i: number, x: T): T[] => xs.map((y, j) => (j === i ? x : y));

const closed = (s: RoundState, bag: number) => s.over !== null || s.done[bag];

function resolve(s: RoundState, bag: number, outcome: BagOutcome, t: number): RoundState {
  if (s.outcome[bag] !== null) return s;
  return {
    ...s,
    outcome: replaceAt(s.outcome, bag, outcome),
    outcomeAt: replaceAt(s.outcomeAt, bag, t),
  };
}

function markDone(s: RoundState, bag: number): RoundState {
  const done = replaceAt(s.done, bag, true);
  return { ...s, done, over: done.every(Boolean) ? 'done' : s.over };
}

/** A drop on a lane. A drop anywhere else never reaches the round. */
export function drop(
  s: RoundState, bag: number, lane: Size, laneFull: boolean, t: number,
): { state: RoundState; result: 'accepted' | 'full' | 'wrong' | 'ignored' } {
  if (closed(s, bag)) return { state: s, result: 'ignored' };
  const { size } = s.schedule[bag];
  const correct = lane === size;
  const logged: RoundState = { ...s, drops: [...s.drops, { bag, size, lane, correct, full: laneFull, t }] };
  if (correct) {
    return { state: resolve(logged, bag, 'hit', t), result: laneFull ? 'full' : 'accepted' };
  }
  const lives = s.lives - 1;
  return {
    state: { ...resolve(logged, bag, 'wrong', t), lives, over: lives <= 0 ? 'lives' : null },
    result: 'wrong',
  };
}

/** A bag ran off the top belt: it comes round once, then is lost. */
export function reachEnd(
  s: RoundState, bag: number, t: number,
): { state: RoundState; result: 'lap' | 'lost' | 'ignored' } {
  if (closed(s, bag)) return { state: s, result: 'ignored' };
  const next = { ...resolve(s, bag, 'miss', t), laps: replaceAt(s.laps, bag, s.laps[bag] + 1) };
  return s.laps[bag] === 0
    ? { state: next, result: 'lap' }
    : { state: markDone(next, bag), result: 'lost' };
}

export function binned(s: RoundState, bag: number): RoundState {
  return closed(s, bag) ? s : markDone(s, bag);
}

/** The share of bags finished with, 0 to 1. */
export function progress(s: RoundState): number {
  return s.done.filter(Boolean).length / s.done.length;
}

export function roundMetrics(s: RoundState) {
  const outcomes = s.outcome.map((o) => o ?? 'miss');
  const n = outcomes.length;
  const [n3] = thirdSizes(n);
  const hitsIn = (xs: BagOutcome[]) => xs.filter((o) => o === 'hit').length;
  const hits = hitsIn(outcomes);
  return {
    bags: s.schedule.map((b, i) => ({ index: b.index, size: b.size, outcome: outcomes[i], t: s.outcomeAt[i] })),
    drops: s.drops,
    bagCount: n,
    hits,
    firstTimeAccuracy: n > 0 ? hits / n : 0,
    livesLeft: s.lives,
    endedOnLives: s.over === 'lives',
    thirds: {
      first: { hits: hitsIn(outcomes.slice(0, n3)), bags: n3 },
      last: { hits: hitsIn(outcomes.slice(n - n3)), bags: n3 },
    },
  };
}

export type BaggageSortMetrics = ReturnType<typeof roundMetrics>;
