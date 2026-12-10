import { appDb, type AppEnv } from '../db';
import { dueBatch, markRejected, markRetry, markSent, prune, setOnQueued } from './outbox';
import { amplitudeAdapter, type Adapter } from './amplitude';
import { detectEnv } from './env';

/**
 * Delivers due outbox events, oldest first, and marks each by what Amplitude said:
 * sent, rejected (kept, with the reason), or retried later. A failed send stops the
 * run, so an offline device does not spin. One run at a time per page; across tabs
 * Web Locks keep it to one.
 */

const BATCH_SIZE = 200;
const STATUS_EVERY_MS = 86_400_000;
const POLL_MS = 60_000;

export interface SenderDeps {
  adapter: Adapter | null;
  env: AppEnv;
  now: () => number;
}

export interface RunResult { sent: number; rejected: number; retried: number }

let running: Promise<RunResult> | null = null;

export function runSenderOnce(deps: SenderDeps): Promise<RunResult> {
  if (!running) running = run(deps).finally(() => { running = null; });
  return running;
}

async function run({ adapter, env, now }: SenderDeps): Promise<RunResult> {
  const out: RunResult = { sent: 0, rejected: 0, retried: 0 };
  if (!adapter) return out;
  let size = BATCH_SIZE;
  for (;;) {
    const batch = await dueBatch(now(), env, size);
    if (batch.length === 0) break;
    const r = await adapter.send(batch, now());
    if (r.tooLarge) {
      if (batch.length === 1) {
        await markRejected([{ eventId: batch[0].eventId, reason: 'too_large' }]);
        out.rejected += 1;
        size = BATCH_SIZE;
      } else {
        size = Math.ceil(batch.length / 2);
      }
      continue;
    }
    // `resend` events stay unsent and due, so the next batch picks them up straight away.
    if (r.accepted.length) await markSent(r.accepted, now());
    if (r.rejected.length) await markRejected(r.rejected);
    out.sent += r.accepted.length;
    out.rejected += r.rejected.length;
    if (r.retry.length) {
      await markRetry(r.retry, now(), r.error ?? 'retry');
      out.retried += r.retry.length;
      break;
    }
  }
  await prune(now());
  return out;
}

/**
 * Calls `emit` (which tracks `device_status`) on app start (`force`) and whenever the
 * last report is a day old.
 */
export async function maybeDeviceStatus(
  now: number, emit: () => Promise<void>, opts: { force?: boolean } = {},
): Promise<void> {
  const last = (await appDb.meta.get('lastStatusAt'))?.value;
  if (!opts.force && typeof last === 'number' && now - last < STATUS_EVERY_MS) return;
  await appDb.meta.put({ key: 'lastStatusAt', value: now });
  await emit();
}

/**
 * Wraps `task` so a call runs it now, or, when it is already running, runs it once more
 * straight after. Calls during a run never pile up and are never dropped: an event queued
 * while a send is in flight may come after that send's last look at the outbox, and the
 * run after picks it up instead of the next minute's poll (QC 4).
 */
export function coalesced(task: () => Promise<unknown>): () => Promise<void> {
  let inFlight: Promise<void> | null = null;
  let again = false;
  const loop = async () => {
    do {
      again = false;
      await task().catch(() => {});
    } while (again);
    // Cleared in the same step as the last check of `again`, so no call can land between.
    inFlight = null;
  };
  return () => {
    if (inFlight) {
      again = true;
      return inFlight;
    }
    inFlight = loop();
    return inFlight;
  };
}

// ─── Browser wiring ───────────────────────────────────────────────────────────

let started = false;

/** The key for this build: production gets the live project, everything else the test one. */
function keyFor(env: AppEnv): string | undefined {
  const key = env === 'production' ? import.meta.env.VITE_AMPLITUDE_KEY : import.meta.env.VITE_AMPLITUDE_TEST_KEY;
  return key && key !== 'PLACEHOLDER_KEY' ? key : undefined;
}

/**
 * Starts sending: now, when the device comes online, when the page is shown again,
 * every minute while online, and as each event is queued (outbox `setOnQueued`, the one
 * place every event passes through). `emitStatus` tracks `device_status`, checked on each run.
 */
export function startSender(emitStatus: () => Promise<void>): void {
  if (started) return;
  started = true;
  const env = detectEnv(window.location.hostname);
  const key = keyFor(env);
  const deps: SenderDeps = { adapter: key ? amplitudeAdapter(key) : null, env, now: () => Date.now() };

  let first = true;
  const once = async () => {
    await maybeDeviceStatus(Date.now(), emitStatus, { force: first }).catch(() => {});
    first = false;
    if (!navigator.onLine) return;
    await runSenderOnce(deps);
  };
  // The lock keeps it to one sender across tabs. It is waited for, not skipped when
  // taken: `coalesced` already keeps this page to one run and one waiting, and skipping
  // would drop a kick whenever another tab was mid-send.
  const send = coalesced(async () => {
    const locks = (navigator as Navigator & { locks?: LockManager }).locks;
    if (locks) await locks.request('rapha-outbox', once);
    else await once();
  });
  const kick = () => { void send(); };
  setOnQueued(kick);

  window.addEventListener('online', kick);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') kick();
  });
  setInterval(() => { if (navigator.onLine) kick(); }, POLL_MS);
  kick();
}
