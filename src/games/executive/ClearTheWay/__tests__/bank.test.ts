import { describe, expect, it } from 'vitest';
import { LADDER, PUZZLES_PER_LEVEL } from '../../../../lib/ladders/freeMe';
import { analyse, STYLES, TIGHT_MOVABLE } from '../analyse';
import { puzzlesFor } from '../bank';
import {
  blockSet, isDifferent, MAX_ARRANGEMENTS, MAX_BLOCKS, MAX_FILL, MAX_SINGLES, MIN_FILL, shape,
} from '../bankRules';
import { applyMove, legalMoves, parseLevel, serialize, type Board } from '../model';
import { solve } from '../solver';

/**
 * Solving all 1,200 takes minutes, so `npm test` solves a sample of each level and
 * `npm run freeme:check` the lot. Run that after every `npm run freeme:bank`.
 */
const FULL = import.meta.env.VITE_FREEME_FULL === '1';
const SAMPLE = 1;
const LIMIT_MS = 600_000;
const sampled = <T>(rows: T[]): T[] => (FULL ? rows : rows.filter((_, i) => i % Math.ceil(rows.length / SAMPLE) === 0));

const ALL = LADDER.map((p) => puzzlesFor(p.level).map((puzzle) => ({ puzzle, board: parseLevel(puzzle) })));
const filled = (b: Board) => b.pieces.reduce((n, p) => n + p.w * p.h, 0);
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return (s[Math.floor((s.length - 1) / 2)] + s[Math.ceil((s.length - 1) / 2)]) / 2;
};

/** Arrangements reachable from the start, which is what the live hint has to search. */
function reachable(start: Board, limit: number): number {
  const seen = new Set([serialize(start)]);
  const queue = [start];
  while (queue.length > 0 && seen.size <= limit) {
    const b = queue.pop()!;
    for (const m of legalMoves(b)) {
      const c = applyMove(b, m.pieceId, m.axis, m.delta);
      const k = serialize(c);
      if (!seen.has(k)) { seen.add(k); queue.push(c); }
    }
  }
  return seen.size;
}

describe('the ladder', () => {
  it('has 30 levels of 40', () => {
    expect(LADDER).toHaveLength(30);
    for (const p of LADDER) {
      expect(STYLES.reduce((n, s) => n + p.styles[s], 0), `level ${p.level}`).toBe(PUZZLES_PER_LEVEL);
      expect(Object.values(p.boards).reduce((a, b) => a + b, 0), `level ${p.level}`).toBe(PUZZLES_PER_LEVEL);
    }
  });

  it('climbs from 2 to 16 by at most one, and holds where an art style begins', () => {
    expect(LADDER[0].moves).toBe(2);
    expect(LADDER[29].moves).toBe(16);
    LADDER.slice(1).forEach((p, i) => {
      const step = p.moves - LADDER[i].moves;
      expect([0, 1], `level ${p.level}`).toContain(step);
      if (p.art !== LADDER[i].art) expect(step, `level ${p.level}`).toBe(0);
    });
  });

  it('gives each art style five levels', () => {
    expect(LADDER.map((p) => p.art).filter((a, i, all) => a !== all[i - 1]))
      .toEqual(['stone', 'toy', 'castle', 'watercolour', 'wreck', 'neon']);
  });
});

describe.each(LADDER)('level $level', (params) => {
  const rows = ALL[params.level - 1];

  it('has the board sizes and styles the ladder asks for', () => {
    expect(rows).toHaveLength(PUZZLES_PER_LEVEL);
    for (const size of [4, 5, 6] as const) {
      expect(rows.filter((r) => r.puzzle.cols === size)).toHaveLength(params.boards[size] ?? 0);
    }
    for (const s of STYLES) expect(rows.filter((r) => r.puzzle.style === s), s).toHaveLength(params.styles[s]);
  });

  it('follows every puzzle rule', () => {
    for (const { puzzle, board } of rows) {
      const n = board.cols;
      expect(board.pieces.length - 1, puzzle.id).toBeLessThanOrEqual(MAX_BLOCKS);
      expect(filled(board) / (n * n), puzzle.id).toBeGreaterThanOrEqual(MIN_FILL);
      expect(filled(board) / (n * n), puzzle.id).toBeLessThanOrEqual(MAX_FILL);
      expect(board.pieces.filter((p) => p.w * p.h === 1).length, puzzle.id).toBeLessThanOrEqual(MAX_SINGLES[n]);
      expect(board.pieces.filter((p) => !p.isKey && p.w > 1 && p.row === board.exit.index), puzzle.id).toEqual([]);
    }
  });

  it('is solved in exactly its moves, in its style, by the game\'s own solver and by analyse', () => {
    let tight = 0;
    for (const { puzzle, board } of sampled(rows)) {
      expect(solve(board)?.minMoves, puzzle.id).toBe(params.moves);
      const a = analyse(board)!;
      expect(a.minMoves, puzzle.id).toBe(params.moves);
      expect(a.style, puzzle.id).toBe(puzzle.style);
      expect(a.depth, puzzle.id).toBe(puzzle.dependencyDepth);
      if (params.level > 1) expect(a.mustMove, puzzle.id).toBeGreaterThanOrEqual(2);
      if (a.movable <= TIGHT_MOVABLE) tight++;
    }
    if (FULL) expect(tight).toBeGreaterThanOrEqual(params.minTight);
  }, LIMIT_MS);

  it('keeps the live hint\'s search small', () => {
    for (const { puzzle, board } of sampled(rows)) {
      expect(reachable(board, MAX_ARRANGEMENTS), puzzle.id).toBeLessThanOrEqual(MAX_ARRANGEMENTS);
    }
  }, LIMIT_MS);
});

describe('the whole bank', () => {
  it('never gets emptier within a board size and move count', () => {
    LADDER.slice(1).forEach((p, i) => {
      if (p.moves !== LADDER[i].moves) return;
      for (const size of [4, 5, 6] as const) {
        const [was, now] = [ALL[i], ALL[i + 1]].map((l) => l.filter((r) => r.board.cols === size));
        if (was.length === 0 || now.length === 0) continue;
        for (const of of [(b: Board) => b.pieces.length, filled]) {
          expect(median(now.map((r) => of(r.board))), `level ${p.level}, ${size}x${size}`)
            .toBeGreaterThanOrEqual(median(was.map((r) => of(r.board))));
        }
      }
    });
  });

  it('has no two puzzles that look alike or share a solution, and no block set at two lengths', () => {
    const shelves = new Map<string, { id: string; shape: string; size: number; board: Board }[]>();
    const sets = new Map<string, string>();
    for (const { puzzle, board } of ALL.flat()) {
      const shelf = `${puzzle.cols}/${puzzle.minMoves}`;
      const set = blockSet(board);
      expect(sets.get(set) ?? shelf, puzzle.id).toBe(shelf);
      sets.set(set, shelf);
      shelves.set(shelf, [...(shelves.get(shelf) ?? []), { id: puzzle.id, shape: shape(board), size: puzzle.cols, board }]);
    }
    for (const list of shelves.values()) {
      const solutions = new Map<string, string>();
      list.forEach((a, i) => {
        for (const b of list.slice(i + 1)) {
          if (!isDifferent(a.shape, b.shape, a.size)) expect.fail(`${a.id} looks like ${b.id}`);
        }
        for (const s of !FULL ? [] : analyse(a.board)!.signatures) {
          if (solutions.has(s)) expect.fail(`${a.id} has the same solution as ${solutions.get(s)}`);
          solutions.set(s, a.id);
        }
      });
    }
  }, LIMIT_MS);
});
