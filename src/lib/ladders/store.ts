import { getDifficultyState, upsertDifficultyState, type DifficultyState } from '../db';
import { todayISO } from '../dates';
import type { RoundOutcome } from '../roundOutcome';
import { levelForToday, nextLevel } from './movement';
import { logDecision } from '../dev/decisionLog';
import { explainLadder } from '../dev/explain';

/*
 * Dexie glue for the ladders. The rules are in movement.ts; this only reads and writes
 * one day's difficultyState row, leaving its 0-1 `score` fields alone.
 */

async function dayRow(userId: string, gameId: string, date: string): Promise<DifficultyState> {
  const existing = await getDifficultyState(userId, gameId, date);
  if (existing) return existing;
  const fresh: DifficultyState = {
    userId, gameId, date, score: 0, peakScore: 0, roundsPlayed: 0, level: 1, failStreak: 0,
  };
  await upsertDifficultyState(fresh);
  return fresh;
}

/**
 * The level for `date` (the ledger's day, which a game visit holds past midnight): 1 on
 * the day's first visit.
 */
export async function getTodayLevel(
  userId: string, gameId: string, date: string = todayISO(),
): Promise<number> {
  return levelForToday(await dayRow(userId, gameId, date)).level;
}

/**
 * Applies one round's outcome to the day the round started (`date`) and returns the
 * new level. A round that ends after midnight still moves its own day's level, so the
 * new day starts at level 1 (owner, 2026-12-08).
 */
export async function advanceLadder(
  userId: string, gameId: string, outcome: RoundOutcome, maxLevel: number, date: string,
): Promise<number> {
  const row = await dayRow(userId, gameId, date);
  const before = levelForToday(row);
  const next = nextLevel(before, outcome, maxLevel);
  logDecision('ladder', `${gameId}: ${explainLadder(before, outcome, next, maxLevel)}`);
  await upsertDifficultyState({
    ...row, level: next.level, failStreak: next.failStreak, roundsPlayed: row.roundsPlayed + 1,
  });
  return next.level;
}
