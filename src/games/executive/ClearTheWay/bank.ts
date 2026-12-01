/**
 * The puzzle bank: 40 checked puzzles for each ladder level, written by
 * `npm run freeme:bank` and re-checked in full by `__tests__/bank.test.ts`.
 *
 * A row is `<size> <exit row> <moves> <depth> <style> <cells>`, the cells read row by row.
 */

import type { PuzzleStyle } from './analyse';
import { BANK } from './bank.generated';
import type { LevelDef } from './model';

export interface Puzzle extends LevelDef {
  style: PuzzleStyle;
}

function decode(row: string, id: string): Puzzle {
  const [size, index, minMoves, depth, style, cells] = row.split(' ');
  const n = Number(size);
  return {
    id,
    cols: n,
    rows: n,
    exit: { side: 'right', index: Number(index) },
    layout: Array.from({ length: n }, (_, r) => cells.slice(r * n, (r + 1) * n)),
    minMoves: Number(minMoves),
    dependencyDepth: Number(depth),
    style: style as PuzzleStyle,
  };
}

export function puzzlesFor(level: number): Puzzle[] {
  const at = Math.max(1, Math.min(BANK.length, level));
  return BANK[at - 1].map((row, i) => decode(row, `fm-${at}-${i + 1}`));
}
