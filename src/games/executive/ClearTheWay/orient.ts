/**
 * Turning a stored puzzle to face any exit.
 *
 * The bank stores every puzzle exiting right. A turned or mirrored board has the same
 * moves and the same solution, turned, so it is the same puzzle: this is for how a round
 * looks, and never counts towards how many puzzles there are.
 */

import type { ExitSide, LevelDef } from './model';

const flipRows = (g: string[]) => [...g].reverse();
const flipCols = (g: string[]) => g.map((line) => [...line].reverse().join(''));
const transpose = (g: string[]) => [...g[0]].map((_, c) => g.map((line) => line[c]).join(''));

export function orient(def: LevelDef, side: ExitSide, mirror: boolean): LevelDef {
  if (def.exit.side !== 'right') throw new Error(`level "${def.id}" is already turned`);

  const layout = mirror ? flipRows(def.layout) : def.layout;
  const index = mirror ? def.rows - 1 - def.exit.index : def.exit.index;
  const exit = { side, index };

  switch (side) {
    case 'right':  return { ...def, exit, layout };
    case 'left':   return { ...def, exit, layout: flipCols(layout) };
    // Swapping rows and columns sends right to bottom, and the exit row to that column.
    case 'bottom': return { ...def, exit, cols: def.rows, rows: def.cols, layout: transpose(layout) };
    case 'top':    return { ...def, exit, cols: def.rows, rows: def.cols, layout: flipRows(transpose(layout)) };
  }
}
