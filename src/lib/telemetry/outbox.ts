import Dexie from 'dexie';
import { appDb, type AppEnv, type OutboxEvent } from '../db';

/**
 * The outbox: every event is written here first and leaves only when the analytics
 * tool confirms it. Nothing unsent is ever deleted; a failed send waits longer each
 * time, up to an hour (spec section 7).
 */

export type NewEvent = Omit<OutboxEvent, 'sendState' | 'attempts' | 'nextAttemptAt' | 'lastError' | 'sentAt'>;

const KEEP_MS = 30 * 86_400_000;
const BACKOFF_BASE_MS = 5000;
const BACKOFF_CAP_MS = 3_600_000;

/** Wait before the next attempt, after `attempts` failed ones. */
export function backoffMs(attempts: number): number {
  return Math.min(BACKOFF_BASE_MS * 2 ** attempts, BACKOFF_CAP_MS);
}

let onQueued: () => void = () => {};

/**
 * Set by the sender (sender.ts): called once for each event queued to be sent, after it is
 * committed. Every event asks for a send here, in the one place they all pass through, so
 * no producer can forget to: `round_ended` and `help_started`, queued inside a round's own
 * transaction, used to wait up to a minute for the sender's poll (QC 4).
 */
export function setOnQueued(fn: () => void): void {
  onQueued = fn;
}

/**
 * Calls `onQueued` once the event is committed: at once on its own, or when the enclosing
 * transaction completes (closeRound, markRoundHelped). Never inside the transaction, where
 * the sender's reads would join it or find the event not yet there.
 */
function notifyQueued(): void {
  const tx = Dexie.currentTransaction;
  if (tx) tx.on('complete', () => onQueued());
  else onQueued();
}

/** Queues an event. A second event with the same id leaves the first untouched. */
export async function enqueue(e: NewEvent, opts: { hold?: boolean } = {}): Promise<void> {
  const row: OutboxEvent = {
    ...e,
    sendState: opts.hold ? 'held' : 'unsent',
    attempts: 0,
    nextAttemptAt: 0,
    lastError: null,
    sentAt: null,
  };
  try {
    await appDb.outbox.add(row);
  } catch (err) {
    if (!(err instanceof Dexie.ConstraintError)) throw err;
    return;
  }
  if (!opts.hold) notifyQueued();
}

/** The oldest events of this build that are due to be sent. */
export async function dueBatch(now: number, env: AppEnv, limit = 200): Promise<OutboxEvent[]> {
  const due = await appDb.outbox
    .where('[sendState+nextAttemptAt]')
    .between(['unsent', Dexie.minKey], ['unsent', now], true, true)
    .filter((e) => e.env === env)
    .toArray();
  return due.sort((a, b) => a.time - b.time).slice(0, limit);
}

export async function markSent(ids: string[], now: number): Promise<void> {
  await appDb.outbox.where('eventId').anyOf(ids).modify({ sendState: 'sent', sentAt: now, lastError: null });
}

export async function markRejected(rejects: { eventId: string; reason: string }[]): Promise<void> {
  await appDb.transaction('rw', appDb.outbox, async () => {
    for (const r of rejects) {
      await appDb.outbox.update(r.eventId, { sendState: 'rejected', lastError: r.reason });
    }
  });
}

export async function markRetry(ids: string[], now: number, error: string): Promise<void> {
  await appDb.outbox.where('eventId').anyOf(ids).modify((e) => {
    e.attempts += 1;
    e.nextAttemptAt = now + backoffMs(e.attempts);
    e.lastError = error;
  });
}

/** Drops sent and held events older than 30 days. Unsent and rejected ones stay. */
export async function prune(now: number): Promise<void> {
  const cutoff = now - KEEP_MS;
  await appDb.outbox.where('sentAt').below(cutoff).delete();
  await appDb.outbox.where('sendState').equals('held').filter((e) => e.time < cutoff).delete();
}

export async function stats(now: number): Promise<{
  unsent: number; rejected: number; held: number; oldestUnsentAgeS: number | null;
}> {
  const [unsent, rejected, held] = await Promise.all(
    (['unsent', 'rejected', 'held'] as const).map((s) => appDb.outbox.where('sendState').equals(s).toArray()),
  );
  const oldest = unsent.reduce<number | null>((m, e) => (m === null || e.time < m ? e.time : m), null);
  return {
    unsent: unsent.length,
    rejected: rejected.length,
    held: held.length,
    oldestUnsentAgeS: oldest === null ? null : Math.round((now - oldest) / 1000),
  };
}
