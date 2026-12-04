import { v4 as uuidv4 } from 'uuid';
import { enqueue, stats } from './telemetry/outbox';
import { getInstallId } from './telemetry/env';
import { requestSend } from './telemetry/sender';
import {
  EVENT_CATALOG, buildCommonProps, type EventName, type EventProps, type Scope, type TelemetryContext,
} from './telemetry/events';

/**
 * Records an event. It is written to the device's outbox first, stamped with the
 * moment it happened, and the sender delivers it (src/lib/telemetry). Every event and
 * property is declared in telemetry/events.ts and listed in the tracking plan,
 * docs/2026-12-03_tracking-plan.md.
 */

let context: () => TelemetryContext = () => ({
  userId: null, testProfile: false, prescriberId: null, language: null, ledgerDate: '', env: 'local',
});

/** Registered once at start-up; reads the store without importing it (the store imports this). */
export function setTelemetryContext(get: () => TelemetryContext): void {
  context = get;
}

export function getTelemetryContext(): TelemetryContext {
  return context();
}

export async function track<N extends EventName>(name: N, props: EventProps[N]): Promise<void> {
  try {
    const ctx = context();
    const entry = EVENT_CATALOG[name];
    const scope: Scope = entry.scope === 'either' ? (ctx.userId ? 'resident' : 'device') : entry.scope;
    const installId = await getInstallId();
    const resident = scope === 'resident' && ctx.userId !== null;
    await enqueue({
      eventId: uuidv4(),
      name,
      time: Date.now(),
      userId: resident ? ctx.userId : null,
      deviceId: resident ? installId : `dev-${installId}`,
      env: ctx.env,
      props: { ...buildCommonProps(ctx, resident ? 'resident' : 'device'), ...props },
    }, { hold: !entry.send });
    requestSend();
  } catch {
    // Recording an event must never break play.
  }
}

/** The props of `device_status`: what is waiting on this device, and its storage. */
export async function deviceStatusProps(now: number): Promise<EventProps['device_status']> {
  const s = await stats(now);
  const storage = typeof navigator !== 'undefined' ? navigator.storage : undefined;
  const est = await storage?.estimate?.().catch(() => undefined);
  const persisted = await storage?.persisted?.().catch(() => null);
  const mb = (b?: number) => (typeof b === 'number' ? Math.round(b / 1e5) / 10 : null);
  return {
    unsent: s.unsent,
    rejected: s.rejected,
    held: s.held,
    oldest_unsent_age_s: s.oldestUnsentAgeS,
    storage_used_mb: mb(est?.usage),
    storage_quota_mb: mb(est?.quota),
    persisted: persisted ?? null,
  };
}
