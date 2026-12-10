import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { appDb } from '../../db';
import { setOnQueued } from '../outbox';
import { isScoredRound } from '../../scoring/scored';
import {
  roundBucket, flattenMetrics, openRound, heartbeat, closeRound, recoverOpenRounds, markRoundHelped,
  METRICS_VERSION, type RoundStart, type RoundEnd,
} from '../rounds';
import { SCORING_VERSION } from '../../scoring/version';
import type { TelemetryContext } from '../events';

const ctx: TelemetryContext = {
  userId: 'u1', testProfile: false, prescriberId: 'dr-anita-rao', language: 'en', ledgerDate: '2026-12-04', env: 'local',
};

const start = (over: Partial<RoundStart> = {}): RoundStart => ({
  roundId: 'r1', userId: 'u1', testProfile: false, date: '2026-12-03', category: 'memory', gameId: 'train-yard',
  bucket: 'core', ladderLevel: 3, ladderVersion: '0.5', visitId: 'v1', roundInVisit: 0, dayCompleteAtStart: false,
  categorySecondsBefore: 120, startedAt: 1000, env: 'local', installId: 'install-1', appVersion: '1.47.0',
  prescriberId: 'dr-anita-rao', language: 'en', ...over,
});

const end = (over: Partial<RoundEnd> = {}): RoundEnd => ({
  endState: 'finished', endedAt: 5000, completed: true, outcome: 'clear', metrics: { firstTryCorrect: 3, trains: [1] },
  categorySecondsAfter: 160, completedCategory: false, boardSeconds: 40, idleSeconds: 2, touches: 12, ...over,
});

beforeEach(async () => {
  await appDb.roundLog.clear();
  await appDb.outbox.clear();
});

describe('roundBucket', () => {
  it('puts a level-jumper round in test', () => {
    expect(roundBucket({ debug: true, gameCategory: 'memory', completed: [] })).toBe('test');
  });
  it('puts a round in the open category in core', () => {
    expect(roundBucket({ debug: false, gameCategory: 'memory', completed: [] })).toBe('core');
  });
  it('puts a round in a completed category in extra', () => {
    expect(roundBucket({ debug: false, gameCategory: 'memory', completed: ['memory'] })).toBe('extra');
  });
  it('puts a round after the whole day in extra', () => {
    expect(roundBucket({ debug: false, gameCategory: 'executive', completed: ['memory', 'attention', 'executive'] })).toBe('extra');
  });
});

describe('flattenMetrics', () => {
  it('keeps top-level numbers, true/false and short text as m_ fields in snake_case', () => {
    expect(flattenMetrics({ firstTryCorrect: 3, trains: [1], secondTrip: true, label: 'x', nested: { a: 1 }, long: 'y'.repeat(65) }))
      .toEqual({ m_first_try_correct: 3, m_second_trip: true, m_label: 'x' });
  });
});

describe('a round from start to end', () => {
  it('opens a row and queues round_started', async () => {
    await openRound(start(), ctx);
    expect(await appDb.roundLog.where('roundId').equals('r1').first()).toMatchObject({
      endState: 'open', lastAliveAt: 1000, boardSeconds: 0, idleSeconds: 0, touches: 0, bucket: 'core',
    });
    const ev = await appDb.outbox.toArray();
    expect(ev.map((e) => [e.name, e.sendState])).toEqual([['round_started', 'unsent']]);
    expect(ev[0]).toMatchObject({ userId: 'u1', deviceId: 'install-1', env: 'local' });
    expect(ev[0].props).toMatchObject({ round_id: 'r1', game_id: 'train-yard', ladder_level: 3, ledger_date: '2026-12-03' });
  });

  it('records a heartbeat while open', async () => {
    await openRound(start(), ctx);
    await heartbeat('r1', { now: 3000, boardSeconds: 20, idleSeconds: 1, touches: 5 });
    expect(await appDb.roundLog.where('roundId').equals('r1').first())
      .toMatchObject({ lastAliveAt: 3000, boardSeconds: 20, idleSeconds: 1, touches: 5 });
  });

  it('closes once and queues one round_ended under the round id', async () => {
    await openRound(start(), ctx);
    expect(await closeRound('r1', end(), ctx)).toBe(true);
    expect(await closeRound('r1', end({ endState: 'left' }), ctx)).toBe(false);

    const row = await appDb.roundLog.where('roundId').equals('r1').first();
    expect(row).toMatchObject({ endState: 'finished', endedAt: 5000, outcome: 'clear', boardSeconds: 40 });
    expect(isScoredRound(row!)).toBe(true);

    const ended = await appDb.outbox.get('r1');
    expect(ended?.name).toBe('round_ended');
    expect(ended?.time).toBe(5000);
    expect(ended?.props).toMatchObject({
      round_id: 'r1', end_state: 'finished', category_seconds_before: 120, category_seconds_after: 160,
      completed_category: false, m_first_try_correct: 3, metrics_version: METRICS_VERSION['train-yard'],
      scoring_version: SCORING_VERSION, ledger_date: '2026-12-03', board_seconds: 40, idle_seconds: 2, touches: 12,
    });
    expect(JSON.parse(ended!.props.metrics_json as string)).toEqual({ firstTryCorrect: 3, trains: [1] });
    expect(await appDb.outbox.count()).toBe(2);
  });

  it('keeps a level-jumper round on the device', async () => {
    await openRound(start({ bucket: 'test' }), ctx);
    await closeRound('r1', end(), ctx);
    expect((await appDb.outbox.toArray()).map((e) => e.sendState)).toEqual(['held', 'held']);
  });
});

describe('recoverOpenRounds', () => {
  it('ends a round the page died in at its last sign of life, once', async () => {
    await openRound(start(), ctx);
    await heartbeat('r1', { now: 1000, boardSeconds: 30, idleSeconds: 0, touches: 4 });
    expect(await recoverOpenRounds(ctx)).toBe(1);
    expect(await appDb.roundLog.where('roundId').equals('r1').first())
      .toMatchObject({ endState: 'interrupted', endedAt: 1000, boardSeconds: 30 });
    expect((await appDb.outbox.get('r1'))?.props.end_state).toBe('interrupted');
    expect(await recoverOpenRounds(ctx)).toBe(0);
  });

  it('leaves a round that another tab is still playing open', async () => {
    await openRound(start(), ctx);
    expect(await recoverOpenRounds(ctx, async (id) => id === 'r1')).toBe(0);
    expect((await appDb.roundLog.where('roundId').equals('r1').first())?.endState).toBe('open');
  });

  it('keeps the round owner prescriber and language when another resident is signed in', async () => {
    await openRound(start({ prescriberId: 'dr-anita-rao', language: 'kn' }), ctx);
    const other = { ...ctx, userId: 'u2', prescriberId: 'joshi-mark', language: 'hi' };
    await recoverOpenRounds(other);
    expect((await appDb.outbox.get('r1'))?.props).toMatchObject({ prescriber_id: 'dr-anita-rao', language: 'kn' });
  });
});

/** T3 helper system: a helped round is marked, sent as helped and never scored. */
describe('helped rounds', () => {
  const helpEvents = async () => (await appDb.outbox.toArray()).filter((e) => e.name === 'help_started');

  it('close carries helped from the end', async () => {
    await openRound(start(), ctx);
    await closeRound('r1', end({ helped: true, helpedAtS: 12 }), ctx);
    const row = await appDb.roundLog.where('roundId').equals('r1').first();
    expect(row).toMatchObject({ helped: true, helpedAtS: 12 });
    expect(isScoredRound(row!)).toBe(false);
    expect((await appDb.outbox.get('r1'))?.props).toMatchObject({ helped: true, helped_at_s: 12 });
  });

  it('sends an unhelped round with helped false', async () => {
    await openRound(start(), ctx);
    await closeRound('r1', end(), ctx);
    const props = (await appDb.outbox.get('r1'))!.props;
    expect(props.helped).toBe(false);
    expect('helped_at_s' in props && props.helped_at_s !== undefined).toBe(false);
  });

  it('keeps a recovered helped round helped', async () => {
    await openRound(start(), ctx);
    expect(await markRoundHelped('r1', 7, ctx)).toBe(true);
    await recoverOpenRounds(ctx);
    expect(await appDb.roundLog.where('roundId').equals('r1').first()).toMatchObject({ helped: true, helpedAtS: 7 });
    expect((await appDb.outbox.get('r1'))?.props).toMatchObject({ helped: true, helped_at_s: 7 });
  });

  it('leaves a closed round alone', async () => {
    await openRound(start(), ctx);
    await closeRound('r1', end(), ctx);
    expect(await markRoundHelped('r1', 7, ctx)).toBe(false);
    expect((await appDb.roundLog.where('roundId').equals('r1').first())?.helped).toBe(false);
    expect(await helpEvents()).toEqual([]);
  });

  it('marks once', async () => {
    await openRound(start(), ctx);
    expect(await markRoundHelped('r1', 7, ctx)).toBe(true);
    expect(await markRoundHelped('r1', 9, ctx)).toBe(false);
    expect((await appDb.roundLog.where('roundId').equals('r1').first())?.helpedAtS).toBe(7);
    expect(await helpEvents()).toHaveLength(1);
  });

  it("queues help_started with the round's own context", async () => {
    await openRound(start({ date: '2026-12-03' }), ctx);
    await markRoundHelped('r1', 7, { ...ctx, ledgerDate: '2026-12-04' });
    const [ev] = await helpEvents();
    expect(ev.sendState).toBe('unsent');
    expect(ev.props).toMatchObject({
      round_id: 'r1', game_id: 'train-yard', ladder_level: 3, round_seconds: 7, ledger_date: '2026-12-03', scope: 'resident',
    });
  });

  it("holds a level-jumper round's help_started on the device", async () => {
    await openRound(start({ bucket: 'test' }), ctx);
    await markRoundHelped('r1', 7, ctx);
    expect((await helpEvents()).map((e) => e.sendState)).toEqual(['held']);
  });
});

describe('a round end asks for a send (QC 4)', () => {
  it('asks once round_ended is committed, so it does not wait for the poll', async () => {
    await openRound(start(), ctx);
    const unsentAtAsk: string[][] = [];
    setOnQueued(() => {
      void appDb.outbox.where('sendState').equals('unsent').toArray()
        .then((rows) => unsentAtAsk.push(rows.map((r) => r.name).sort()));
    });
    try {
      await closeRound('r1', end(), ctx);
      await new Promise((r) => setTimeout(r, 10));
    } finally {
      setOnQueued(() => {});
    }
    expect(unsentAtAsk).toEqual([['round_ended', 'round_started']]);
  });

  it('does not ask for a level-jumper round, whose events stay on the device', async () => {
    await openRound(start({ bucket: 'test' }), ctx);
    let asks = 0;
    setOnQueued(() => { asks += 1; });
    try {
      await closeRound('r1', end(), ctx);
    } finally {
      setOnQueued(() => {});
    }
    expect(asks).toBe(0);
  });
});
