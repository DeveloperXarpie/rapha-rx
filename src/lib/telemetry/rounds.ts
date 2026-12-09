import { v4 as uuidv4 } from 'uuid';
import { appDb, type AppEnv, type RoundBucket, type RoundRecord } from '../db';
import type { GameCategory } from '../../styles/tokens';
import { countsForSession } from '../scoring/roundLog';
import { SCORING_VERSION } from '../scoring/version';
import { GAME_CATALOG } from '../gameCatalog';
import { enqueue } from './outbox';
import {
  buildCommonProps, type RoundEndedProps, type RoundStartedProps, type TelemetryContext,
} from './events';

/**
 * A round's life on the device (spec section 6): opened when its board mounts, kept
 * alive by a heartbeat, and closed exactly once as finished, left or interrupted.
 * Opening and closing each queue an event; the close writes the row and the event in
 * one transaction, so a round is never logged without being queued, or the reverse.
 */

export { SCORING_VERSION };

/** Bump a game's number when its metrics change shape or meaning. */
export const METRICS_VERSION: Record<string, number> = Object.fromEntries(
  Object.keys(GAME_CATALOG).map((id) => [id, 1]),
);

export function roundBucket(args: { debug: boolean; gameCategory: GameCategory; completed: string[] }): RoundBucket {
  if (args.debug) return 'test';
  return countsForSession({ gameCategory: args.gameCategory, completed: args.completed, debug: false }) ? 'core' : 'extra';
}

const snake = (k: string) => k.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();

/** Top-level number, true/false and short text metrics, each as an `m_` field. */
export function flattenMetrics(metrics: Record<string, unknown>): Record<`m_${string}`, number | boolean | string> {
  const out: Record<`m_${string}`, number | boolean | string> = {};
  for (const [k, v] of Object.entries(metrics)) {
    if (typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && v.length <= 64)) {
      out[`m_${snake(k)}`] = v;
    }
  }
  return out;
}

export interface RoundStart {
  roundId: string;
  userId: string;
  testProfile: boolean;
  /** The ledger day when the round started; the round belongs to it. */
  date: string;
  category: GameCategory;
  gameId: string;
  bucket: RoundBucket;
  ladderLevel?: number;
  ladderVersion?: string;
  difficultyScore?: number;
  scoreLevel?: number;
  visitId: string;
  roundInVisit: number;
  dayCompleteAtStart: boolean;
  categorySecondsBefore: number;
  startedAt: number;
  env: AppEnv;
  installId: string;
  appVersion: string;
  prescriberId: string | null;
  language: string | null;
}

export interface RoundEnd {
  endState: 'finished' | 'left' | 'interrupted';
  endedAt: number;
  completed?: boolean;
  outcome?: string;
  secondTrip?: boolean;
  metrics?: Record<string, unknown>;
  categorySecondsAfter: number;
  completedCategory: boolean;
  boardSeconds: number;
  idleSeconds: number;
  touches: number;
  /** A helper took over (T3); also on the row since the tap (markRoundHelped). */
  helped?: boolean;
  helpedAtS?: number;
}

/**
 * A round's events belong to its own day and its own resident, whoever is signed in
 * when it is ended (a recovered round on a shared tablet).
 */
const roundCtx = (
  r: Pick<RoundRecord, 'date' | 'testProfile' | 'prescriberId' | 'language' | 'userId'>,
  ctx: TelemetryContext,
): TelemetryContext => ({
  ...ctx,
  userId: r.userId,
  ledgerDate: r.date,
  testProfile: r.testProfile ?? ctx.testProfile,
  prescriberId: r.prescriberId !== undefined ? r.prescriberId : ctx.prescriberId,
  language: r.language !== undefined ? r.language : ctx.language,
});

function startedProps(r: RoundRecord): RoundStartedProps {
  return {
    round_id: r.roundId!,
    game_id: r.gameId,
    category: r.category,
    bucket: r.bucket!,
    ladder_level: r.ladderLevel,
    ladder_version: r.ladderVersion,
    difficulty_score: r.difficultyScore,
    score_level: r.scoreLevel,
    visit_id: r.visitId!,
    round_in_visit: r.roundInVisit ?? 0,
    day_complete_at_start: r.dayCompleteAtStart ?? false,
  };
}

export async function openRound(s: RoundStart, ctx: TelemetryContext): Promise<void> {
  const row: RoundRecord = {
    ...s,
    metrics: {},
    endState: 'open',
    lastAliveAt: s.startedAt,
    boardSeconds: 0,
    idleSeconds: 0,
    touches: 0,
  };
  await appDb.transaction('rw', appDb.roundLog, appDb.outbox, async () => {
    await appDb.roundLog.add(row);
    await enqueue({
      eventId: uuidv4(),
      name: 'round_started',
      time: s.startedAt,
      userId: s.userId,
      deviceId: s.installId,
      env: s.env,
      props: { ...buildCommonProps(roundCtx(row, ctx), 'resident'), ...startedProps(row) },
    }, { hold: s.bucket === 'test' });
  });
}

export async function heartbeat(
  roundId: string,
  p: { now: number; boardSeconds: number; idleSeconds: number; touches: number },
): Promise<void> {
  await appDb.roundLog.where('roundId').equals(roundId).filter((r) => r.endState === 'open').modify({
    lastAliveAt: p.now, boardSeconds: p.boardSeconds, idleSeconds: p.idleSeconds, touches: p.touches,
  });
}

/** Closes an open round and queues `round_ended`. Returns false when it was not open. */
export async function closeRound(roundId: string, end: RoundEnd, ctx: TelemetryContext): Promise<boolean> {
  return appDb.transaction('rw', appDb.roundLog, appDb.outbox, async () => {
    const row = await appDb.roundLog.where('roundId').equals(roundId).first();
    if (!row || row.endState !== 'open') return false;
    const metrics = end.metrics ?? {};
    const closed: RoundRecord = {
      ...row,
      endState: end.endState,
      endedAt: end.endedAt,
      completed: end.completed,
      outcome: end.outcome,
      secondTrip: end.secondTrip,
      metrics,
      categorySecondsAfter: end.categorySecondsAfter,
      completedCategory: end.completedCategory,
      boardSeconds: end.boardSeconds,
      idleSeconds: end.idleSeconds,
      touches: end.touches,
      helped: end.helped ?? row.helped ?? false,
      helpedAtS: end.helpedAtS ?? row.helpedAtS,
    };
    await appDb.roundLog.put(closed);
    const props: RoundEndedProps = {
      ...startedProps(closed),
      end_state: end.endState,
      completed: end.completed,
      outcome: end.outcome,
      second_trip: end.secondTrip,
      started_at: closed.startedAt ?? end.endedAt,
      ended_at: end.endedAt,
      board_seconds: end.boardSeconds,
      idle_seconds: end.idleSeconds,
      touches: end.touches,
      category_seconds_before: closed.categorySecondsBefore ?? 0,
      category_seconds_after: end.categorySecondsAfter,
      completed_category: end.completedCategory,
      metrics_version: METRICS_VERSION[closed.gameId] ?? 1,
      scoring_version: SCORING_VERSION,
      metrics_json: JSON.stringify(metrics),
      helped: closed.helped === true,
      ...(closed.helpedAtS !== undefined ? { helped_at_s: closed.helpedAtS } : {}),
      ...flattenMetrics(metrics),
    };
    await enqueue({
      eventId: roundId,
      name: 'round_ended',
      time: end.endedAt,
      userId: closed.userId,
      deviceId: closed.installId ?? '',
      env: closed.env ?? ctx.env,
      props: { ...buildCommonProps(roundCtx(closed, ctx), 'resident'), ...props },
    }, { hold: closed.bucket === 'test' });
    return true;
  });
}

/**
 * A helper took over this round (T3): marks the open row and queues `help_started` in one
 * transaction, so a round recovered after a page death stays helped and the event never
 * goes without the mark. The event carries the round's own day and resident and is held
 * for a level-jumper round, like the round's own events. Returns false when the round is
 * not open or already helped.
 */
export async function markRoundHelped(roundId: string, atS: number, ctx: TelemetryContext): Promise<boolean> {
  return appDb.transaction('rw', appDb.roundLog, appDb.outbox, async () => {
    const row = await appDb.roundLog.where('roundId').equals(roundId).first();
    if (!row || row.endState !== 'open' || row.helped) return false;
    await appDb.roundLog.update(row.id!, { helped: true, helpedAtS: atS });
    await enqueue({
      eventId: `${roundId}:help`,
      name: 'help_started',
      time: Date.now(),
      userId: row.userId,
      deviceId: row.installId ?? '',
      env: row.env ?? ctx.env,
      props: {
        ...buildCommonProps(roundCtx(row, ctx), 'resident'),
        round_id: roundId,
        game_id: row.gameId,
        ladder_level: row.ladderLevel,
        score_level: row.scoreLevel,
        round_seconds: atS,
      },
    }, { hold: row.bucket === 'test' });
    return true;
  });
}

/**
 * Rounds the page died in, ended at their last sign of life. Run once at app start.
 * `isLive` says a round is still on a board in another tab or window (start.ts asks
 * Web Locks); those are left alone.
 */
export async function recoverOpenRounds(
  ctx: TelemetryContext,
  isLive: (roundId: string) => Promise<boolean> = async () => false,
): Promise<number> {
  const open = await appDb.roundLog.where('endState').equals('open').toArray();
  let n = 0;
  for (const r of open) {
    if (await isLive(r.roundId!)) continue;
    const closed = await closeRound(r.roundId!, {
      endState: 'interrupted',
      endedAt: r.lastAliveAt ?? r.startedAt ?? 0,
      categorySecondsAfter: r.categorySecondsBefore ?? 0,
      completedCategory: false,
      boardSeconds: r.boardSeconds ?? 0,
      idleSeconds: r.idleSeconds ?? 0,
      touches: r.touches ?? 0,
    }, ctx);
    if (closed) n++;
  }
  return n;
}
