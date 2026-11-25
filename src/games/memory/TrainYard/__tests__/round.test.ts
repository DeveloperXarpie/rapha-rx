import { describe, expect, it } from 'vitest';
import {
  STATION_COLOURS,
  createRound,
  isDone,
  roundMetrics,
  settle,
  startRound,
  tap,
  type RoundSetup,
  type RoundState,
  type StationColour,
} from '../round';

/** Small seeded PRNG so every run is deterministic. */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FOUR: RoundSetup = {
  stationColours: ['cyan', 'pink', 'purple', 'yellow'],
  trainOrder: ['purple', 'cyan', 'yellow', 'pink'],
};

/** Position of the station the current train belongs to. */
function rightPosition(state: RoundState): number {
  return state.setup.stationColours.indexOf(state.setup.trainOrder[state.current]);
}

/** A position that is not the current train's station. */
function wrongPosition(state: RoundState): number {
  return (rightPosition(state) + 1) % state.setup.stationColours.length;
}

describe('createRound', () => {
  it('uses N distinct colours, one train each, for N = 3..8', () => {
    for (let n = 3; n <= 8; n++) {
      for (let seed = 0; seed < 20; seed++) {
        const { stationColours, trainOrder } = createRound(n, mulberry32(seed * 31 + n));
        expect(stationColours).toHaveLength(n);
        expect(new Set(stationColours).size).toBe(n);
        expect(trainOrder).toHaveLength(n);
        expect([...trainOrder].sort()).toEqual([...stationColours].sort());
      }
    }
  });

  it('never repeats the previous assignment', () => {
    const rng = mulberry32(42);
    let previous = createRound(3, rng).stationColours;
    for (let i = 0; i < 200; i++) {
      const next = createRound(3, rng, previous).stationColours;
      expect(next).not.toEqual(previous);
      previous = next;
    }
  });

  it('picks colours from STATION_COLOURS only, and not always the first N', () => {
    const seen = new Set<StationColour>();
    for (let seed = 0; seed < 50; seed++) {
      for (const c of createRound(3, mulberry32(seed)).stationColours) {
        expect(STATION_COLOURS).toContain(c);
        seen.add(c);
      }
    }
    expect(seen.size).toBeGreaterThan(3);
  });

  it('throws for a station count outside 3..8', () => {
    expect(() => createRound(2, mulberry32(1))).toThrow();
    expect(() => createRound(9, mulberry32(1))).toThrow();
  });

  it('draws only from a given pool, and refuses more stations than the pool has', () => {
    const pool: StationColour[] = ['red', 'orange', 'yellow', 'green'];
    for (let seed = 0; seed < 20; seed++) {
      const { stationColours } = createRound(4, mulberry32(seed), undefined, pool);
      expect([...stationColours].sort()).toEqual([...pool].sort());
    }
    expect(() => createRound(5, mulberry32(1), undefined, pool)).toThrow();
  });
});

describe('tap', () => {
  it('counts a correct first tap', () => {
    const state = startRound(FOUR);
    const { state: next, result } = tap(state, rightPosition(state));
    expect(result).toBe('correct');
    expect(next.log).toEqual([{ colour: 'purple', station: 2, attempts: 1 }]);
    expect(next.current).toBe(1);
    expect(next.attempts).toBe(0);
    expect(next.wrongTaps).toBe(0);
    expect(next.busy).toBe(true);
  });

  it('counts every wrong tap, including a repeat of the same station', () => {
    let state = startRound(FOUR);
    const wrong = wrongPosition(state);
    const right = rightPosition(state);

    let out = tap(state, wrong);
    expect(out.result).toBe('wrong');
    expect(out.state.busy).toBe(true);
    state = settle(out.state);
    expect(state.busy).toBe(false);

    out = tap(state, wrong);
    expect(out.result).toBe('wrong');
    state = settle(out.state);

    out = tap(state, right);
    expect(out.result).toBe('correct');
    expect(out.state.wrongTaps).toBe(2);
    expect(out.state.log[0].attempts).toBe(3);
  });

  it('counts a tap on a finished station as wrong', () => {
    let state = startRound(FOUR);
    const firstStation = rightPosition(state);
    state = settle(tap(state, firstStation).state);

    const out = tap(state, firstStation);
    expect(out.result).toBe('wrong');
    expect(out.state.wrongTaps).toBe(1);
    expect(out.state.attempts).toBe(1);
    expect(out.state.log).toHaveLength(1);
  });

  it('ignores taps while busy', () => {
    const state = startRound(FOUR);
    const first = tap(state, wrongPosition(state));
    const second = tap(first.state, rightPosition(first.state));
    expect(second.result).toBe('ignored');
    expect(second.state).toEqual(first.state);
  });

  it('ignores taps after the round is done', () => {
    let state = startRound(FOUR);
    while (!isDone(state)) {
      state = settle(tap(state, rightPosition(state)).state);
    }
    const out = tap(state, 0);
    expect(out.result).toBe('ignored');
    expect(out.state).toEqual(state);
  });
});

describe('isDone', () => {
  it('is false at the start and true once every train is parked', () => {
    let state = startRound(FOUR);
    expect(isDone(state)).toBe(false);
    for (let i = 0; i < 4; i++) {
      state = settle(tap(state, rightPosition(state)).state);
    }
    expect(isDone(state)).toBe(true);
  });
});

describe('roundMetrics', () => {
  it('reports first-try trains, totals and the per-train log', () => {
    const wantedAttempts = [1, 3, 1, 2];
    let state = startRound(FOUR);
    for (const attempts of wantedAttempts) {
      for (let i = 1; i < attempts; i++) {
        state = settle(tap(state, wrongPosition(state)).state);
      }
      state = settle(tap(state, rightPosition(state)).state);
    }
    const metrics = roundMetrics(state);
    expect(metrics.firstTryCorrect).toBe(2);
    expect(metrics.wrongTaps).toBe(3);
    expect(metrics.totalTrains).toBe(4);
    expect(metrics.stationCount).toBe(4);
    expect(metrics.trains.map((t) => t.attempts)).toEqual(wantedAttempts);
    expect(metrics.trains.map((t) => t.colour)).toEqual(FOUR.trainOrder);
  });
});
