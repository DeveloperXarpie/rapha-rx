import { describe, expect, it } from 'vitest';
import { fork, mulberry32 } from '../rng';
import { sampleResident, type Resident } from '../profiles';
import { playerFor } from '../player';
import { BASELINE } from '../variant';
import { distanceCache, freeMeAdapter, playMove } from '../adapters/freeMe';
import { puzzlesFor } from '../../../games/executive/ClearTheWay/bank';
import { isSolved, parseLevel } from '../../../games/executive/ClearTheWay/model';
import { solve } from '../../../games/executive/ClearTheWay/solver';
import { afterHint, afterMove, afterReset, hintAvailable, START } from '../rules/freeMe';
import { hintUnlocksAt } from '../../ladders/freeMe';
import { clearTheWayOutcome } from '../../roundOutcome';
import type { PuzzleHistory } from '../../../games/executive/ClearTheWay/pick';

const ctx = { day: 0, minutesIntoDay: 0, recentFails: 0, roundsPlayed: 5 };
const play = (r: Resident, level: number, seed: number, freeMeHistory?: PuzzleHistory) =>
  freeMeAdapter.playRound(level, BASELINE, playerFor(r, ctx, fork(seed, 'p')), fork(seed, 'g'), {
    idlePauseMs: BASELINE.idlePauseMs, freeMeHistory,
  });
const bot = (id: 'perfectBot' | 'weakBot') => sampleResident(id, mulberry32(1), id);

describe('Free Me screen rules (copied)', () => {
  it('a restart folds the moves into "spent" and counts a reset', () => {
    const s = afterReset(afterMove(afterMove(START)));
    expect(s).toEqual({ moves: 0, spent: 2, resets: 1, hintsUsed: 0 });
  });

  it('the hint unlocks on moves plus spent, as the screen does', () => {
    const s = { ...START, moves: 2, spent: 4 };
    expect(hintAvailable(s, 4, 1.5)).toBe(6 >= hintUnlocksAt(4, 1.5));
    expect(hintAvailable({ ...START, moves: 5 }, 4, 1.5)).toBe(false);
    expect(hintAvailable({ ...START, moves: 6 }, 4, 1.5)).toBe(true);
    expect(afterHint(START).hintsUsed).toBe(1);
  });
});

describe('Free Me adapter', () => {
  it('the perfect bot clears every sampled level with no hint or restart', () => {
    for (const level of [1, 8, 16, 24, 30]) {
      const round = play(bot('perfectBot'), level, level);
      expect(round.outcome).toBe('clear');
      expect(round.metrics.movesUsed).toBe(round.metrics.minMoves);
    }
  });

  it('the weak bot does not clear level 30 cleanly in most seeds', () => {
    const fails = Array.from({ length: 6 }, (_, s) => play(bot('weakBot'), 30, s)).filter((r) => r.outcome === 'fail');
    expect(fails.length).toBeGreaterThanOrEqual(5);
  });

  it("judges with the game's own rule and never runs forever", () => {
    const r = sampleResident('mci', mulberry32(3), 'm');
    for (let s = 0; s < 8; s++) {
      const round = play(r, 5 + 3 * s, s);
      expect(round.outcome).toBe(clearTheWayOutcome(round.metrics as never));
      expect(round.boardSeconds).toBeGreaterThan(0);
    }
  });

  it('takes the puzzle history in and hands the next one back', () => {
    const r = sampleResident('typical', mulberry32(3), 't');
    const first = play(r, 3, 1);
    const h = first.nextHistory as PuzzleHistory;
    expect(h.seq).toBe(1);
    const second = play(r, 3, 1, h);
    expect(second.metrics.levelKey).not.toBe(first.metrics.levelKey);
  });

  it('is deterministic per seed', () => {
    const r = sampleResident('typical', mulberry32(3), 't');
    expect(play(r, 12, 4)).toEqual(play(r, 12, 4));
  });
});

describe('Free Me adapter: review fixes', () => {
  it('a struggling resident leaves the board instead of running to the cap (C1)', () => {
    const rounds = Array.from({ length: 40 }, (_, i) => {
      const r = sampleResident('mci', mulberry32(100 + i), `m${i}`);
      return play(r, 30, i);
    });
    expect(rounds.filter((x) => x.timedOut)).toHaveLength(0);
    expect(rounds.some((x) => x.gaveUp)).toBe(true);
    for (const x of rounds.filter((y) => y.gaveUp)) expect(x.outcome).toBe('fail');
  });

  it('a move that opens the lane swims the fish out, whoever made it (I3)', () => {
    const start = parseLevel(puzzlesFor(1)[0]);
    const first = solve(start)!.path[0];
    const after = playMove(start, START, first);
    expect(isSolved(after.board)).toBe(true);
    expect(after.run.moves).toBe(puzzlesFor(1)[0].minMoves);
  });

  it('pauses are drawn per second, not per move (I4)', () => {
    let idle = 0, board = 0;
    for (let i = 0; i < 40; i++) {
      const x = play(sampleResident('mci', mulberry32(200 + i), `i${i}`), 14, i);
      idle += x.idleSeconds; board += x.boardSeconds;
    }
    expect(idle / board).toBeGreaterThan(0.025);
  });

  it('keeps the distance-map cache bounded (I5)', () => {
    const before = distanceCache.limit;
    distanceCache.limit = 2;
    try {
      const r = sampleResident('perfectBot', mulberry32(1), 'b');
      for (let level = 1; level <= 6; level++) play(r, level, level);
      expect(distanceCache.size()).toBeLessThanOrEqual(2);
    } finally {
      distanceCache.limit = before;
    }
  });
});
