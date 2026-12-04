import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { appDb } from '../db';
import { track, setTelemetryContext } from '../analytics';
import { getInstallId } from '../telemetry/env';
import type { TelemetryContext } from '../telemetry/events';

const signedOut: TelemetryContext = {
  userId: null, testProfile: false, prescriberId: null, language: null, ledgerDate: '2026-12-03', env: 'local',
};
const signedIn: TelemetryContext = {
  userId: 'u1', testProfile: true, prescriberId: 'dr-anita-rao', language: 'kn', ledgerDate: '2026-12-03', env: 'local',
};

beforeEach(async () => {
  await appDb.outbox.clear();
});

describe('track', () => {
  it('queues a device event with no resident id when nobody is signed in', async () => {
    setTelemetryContext(() => signedOut);
    await track('app_opened', {});
    const [e] = await appDb.outbox.toArray();
    expect(e).toMatchObject({ name: 'app_opened', userId: null, sendState: 'unsent', env: 'local' });
    expect(e.deviceId).toBe(`dev-${await getInstallId()}`);
    expect(e.props.scope).toBe('device');
  });

  it('queues a resident event with the resident and the moment it happened', async () => {
    setTelemetryContext(() => signedIn);
    const before = Date.now();
    await track('unlock_seen', { category: 'attention' });
    const [e] = await appDb.outbox.toArray();
    expect(e).toMatchObject({ userId: 'u1', deviceId: await getInstallId() });
    expect(e.time).toBeGreaterThanOrEqual(before);
    expect(e.props).toMatchObject({
      category: 'attention', scope: 'resident', ledger_date: '2026-12-03', prescriber_id: 'dr-anita-rao', test_profile: true,
    });
  });

  it('keeps Picture Postcard events on the device', async () => {
    setTelemetryContext(() => signedIn);
    await track('pp_trial_completed', { correct: true });
    expect((await appDb.outbox.toArray())[0].sendState).toBe('held');
  });

  it('turns a device-only event into a device event even when someone is signed in', async () => {
    setTelemetryContext(() => signedIn);
    await track('device_status', {
      unsent: 0, rejected: 0, held: 0, oldest_unsent_age_s: null, storage_used_mb: null, storage_quota_mb: null, persisted: null,
    });
    const [e] = await appDb.outbox.toArray();
    expect(e.userId).toBeNull();
    expect(e.props.test_profile).toBe(false);
  });
});
