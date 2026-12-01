import type { PuzzleStyle } from '../../games/executive/ClearTheWay/analyse';

/**
 * Free Me's ladder (docs/redesign-v2/2026-12-01_free-me-level-design-rules.md, section 3).
 *
 * Unlike the other ladders it is written out in full and not read from the sheet: a level
 * is a shelf of 40 fixed puzzles, so a value changed here means nothing until
 * `npm run freeme:bank` has rebuilt the bank to match. bank.test.ts holds the two together.
 */
export const ARTS = ['stone', 'toy', 'castle', 'watercolour', 'wreck', 'neon'] as const;
export type FreeMeArt = (typeof ARTS)[number];

export interface FreeMeParams {
  level: number;
  art: FreeMeArt;
  /** Fewest moves, the same for all 40 puzzles. */
  moves: number;
  /** How many of the 40 are on each board size. */
  boards: Partial<Record<4 | 5 | 6, number>>;
  /** How many of the 40 are of each puzzle style. */
  styles: Record<PuzzleStyle, number>;
  /** The hint unlocks at this many times the fewest moves, rounded up. */
  hintRatio: number;
  /** Fewest tight puzzles among the 40. */
  minTight: number;
}

export const PUZZLES_PER_LEVEL = 40;
export const LEVELS_PER_ART = 5;
const HINT_RATIOS = [3, 2.5, 2, 2, 1.75, 1.5];
const FIRST_TIGHT_LEVEL = 16;

type Mix = [clear: number, chain: number, ret: number, halfway: number, back: number];

const ROWS: [moves: number, mix: Mix][] = [
  // Stone Grid
  [2, [40, 0, 0, 0, 0]],
  [3, [16, 24, 0, 0, 0]],
  [3, [12, 28, 0, 0, 0]],
  [4, [4, 28, 8, 0, 0]],
  [4, [4, 28, 8, 0, 0]],
  // Toy Puzzle
  [4, [4, 28, 8, 0, 0]],
  [5, [0, 28, 12, 0, 0]],
  [5, [0, 28, 12, 0, 0]],
  [6, [0, 22, 10, 8, 0]],
  [6, [0, 22, 10, 8, 0]],
  // Enchanted Castle, where 6x6 begins
  [6, [0, 26, 8, 6, 0]],
  [7, [0, 20, 8, 8, 4]],
  [7, [0, 20, 8, 8, 4]],
  [8, [0, 16, 10, 9, 5]],
  [8, [0, 16, 10, 9, 5]],
  // Watercolour Arch
  [8, [0, 16, 10, 9, 5]],
  [9, [0, 12, 11, 11, 6]],
  [9, [0, 12, 11, 11, 6]],
  [10, [0, 8, 12, 12, 8]],
  [10, [0, 8, 12, 12, 8]],
  // Wreck
  [10, [0, 8, 12, 12, 8]],
  [11, [0, 4, 13, 13, 10]],
  [12, [0, 0, 14, 14, 12]],
  [12, [0, 0, 14, 14, 12]],
  [13, [0, 0, 13, 14, 13]],
  // Neon Reef
  [13, [0, 0, 13, 14, 13]],
  [14, [0, 0, 12, 14, 14]],
  [14, [0, 0, 12, 14, 14]],
  [15, [0, 0, 10, 15, 15]],
  [16, [0, 0, 10, 15, 15]],
];

function boardsFor(level: number): FreeMeParams['boards'] {
  if (level === 1) return { 4: 15, 5: 25 };
  if (level <= 3) return { 4: 20, 5: 20 };
  return level <= 10 ? { 5: PUZZLES_PER_LEVEL } : { 6: PUZZLES_PER_LEVEL };
}

export const LADDER: FreeMeParams[] = ROWS.map(([moves, mix], i) => {
  const level = i + 1;
  const group = Math.floor(i / LEVELS_PER_ART);
  const [clear, chain, ret, halfway, back] = mix;
  return {
    level,
    moves,
    art: ARTS[group],
    boards: boardsFor(level),
    styles: { clear, chain, return: ret, halfway, back },
    hintRatio: HINT_RATIOS[group],
    minTight: level >= FIRST_TIGHT_LEVEL ? 10 : 0,
  };
});

/** Moves spent before "Show me" appears. */
export function hintUnlocksAt(minMoves: number, ratio: number): number {
  return Math.ceil(minMoves * ratio);
}
