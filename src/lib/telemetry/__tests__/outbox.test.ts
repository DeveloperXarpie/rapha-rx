import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { appDb } from '../../db';
import {
  enqueue, dueBatch, markSent, markRejected, markRetry, backoffMs, prune, stats, setOnQueued, type NewEvent,
} from '../outbox';

const DAY = 86_400_000;

const ev = (eventId: string, over: Partial<NewEvent> = {}): NewEvent => ({
  eventId, name: 'unlock_seen', time: 100, userId: 'u1', deviceId: 'd1', props: {}, env: 'production', ...over,
});

beforeEach(async () => {
  await appDb.outbox.clear();
});

describe('enqueue', () => {
  it('keeps the first event when the same id is queued twice', async () => {
    await enqueue(ev('a', { time: 1 }));
    await enqueue(ev('a', { time: 2 }));
    const rows = await appDb.outbox.toArray();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ time: 1, sendState: 'unsent', attempts: 0, nextAttemptAt: 0, sentAt: null });
  });

  it('holds an event that must stay on the device', async () => {
    await enqueue(ev('a'), { hold: true });
    expect((await appDb.outbox.get('a'))?.sendState).toBe('held');
  });
});

describe('dueBatch', () => {
  it('returns only unsent, due events of this build, oldest first', async () => {
    await enqueue(ev('late', { time: 30 }));
    await enqueue(ev('early', { time: 10 }));
    await enqueue(ev('held', { time: 5 }), { hold: true });
    await enqueue(ev('preview', { time: 6, env: 'preview' }));
    await enqueue(ev('sent', { time: 7 }));
    await markSent(['sent'], 1);
    await enqueue(ev('rejected', { time: 8 }));
    await markRejected([{ eventId: 'rejected', reason: 'x' }]);
    await enqueue(ev('waiting', { time: 9 }));
    await markRetry(['waiting'], 1000, 'offline');

    const got = await dueBatch(2000, 'production');
    expect(got.map((e) => e.eventId)).toEqual(['early', 'late']);
  });

  it('stops at the limit', async () => {
    for (let i = 0; i < 5; i++) await enqueue(ev(`e${i}`, { time: i }));
    expect((await dueBatch(0, 'production', 3)).map((e) => e.eventId)).toEqual(['e0', 'e1', 'e2']);
  });
});

describe('retry and backoff', () => {
  it('doubles the wait from 5 s and caps it at an hour', () => {
    expect(backoffMs(1)).toBe(10_000);
    expect(backoffMs(2)).toBe(20_000);
    expect(backoffMs(20)).toBe(3_600_000);
  });

  it('pushes the next attempt out after each failure', async () => {
    await enqueue(ev('a'));
    await markRetry(['a'], 1000, 'network');
    await markRetry(['a'], 1000, 'network');
    expect(await appDb.outbox.get('a')).toMatchObject({
      sendState: 'unsent', attempts: 2, nextAttemptAt: 1000 + 20_000, lastError: 'network',
    });
  });
});

describe('prune', () => {
  it('drops month-old sent and held events and never unsent ones', async () => {
    const now = 100 * DAY;
    await enqueue(ev('sent-recent', { time: now - 29 * DAY }));
    await markSent(['sent-recent'], now - 29 * DAY);
    await enqueue(ev('sent-old', { time: now - 31 * DAY }));
    await markSent(['sent-old'], now - 31 * DAY);
    await enqueue(ev('held-old', { time: now - 31 * DAY }), { hold: true });
    await enqueue(ev('unsent-old', { time: now - 60 * DAY }));

    await prune(now);
    expect((await appDb.outbox.toArray()).map((e) => e.eventId).sort()).toEqual(['sent-recent', 'unsent-old']);
  });
});

describe('stats', () => {
  it('counts what is waiting and how old the oldest is', async () => {
    await enqueue(ev('a', { time: 1000 }));
    await enqueue(ev('b', { time: 5000 }));
    await enqueue(ev('h'), { hold: true });
    await enqueue(ev('r'));
    await markRejected([{ eventId: 'r', reason: 'bad' }]);
    expect(await stats(11_000)).toEqual({ unsent: 2, rejected: 1, held: 1, oldestUnsentAgeS: 10 });
  });

  it('reports no age when nothing is waiting', async () => {
    expect((await stats(0)).oldestUnsentAgeS).toBeNull();
  });
});

describe('asking for a send as events are queued (QC 4)', () => {
  let calls: string[];
  beforeEach(() => {
    calls = [];
    setOnQueued(() => { calls.push('queued'); });
  });
  afterEach(() => setOnQueued(() => {}));

  it('asks once for each event to be sent', async () => {
    await enqueue(ev('a'));
    await enqueue(ev('b'));
    expect(calls).toEqual(['queued', 'queued']);
  });

  it('does not ask for a held event or a repeated id', async () => {
    await enqueue(ev('a'), { hold: true });
    await enqueue(ev('b'));
    await enqueue(ev('b'));
    expect(calls).toEqual(['queued']);
  });

  it('asks only once the enclosing transaction has committed, when the event can be read', async () => {
    const seen: (string | undefined)[] = [];
    setOnQueued(() => {
      calls.push('queued');
      void appDb.outbox.get('a').then((row) => seen.push(row?.eventId));
    });
    await appDb.transaction('rw', appDb.outbox, async () => {
      await enqueue(ev('a'));
      calls.push('still in the transaction');
    });
    await new Promise((r) => setTimeout(r, 10));
    expect(calls).toEqual(['still in the transaction', 'queued']);
    expect(seen).toEqual(['a']);
  });
});
