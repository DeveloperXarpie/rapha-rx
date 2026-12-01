/**
 * Which puzzle comes next, and which way it faces.
 *
 * Pure: the history goes in and a new one comes out. `lib/puzzleHistory.ts` keeps it.
 */

import type { PuzzleStyle } from './analyse';
import type { Puzzle } from './bank';
import type { ExitSide } from './model';

export interface PuzzleHistory {
  /** The ladder version the ids belong to: a rebuilt bank reuses them for other puzzles. */
  version: string;
  /** Counts rounds, so `played` can be read as an order. */
  seq: number;
  /** Puzzle id to the round it was last played in. */
  played: Record<string, number>;
  lastStyle: PuzzleStyle | null;
  lastSide: ExitSide | null;
  /** Exit sides still to be dealt from the current shuffled set of four. */
  bag: ExitSide[];
}

export const SIDES: ExitSide[] = ['right', 'bottom', 'left', 'top'];

export function emptyHistory(version: string): PuzzleHistory {
  return { version, seq: 0, played: {}, lastStyle: null, lastSide: null, bag: [] };
}

/**
 * An unplayed puzzle, of a different style from the last round where one is left.
 * Once the shelf is used up, the puzzle seen longest ago.
 */
export function pickPuzzle(shelf: Puzzle[], h: PuzzleHistory, rnd: () => number = Math.random): Puzzle {
  const fresh = shelf.filter((p) => h.played[p.id] === undefined);
  if (fresh.length === 0) {
    return shelf.reduce((oldest, p) => (h.played[p.id] < h.played[oldest.id] ? p : oldest));
  }
  const other = fresh.filter((p) => p.style !== h.lastStyle);
  const pool = other.length > 0 ? other : fresh;
  return pool[Math.floor(rnd() * pool.length)];
}

/** Sides dealt from a shuffled set of four, with no side twice running across two sets. */
export function dealSide(h: PuzzleHistory, rnd: () => number = Math.random): { side: ExitSide; bag: ExitSide[] } {
  let bag = [...h.bag];
  if (bag.length === 0) {
    bag = [...SIDES];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    if (bag[0] === h.lastSide) bag.push(bag.shift()!);
  }
  return { side: bag[0], bag: bag.slice(1) };
}

export function markPlayed(
  h: PuzzleHistory, puzzle: Pick<Puzzle, 'id' | 'style'>, side: ExitSide, bag: ExitSide[],
): PuzzleHistory {
  const seq = h.seq + 1;
  return {
    ...h, seq, bag, played: { ...h.played, [puzzle.id]: seq }, lastStyle: puzzle.style, lastSide: side,
  };
}
