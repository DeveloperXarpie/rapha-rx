import { describe, it, expect } from 'vitest';
import type { BaggageSortParams } from '../../../../lib/dynamicDifficulty';
import {
  LIVES, binned, createRound, dealSchedule, drop, progress, reachEnd, roundMetrics,
  type BagSpec, type RoundState,
} from '../round';
import type { Size } from '../geometry';

function seeded(seed: number): () => number {
  // mulberry32: neighbouring seeds must not share their first draws.
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PARAMS: BaggageSortParams = {
  sizes: 4, colours: 3, beltSpeed: 50, spawnIntervalMs: 6000, bagCount: 12, laneCapacity: 3, slideSpeed: 200,
};

/** `n` bags whose sizes cycle 0-3, so bag i belongs on lane i % 4. */
const cycle = (n: number): BagSpec[] =>
  Array.from({ length: n }, (_, i) => ({ index: i, size: (i % 4) as Size, colour: 1, spawnAtMs: i * 1000 }));

const right = (s: RoundState, bag: number, full = false, t = 0) =>
  drop(s, bag, s.schedule[bag].size, full, t);
const wrongLane = (s: RoundState, bag: number, t = 0) =>
  drop(s, bag, ((s.schedule[bag].size + 1) % 4) as Size, false, t);
const sortBag = (s: RoundState, bag: number) => binned(right(s, bag).state, bag);

describe('dealSchedule', () => {
  it('deals each third evenly', () => {
    for (let seed = 1; seed < 30; seed++) {
      for (const bagCount of [12, 15, 18]) {
        for (const sizes of [2, 3, 4] as const) {
          const bags = dealSchedule({ ...PARAMS, bagCount, sizes }, seeded(seed));
          const n3 = bagCount / 3;
          for (let third = 0; third < 3; third++) {
            const counts = new Map<number, number>();
            for (const b of bags.slice(third * n3, (third + 1) * n3)) counts.set(b.size, (counts.get(b.size) ?? 0) + 1);
            expect(counts.size).toBe(sizes);
            expect(Math.max(...counts.values()) - Math.min(...counts.values())).toBeLessThanOrEqual(1);
          }
        }
      }
    }
  });

  it('uses the most distinct sizes first', () => {
    const sizesOf = (sizes: 2 | 3 | 4) =>
      [...new Set(dealSchedule({ ...PARAMS, sizes }, seeded(3)).map((b) => b.size))].sort();
    expect(sizesOf(2)).toEqual([0, 3]);
    expect(sizesOf(3)).toEqual([0, 2, 3]);
    expect(sizesOf(4)).toEqual([0, 1, 2, 3]);
  });

  it('gives the odd bags of a third to no fixed size', () => {
    const tinies = new Set<number>();
    for (let seed = 1; seed < 30; seed++) {
      const third = dealSchedule({ ...PARAMS, sizes: 2, bagCount: 15 }, seeded(seed)).slice(0, 5);
      tinies.add(third.filter((b) => b.size === 0).length);
    }
    expect([...tinies].sort()).toEqual([2, 3]);
  });

  it('shuffles within a third', () => {
    const orders = new Set(Array.from({ length: 20 }, (_, seed) =>
      dealSchedule(PARAMS, seeded(seed + 1)).slice(0, 4).map((b) => b.size).join('')));
    expect(orders.size).toBeGreaterThan(3);
  });

  it('spaces spawns by spawnIntervalMs and numbers bags in spawn order', () => {
    const bags = dealSchedule(PARAMS, seeded(5));
    expect(bags.map((b) => b.spawnAtMs)).toEqual(Array.from({ length: 12 }, (_, i) => i * 6000));
    expect(bags.map((b) => b.index)).toEqual(Array.from({ length: 12 }, (_, i) => i));
  });

  it('draws colours from 1 to the level setting', () => {
    const seen = new Set<number>();
    for (let seed = 1; seed < 20; seed++) dealSchedule(PARAMS, seeded(seed)).forEach((b) => seen.add(b.colour));
    expect([...seen].sort()).toEqual([1, 2, 3]);
  });
});

describe('drops and lives', () => {
  it('a wrong drop costs a life and the third ends the round on lives', () => {
    let s = createRound(cycle(12));
    expect(s.lives).toBe(LIVES);
    for (let i = 0; i < 3; i++) {
      expect(s.over).toBeNull();
      const r = wrongLane(s, i);
      expect(r.result).toBe('wrong');
      s = r.state;
      expect(s.lives).toBe(2 - i);
    }
    expect(s.over).toBe('lives');
  });

  it('full-lane drops cost no life and are logged as right', () => {
    let s = createRound(cycle(12));
    for (let i = 0; i < 3; i++) {
      const r = right(s, 0, true, i);
      expect(r.result).toBe('full');
      s = r.state;
    }
    expect(s.lives).toBe(3);
    expect(s.drops).toEqual([0, 1, 2].map((t) => ({ bag: 0, size: 0, lane: 0, correct: true, full: true, t })));
    expect(s.outcome[0]).toBe('hit');
  });

  it('a wrong lane that is full is still wrong', () => {
    const r = drop(createRound(cycle(12)), 0, 1, true, 0);
    expect(r.result).toBe('wrong');
    expect(r.state.lives).toBe(2);
    expect(r.state.drops[0]).toMatchObject({ correct: false });
  });

  it('accepts a right drop with room', () => {
    const r = right(createRound(cycle(12)), 2, false, 4200);
    expect(r.result).toBe('accepted');
    expect(r.state.outcome[2]).toBe('hit');
    expect(r.state.lives).toBe(3);
    expect(r.state.drops).toEqual([{ bag: 2, size: 2, lane: 2, correct: true, full: false, t: 4200 }]);
  });

  it('outcome is the first resolution', () => {
    const wrongFirst = right(wrongLane(createRound(cycle(12)), 0).state, 0).state;
    expect(wrongFirst.outcome[0]).toBe('wrong');
    const missFirst = right(reachEnd(createRound(cycle(12)), 0, 0).state, 0).state;
    expect(missFirst.outcome[0]).toBe('miss');
    const fullThenMiss = reachEnd(right(createRound(cycle(12)), 0, true).state, 0, 0).state;
    expect(fullThenMiss.outcome[0]).toBe('hit');
  });

  it('never changes the state it was given', () => {
    const s = createRound(cycle(12));
    wrongLane(s, 0); right(s, 1); reachEnd(s, 2, 0); binned(s, 3);
    expect(s).toEqual(createRound(cycle(12)));
  });
});

describe('laps and the end of the round', () => {
  it('a missed bag laps once then is lost', () => {
    const first = reachEnd(createRound(cycle(12)), 0, 0);
    expect(first.result).toBe('lap');
    expect(first.state.done[0]).toBe(false);
    const second = reachEnd(first.state, 0, 0);
    expect(second.result).toBe('lost');
    expect(second.state.done[0]).toBe(true);
    expect(reachEnd(second.state, 0, 0).result).toBe('ignored');
    expect(right(second.state, 0).result).toBe('ignored');
  });

  it('the round is done when every bag is binned or lost', () => {
    let s = createRound(cycle(12));
    s = reachEnd(reachEnd(s, 0, 0).state, 0, 0).state;
    for (let i = 1; i < 12; i++) {
      expect(s.over).toBeNull();
      expect(progress(s)).toBeCloseTo(i / 12);
      s = sortBag(s, i);
    }
    expect(s.over).toBe('done');
    expect(progress(s)).toBe(1);
  });

  it('a round whose last bag is lost is done too', () => {
    let s = createRound(cycle(12));
    for (let i = 0; i < 11; i++) s = sortBag(s, i);
    s = reachEnd(reachEnd(s, 11, 0).state, 11, 0).state;
    expect(s.over).toBe('done');
  });

  it('events after the round is over are ignored', () => {
    let s = createRound(cycle(12));
    for (let i = 0; i < 3; i++) s = wrongLane(s, i).state;
    expect(right(s, 5)).toEqual({ state: s, result: 'ignored' });
    expect(reachEnd(s, 5, 0)).toEqual({ state: s, result: 'ignored' });
    expect(binned(s, 5)).toBe(s);
    expect(s.drops).toHaveLength(3);
  });
});

describe('roundMetrics', () => {
  it('counts thirds and first-time accuracy', () => {
    let s = createRound(cycle(12));
    for (const i of [0, 1, 2, 3, 8, 9]) s = sortBag(s, i);
    for (const i of [4, 5, 6, 7, 10, 11]) s = reachEnd(reachEnd(s, i, 0).state, i, 0).state;
    const m = roundMetrics(s);
    expect(m.thirds).toEqual({ first: { hits: 4, bags: 4 }, last: { hits: 2, bags: 4 } });
    expect(m).toMatchObject({
      bagCount: 12, hits: 6, firstTimeAccuracy: 0.5, livesLeft: 3, endedOnLives: false,
    });
  });

  it('gives the middle third any remainder', () => {
    const m = roundMetrics(createRound(cycle(14)));
    expect([m.thirds.first.bags, m.thirds.last.bags]).toEqual([4, 4]);
  });

  it('counts unresolved bags as misses when lives ran out', () => {
    let s = right(createRound(cycle(12)), 0).state;
    for (let i = 1; i < 4; i++) s = wrongLane(s, i).state;
    const m = roundMetrics(s);
    expect(m).toMatchObject({ endedOnLives: true, livesLeft: 0, hits: 1 });
    expect(m.bags.map((b) => b.outcome)).toEqual(['hit', 'wrong', 'wrong', 'wrong', ...Array(8).fill('miss')]);
  });

  it('logs when each bag was first resolved', () => {
    const s = right(wrongLane(createRound(cycle(12)), 0, 900).state, 0, false, 2000).state;
    expect(roundMetrics(s).bags[0]).toEqual({ index: 0, size: 0, outcome: 'wrong', t: 900 });
  });
});
