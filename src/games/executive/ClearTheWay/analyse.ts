/**
 * What a puzzle asks of the player, read off all of its shortest solutions.
 *
 * Used offline by the bank generator and by the tests; the game itself never calls it.
 * Boards here exit on the right, which is how the bank stores them (see `orient.ts`).
 */

import {
  applyMove, isSolved, legalMoves, serialize, travelRange, type Board, type Move,
} from './model';

export const STYLES = ['clear', 'chain', 'return', 'halfway', 'back'] as const;
export type PuzzleStyle = (typeof STYLES)[number];

export interface Analysis {
  minMoves: number;
  /** Fewest moves before the key's first move, over the shortest solutions. */
  depth: number;
  /** `mixed` when two shortest solutions ask for different things. */
  style: PuzzleStyle | 'mixed';
  /** One per different shortest solution, ignoring move order and up-down mirroring. */
  signatures: string[];
  /** Fewest blocks, besides the key, that any shortest solution moves. */
  mustMove: number;
  /** Pieces, the key included, that can move at the start. */
  movable: number;
}

/** A puzzle is tight when at most this many pieces can move at the start. */
export const TIGHT_MOVABLE = 3;

/** Every shortest solution, up to `limit` of them; null if there is none. */
function shortestSolutions(start: Board, limit: number): Move[][] | null {
  const first = serialize(start);
  const boards = new Map([[first, start]]);
  const depth = new Map([[first, 0]]);
  const parents = new Map<string, [string, Move][]>();
  let frontier = [first];
  const goals: string[] = [];

  for (let d = 0; frontier.length > 0 && goals.length === 0; d++) {
    const next: string[] = [];
    for (const key of frontier) {
      const board = boards.get(key)!;
      for (const move of legalMoves(board)) {
        const child = applyMove(board, move.pieceId, move.axis, move.delta);
        const childKey = serialize(child);
        const seen = depth.get(childKey);
        if (seen === undefined) {
          depth.set(childKey, d + 1);
          boards.set(childKey, child);
          parents.set(childKey, [[key, move]]);
          next.push(childKey);
          if (isSolved(child)) goals.push(childKey);
        } else if (seen === d + 1) {
          parents.get(childKey)!.push([key, move]);
        }
      }
    }
    frontier = next;
  }
  if (goals.length === 0) return null;

  const out: Move[][] = [];
  const walk = (key: string, tail: Move[]) => {
    if (out.length >= limit) return;
    if (key === first) { out.push(tail); return; }
    for (const [parent, move] of parents.get(key)!) walk(parent, [move, ...tail]);
  };
  for (const goal of goals) walk(goal, []);
  return out;
}

function styleOf(board: Board, path: Move[]): PuzzleStyle {
  const key = board.pieces.find((p) => p.isKey)!;
  const keyMoves = path.filter((m) => m.pieceId === key.id);
  if (keyMoves.some((m) => m.delta < 0)) return 'back';
  if (keyMoves.length > 1) return 'halfway';

  const moved = path.map((m) => m.pieceId);
  if (new Set(moved).size < moved.length) return 'return';

  const inLane = new Set(board.pieces
    .filter((p) => !p.isKey && p.row <= key.row && p.row + p.h > key.row && p.col > key.col)
    .map((p) => p.id));
  return moved.some((id) => id !== key.id && !inLane.has(id)) ? 'chain' : 'clear';
}

function signature(board: Board, path: Move[]): string {
  const describe = (mirror: boolean) => path.map((m) => {
    const p = board.pieces.find((q) => q.id === m.pieceId)!;
    const row = mirror ? board.rows - p.h - p.row : p.row;
    const delta = mirror && m.axis === 'y' ? -m.delta : m.delta;
    return `${row},${p.col},${p.w}${p.h}${m.axis}${delta}`;
  }).sort().join('|');
  const [a, b] = [describe(false), describe(true)];
  return a < b ? a : b;
}

export function analyse(board: Board, maxSolutions = 200): Analysis | null {
  if (board.exit.side !== 'right') throw new Error('analyse reads boards that exit right');
  const paths = shortestSolutions(board, maxSolutions);
  if (!paths) return null;

  const keyId = board.pieces.find((p) => p.isKey)!.id;
  const styles = new Set(paths.map((p) => styleOf(board, p)));
  const movable = board.pieces.filter((p) => (['x', 'y'] as const).some((axis) => {
    const { min, max } = travelRange(board, p.id, axis);
    return min !== 0 || max !== 0;
  })).length;

  return {
    minMoves: paths[0].length,
    depth: Math.min(...paths.map((p) => p.findIndex((m) => m.pieceId === keyId))),
    style: styles.size === 1 ? [...styles][0] : 'mixed',
    signatures: [...new Set(paths.map((p) => signature(board, p)))],
    mustMove: Math.min(...paths.map((p) => new Set(p.map((m) => m.pieceId).filter((id) => id !== keyId)).size)),
    movable,
  };
}
