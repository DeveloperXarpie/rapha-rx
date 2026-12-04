import { useAppStore } from '../../store';
import { track, setTelemetryContext, getTelemetryContext, deviceStatusProps } from '../analytics';
import { detectEnv } from './env';
import { recoverOpenRounds } from './rounds';
import { startSender } from './sender';
import type { TelemetryContext } from './events';

const cut = (s: unknown) => String(s ?? '').slice(0, 300);

/** A round whose board is still mounted in some tab holds the lock `round:<id>`. */
async function roundIsLive(roundId: string): Promise<boolean> {
  const locks = (navigator as Navigator & { locks?: LockManager }).locks;
  if (!locks?.query) return false;
  const { held = [] } = await locks.query();
  return held.some((l) => l.name === `round:${roundId}`);
}

/** Who and when, read from the store at the moment an event happens. */
function readContext(env: TelemetryContext['env']): TelemetryContext {
  const { activeProfile, currentSession } = useAppStore.getState();
  return {
    userId: activeProfile?.userId ?? null,
    testProfile: activeProfile?.testProfile === true,
    prescriberId: activeProfile?.careHomeId ?? null,
    language: activeProfile?.language ?? null,
    ledgerDate: currentSession.date,
    env,
  };
}

/**
 * Start-up for event recording (spec section 7): ask the browser to keep our storage,
 * end rounds the page died in, record the app opening, report uncaught errors, and
 * start sending.
 */
export function startTelemetry(): void {
  const env = detectEnv(window.location.hostname);
  setTelemetryContext(() => readContext(env));

  void navigator.storage?.persist?.().catch(() => false);

  window.addEventListener('error', (e) => {
    void track('app_error', { message: cut(e.message), source: cut(`${e.filename}:${e.lineno}`), stack_head: cut(e.error?.stack) });
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason as { message?: unknown; stack?: unknown } | undefined;
    void track('app_error', { message: cut(r?.message ?? r), source: 'unhandledrejection', stack_head: cut(r?.stack) });
  });

  void (async () => {
    await recoverOpenRounds(getTelemetryContext(), roundIsLive).catch(() => 0);
    await track('app_opened', {});
    startSender(async () => track('device_status', await deviceStatusProps(Date.now())));
  })();
}
