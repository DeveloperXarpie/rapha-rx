import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { appDb, type OutboxEvent } from '../../db';
import { enqueue } from '../outbox';
import { runSenderOnce, maybeDeviceStatus, coalesced } from '../sender';
import type { Adapter, SendResult } from '../amplitude';

const DAY = 86_400_000;

const queue = async (n: number, prefix = 'e') => {
  for (let i = 0; i < n; i++) {
    await enqueue({ eventId: `${prefix}${i}`, name: 'unlock_seen', time: i, userId: 'u', deviceId: 'd', props: {}, env: 'production' });
  }
};

/** A stand-in for Amplitude that answers each batch with `answer` and records it. */
function fakeAdapter(answer: (events: OutboxEvent[]) => Partial<SendResult>) {
  const batches: string[][] = [];
  const adapter: Adapter = {
    async send(events) {
      batches.push(events.map((e) => e.eventId));
      await new Promise((r) => setTimeout(r, 5));
      return { accepted: [], rejected: [], retry: [], resend: [], tooLarge: false, error: null, ...answer(events) };
    },
  };
  return { adapter, batches };
}

const acceptAll = (events: OutboxEvent[]) => ({ accepted: events.map((e) => e.eventId) });
const deps = (adapter: Adapter | null, t = 1000) => ({ adapter, env: 'production' as const, now: () => t });

beforeEach(async () => {
  await appDb.outbox.clear();
  await appDb.meta.clear();
});

describe('runSenderOnce', () => {
  it('marks confirmed events sent and does not send them again', async () => {
    await queue(3);
    const { adapter, batches } = fakeAdapter(acceptAll);
    expect(await runSenderOnce(deps(adapter))).toMatchObject({ sent: 3 });
    await runSenderOnce(deps(adapter));
    expect(batches).toEqual([['e0', 'e1', 'e2']]);
    expect(await appDb.outbox.where('sendState').equals('sent').count()).toBe(3);
  });

  it('keeps events after a failed send and waits before trying them again', async () => {
    await queue(2);
    const { adapter, batches } = fakeAdapter((ev) => ({ retry: ev.map((e) => e.eventId), error: 'offline' }));
    await runSenderOnce(deps(adapter, 1000));
    await runSenderOnce(deps(adapter, 1000 + 9_000));
    expect(batches).toHaveLength(1);
    expect(await appDb.outbox.get('e0')).toMatchObject({ sendState: 'unsent', attempts: 1, lastError: 'offline' });
    await runSenderOnce(deps(adapter, 1000 + 10_000));
    expect(batches).toHaveLength(2);
  });

  it('rejects the events Amplitude names and resends the rest in the same run', async () => {
    await queue(3);
    let first = true;
    const { adapter, batches } = fakeAdapter((ev) => {
      if (first) { first = false; return { rejected: [{ eventId: 'e1', reason: 'invalid time' }], resend: ['e0', 'e2'] }; }
      return acceptAll(ev);
    });
    expect(await runSenderOnce(deps(adapter))).toMatchObject({ sent: 2, rejected: 1 });
    expect(batches).toEqual([['e0', 'e1', 'e2'], ['e0', 'e2']]);
    expect(await appDb.outbox.get('e1')).toMatchObject({ sendState: 'rejected', lastError: 'invalid time' });
    expect(await appDb.outbox.get('e0')).toMatchObject({ sendState: 'sent', attempts: 0 });
  });

  it('halves a batch Amplitude says is too large', async () => {
    await queue(200);
    let first = true;
    const { adapter, batches } = fakeAdapter((ev) => {
      if (first) { first = false; return { tooLarge: true }; }
      return acceptAll(ev);
    });
    await runSenderOnce(deps(adapter));
    expect(batches.map((b) => b.length)).toEqual([200, 100, 100]);
  });

  it('rejects a single event that is still too large', async () => {
    await queue(1);
    const { adapter } = fakeAdapter(() => ({ tooLarge: true }));
    await runSenderOnce(deps(adapter));
    expect(await appDb.outbox.get('e0')).toMatchObject({ sendState: 'rejected', lastError: 'too_large' });
  });

  it('sends nothing without a key and keeps the events waiting', async () => {
    await queue(2);
    expect(await runSenderOnce(deps(null))).toEqual({ sent: 0, rejected: 0, retried: 0 });
    expect(await appDb.outbox.where('sendState').equals('unsent').count()).toBe(2);
  });

  it('runs one send at a time when called twice at once', async () => {
    await queue(3);
    const { adapter, batches } = fakeAdapter(acceptAll);
    await Promise.all([runSenderOnce(deps(adapter)), runSenderOnce(deps(adapter))]);
    expect(batches).toEqual([['e0', 'e1', 'e2']]);
  });
});

describe('maybeDeviceStatus', () => {
  it('reports once a day', async () => {
    let reports = 0;
    const emit = async () => { reports++; };
    await maybeDeviceStatus(10 * DAY, emit);
    await maybeDeviceStatus(10 * DAY + DAY - 1, emit);
    expect(reports).toBe(1);
    await maybeDeviceStatus(11 * DAY, emit);
    expect(reports).toBe(2);
  });

  it('reports on every app start, whenever the last report was', async () => {
    let reports = 0;
    const emit = async () => { reports++; };
    await maybeDeviceStatus(10 * DAY, emit);
    await maybeDeviceStatus(10 * DAY + 1, emit, { force: true });
    expect(reports).toBe(2);
  });
});

describe('coalesced (QC 4: a kick during a send is not lost)', () => {
  /** A task that records each run and finishes only when told to. */
  function gatedTask() {
    const runs: number[] = [];
    let release: () => void = () => {};
    const task = () => {
      runs.push(runs.length + 1);
      return new Promise<void>((r) => { release = r; });
    };
    return { task, runs, finish: () => release() };
  }
  const settle = () => new Promise((r) => setTimeout(r, 0));

  it('runs once more after the run in flight when asked during it', async () => {
    const { task, runs, finish } = gatedTask();
    const kick = coalesced(task);
    const first = kick();
    kick();
    kick();
    expect(runs).toEqual([1]);
    finish();
    await settle();
    expect(runs).toEqual([1, 2]);
    finish();
    await first;
    expect(runs).toEqual([1, 2]);
  });

  it('runs again for a kick that comes after a run has ended', async () => {
    const { task, runs, finish } = gatedTask();
    const kick = coalesced(task);
    const first = kick();
    finish();
    await first;
    const second = kick();
    finish();
    await second;
    expect(runs).toEqual([1, 2]);
  });

  it('keeps going after a run that fails', async () => {
    let n = 0;
    const kick = coalesced(async () => { n += 1; if (n === 1) throw new Error('offline'); });
    await kick();
    await kick();
    expect(n).toBe(2);
  });

  it('sends an event queued after a run has looked at the outbox for the last time', async () => {
    await queue(1, 'a');
    const { adapter, batches } = fakeAdapter(acceptAll);
    let firstRun = true;
    const kick: () => Promise<void> = coalesced(async () => {
      await runSenderOnce(deps(adapter));
      // The run has found the outbox empty but has not finished yet: a round ends now.
      if (firstRun) {
        firstRun = false;
        await queue(1, 'b');
        void kick();
      }
    });
    await kick();
    expect(batches).toEqual([['a0'], ['b0']]);
    expect(await appDb.outbox.where('sendState').equals('sent').count()).toBe(2);
  });
});
