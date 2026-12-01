/** The puzzle rules shared by the generator and the test that re-checks its output. */

import type { Board } from './model';

export const MAX_BLOCKS = 12;
export const MIN_FILL = 0.4;
export const MAX_FILL = 0.8;
export const MAX_ARRANGEMENTS = 5_000;
/** Single-cell blocks allowed, by board size: a 1x1 on 6x6 is too small to drag. */
export const MAX_SINGLES: Record<number, number> = { 4: 3, 5: 1, 6: 0 };

/** What the player sees: which cells hold the key, an across, an up-down or a single block. */
export function shape(board: Board): string {
  const cells = new Array<string>(board.cols * board.rows).fill('.');
  for (const p of board.pieces) {
    const mark = p.isKey ? 'K' : p.w > 1 ? 'h' : p.h > 1 ? 'v' : 's';
    for (let dy = 0; dy < p.h; dy++) {
      for (let dx = 0; dx < p.w; dx++) cells[(p.row + dy) * board.cols + p.col + dx] = mark;
    }
  }
  return cells.join('');
}

const mirrored = (s: string, n: number) =>
  Array.from({ length: n }, (_, r) => s.slice((n - 1 - r) * n, (n - r) * n)).join('');

/** At least a third of the cells differ, against the board and against its mirror image. */
export function isDifferent(a: string, b: string, n: number): boolean {
  const least = Math.ceil((n * n) / 3);
  const differing = (x: string, y: string) => [...x].filter((c, i) => c !== y[i]).length;
  return differing(a, b) >= least && differing(a, mirrored(b, n)) >= least;
}

/** The blocks and their lanes, ignoring where in the lane each sits and up-down mirroring. */
export function blockSet(board: Board): string {
  const n = board.rows;
  const describe = (flip: boolean) => {
    const row = (r: number) => (flip ? n - 1 - r : r);
    const lanes = new Map<string, number[]>();
    let singles = 0;
    const ordered = [...board.pieces].sort((a, b) => a.col - b.col || (flip ? b.row - a.row : a.row - b.row));
    for (const p of ordered) {
      if (p.w === 1 && p.h === 1) { singles++; continue; }
      const lane = p.w > 1 ? `${p.isKey ? 'K' : 'h'}${row(p.row)}` : `v${p.col}`;
      lanes.set(lane, [...(lanes.get(lane) ?? []), Math.max(p.w, p.h)]);
    }
    return `${[...lanes].map(([k, v]) => `${k}:${v.join(',')}`).sort().join(' ')} s${singles}`;
  };
  const [a, b] = [describe(false), describe(true)];
  return `${n} ${a < b ? a : b}`;
}
