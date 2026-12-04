import 'fake-indexeddb/auto';
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import Dexie from 'dexie';

/**
 * Version 6 grows the round log into the full round record, adds the outbox and
 * meta tables, and retires pendingEvents. Rows already on a device are pre-launch
 * test play: they keep feeding scores and are never put in the outbox.
 */

const V5_STORES = {
  userProfile:  'userId, careHomeId, createdAt',
  sessionState: '++id, userId, date, [userId+date]',
  gameProgress: '++id, userId, gameId, [userId+gameId]',
  difficultyState: '++id, userId, gameId, date, [userId+gameId], [userId+gameId+date]',
  pendingEvents:'++id, queuedAt',
  ppEngine: 'userId',
  ppPairHistory: 'key, userId',
  roundLog: '++id, userId, [userId+date+category], [userId+category+date]',
  puzzleHistory: 'userId',
};

let appDb: typeof import('../db').appDb;
let db: typeof import('../db');

beforeAll(async () => {
  const old = new Dexie('BrainTrainingDB');
  old.version(5).stores(V5_STORES);
  await old.open();
  await old.table('roundLog').bulkAdd([
    { userId: 'u1', date: '2026-11-30', category: 'memory', gameId: 'market-memory', at: 1000, metrics: { correct: 3 } },
    { userId: 'u1', date: '2026-11-30', category: 'memory', gameId: 'train-yard', at: 2000, metrics: {} },
  ]);
  await old.table('pendingEvents').add({ eventName: 'game_started', eventProps: {}, queuedAt: 5 });
  old.close();
  db = await import('../db');
  appDb = db.appDb;
  await appDb.open();
});

describe('Dexie version 6 upgrade', () => {
  it('gives every old round a unique round id and marks it a finished core round', async () => {
    const rows = await appDb.roundLog.toArray();
    expect(rows).toHaveLength(2);
    expect(new Set(rows.map((r) => r.roundId)).size).toBe(2);
    for (const r of rows) {
      expect(r.roundId).toMatch(/^[0-9a-f-]{36}$/);
      expect(r.bucket).toBe('core');
      expect(r.endState).toBe('finished');
      expect(r.endedAt).toBe(r.at);
      expect(r.startedAt).toBe(r.at);
    }
  });

  it('retires pendingEvents and starts with an empty outbox', async () => {
    expect(appDb.tables.map((t) => t.name)).not.toContain('pendingEvents');
    expect(await appDb.outbox.count()).toBe(0);
    expect(await appDb.meta.count()).toBe(0);
  });
});

describe('scoring reads only finished core rounds', () => {
  beforeEach(async () => {
    await appDb.roundLog.clear();
  });

  const row = (over: Partial<import('../db').RoundRecord>) => ({
    userId: 'u2', date: '2026-12-02', category: 'memory' as const, gameId: 'market-memory',
    at: 1, metrics: {}, bucket: 'core' as const, endState: 'finished' as const, ...over,
  });

  it('getRounds leaves out extra and left rounds', async () => {
    await appDb.roundLog.bulkAdd([
      row({ roundId: 'a', at: 1 }),
      row({ roundId: 'b', at: 2, bucket: 'extra' }),
      row({ roundId: 'c', at: 3, endState: 'left' }),
    ]);
    const got = await db.getRounds('u2', '2026-12-02', 'memory');
    expect(got.map((r) => r.roundId)).toEqual(['a']);
  });

  it('getPreviousSessionRounds skips a later day that holds only extra rounds', async () => {
    await appDb.roundLog.bulkAdd([
      row({ roundId: 'old', date: '2026-11-28' }),
      row({ roundId: 'extra-only', date: '2026-11-30', bucket: 'extra' }),
    ]);
    const got = await db.getPreviousSessionRounds('u2', 'memory', '2026-12-02');
    expect(got.map((r) => r.roundId)).toEqual(['old']);
  });

  it('getRecentSessionRounds counts only days with scored rounds', async () => {
    await appDb.roundLog.bulkAdd([
      row({ roundId: 'd1', date: '2026-11-25' }),
      row({ roundId: 'x', date: '2026-11-26', endState: 'interrupted' }),
      row({ roundId: 'd2', date: '2026-11-27' }),
    ]);
    const got = await db.getRecentSessionRounds('u2', 'memory', '2026-12-02', 2);
    expect(got.map((r) => r.roundId).sort()).toEqual(['d1', 'd2']);
  });
});
