import { appDb } from './db';
import { LADDER_VERSION } from './ladders';
import { emptyHistory, type PuzzleHistory } from '../games/executive/ClearTheWay/pick';

/*
 * Dexie glue for Free Me's saved history. The rules are in pick.ts. The row is read once
 * as the game opens and kept here, because a round's content is chosen during render.
 */
let cached: { userId: string; history: PuzzleHistory } | null = null;

/** A history written for another bank is dropped: its ids now name other puzzles. */
export function usableHistory(row: PuzzleHistory | undefined, version: string): PuzzleHistory {
  return row?.version === version ? row : emptyHistory(version);
}

export async function loadPuzzleHistory(userId: string): Promise<void> {
  if (cached?.userId === userId) return;
  let row: PuzzleHistory | undefined;
  try {
    row = await appDb.puzzleHistory.get(userId);
  } catch { /* an unreadable history costs a repeat, never the round */ }
  cached = { userId, history: usableHistory(row, LADDER_VERSION) };
}

export function puzzleHistory(): PuzzleHistory {
  return cached?.history ?? emptyHistory(LADDER_VERSION);
}

export function savePuzzleHistory(userId: string, history: PuzzleHistory): void {
  cached = { userId, history };
  appDb.puzzleHistory.put({ userId, ...history }).catch(() => { /* as above */ });
}
