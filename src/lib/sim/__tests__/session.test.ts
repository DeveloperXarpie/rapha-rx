import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../rng';
import { sampleResident } from '../profiles';
import { BASELINE, loadVariant } from '../variant';
import { dailyGames, freshState, runCohort, runDay } from '../session';
import { sessionGamesByCategory } from '../../gameCatalog';
import { CATEGORY_ORDER } from '../../sessionLedger';

const typical = () => sampleResident('typical', mulberry32(5), 'typical-0');

describe('session runner', () => {
  it("plays the app's daily games, in tile order", () => {
    for (const c of CATEGORY_ORDER) expect(dailyGames(c)).toEqual(sessionGamesByCategory(c).map((g) => g.id));
  });

  it('a category ends on the round that takes credited time to 10 minutes, and that round finishes', () => {
    const day = runDay(typical(), freshState(), BASELINE, 1, 0);
    for (const cat of day.categories.filter((c) => c.completed)) {
      const credited = cat.rounds.filter((r) => !r.secondTrip).map((r) => r.creditedSoFar);
      expect(credited[credited.length - 1]).toBeGreaterThanOrEqual(600);
      expect(credited.slice(0, -1).every((s) => s < 600)).toBe(true);
      expect(cat.overrunSeconds).toBeCloseTo(cat.creditedSeconds - 600, 6);
    }
  });

  it('"stay" keeps the resident in the chosen game; "alternate" switches every round', () => {
    const stay = runDay(typical(), freshState(), BASELINE, 1, 0);
    for (const cat of stay.categories) {
      const games = new Set(cat.rounds.map((r) => r.gameId));
      if (cat.leaves === 0) expect(games.size).toBe(1);
    }
    const alt = runDay(typical(), freshState(), loadVariant({ name: 'alt', variety: 'alternate' }), 1, 0);
    const attention = alt.categories.find((c) => c.category === 'attention')!;
    const ids = attention.rounds.map((r) => r.gameId);
    for (let i = 1; i < ids.length; i++) expect(ids[i]).not.toBe(ids[i - 1]);
  });

  it('the Shopping List second trip runs once after 2+ rounds and never moves the ladder', () => {
    const memoryDays = Array.from({ length: 12 }, (_, d) => runDay(typical(), freshState(), BASELINE, 7, d).categories[0]);
    const withTrip = memoryDays.filter((c) => c.rounds.some((r) => r.secondTrip));
    expect(withTrip.length).toBeGreaterThan(0);
    for (const c of withTrip) {
      const trips = c.rounds.filter((r) => r.secondTrip);
      expect(trips).toHaveLength(1);
      expect(trips[0].levelAfter).toBe(trips[0].level);
      expect(trips[0].outcome).toBe('hold');
    }
  }, 30_000);

  it('starts each game at level 1, or near yesterday with that variant', () => {
    const r = typical();
    const v = loadVariant({ name: 'carry', startLevel: 'yesterdayMinus', startLevelDrop: 2 });
    const state = freshState();
    const d0 = runDay(r, state, v, 3, 0);
    const d1 = runDay(r, state, v, 3, 1);
    for (const cat of d1.categories) {
      const first = cat.rounds[0];
      if (!first) continue;
      const yesterday = d0.categories.flatMap((c) => c.rounds).filter((x) => x.gameId === first.gameId).at(-1);
      expect(first.level).toBe(yesterday ? Math.max(1, yesterday.levelAfter - 2) : 1);
    }
    const base = runDay(r, freshState(), BASELINE, 3, 1);
    for (const cat of base.categories) if (cat.rounds[0]) expect(cat.rounds[0].level).toBe(1);
  });

  it('is deterministic per seed and restores Math.random', () => {
    const original = Math.random;
    const opts = { seed: 4, days: 2, residentsPerProfile: 1, variant: BASELINE, profiles: ['typical', 'mci'] as const };
    expect(JSON.stringify(runCohort(opts))).toBe(JSON.stringify(runCohort(opts)));
    expect(Math.random).toBe(original);
  });

  it('residents do not share state: interleaved runs equal each run alone', () => {
    const a = sampleResident('typical', mulberry32(8), 'typical-0');
    const b = sampleResident('mci', mulberry32(9), 'mci-0');
    const alone = (r: typeof a) => { const s = freshState(); return [0, 1].map((d) => runDay(r, s, BASELINE, 2, d)); };
    const sa = freshState();
    const sb = freshState();
    const together = [0, 1].flatMap((d) => [runDay(a, sa, BASELINE, 2, d), runDay(b, sb, BASELINE, 2, d)]);
    expect(JSON.stringify([together[0], together[2]])).toBe(JSON.stringify(alone(a)));
    expect(JSON.stringify([together[1], together[3]])).toBe(JSON.stringify(alone(b)));
  });
});

describe('session runner: independent dice (review item 1)', () => {
  it('a change that only touches Memory leaves Attention and Planning identical', () => {
    const base = { seed: 3, days: 2, residentsPerProfile: 3, variant: BASELINE, profiles: ['typical'] as const, fatigue: false };
    const a = runCohort(base);
    const b = runCohort({ ...base, traitScale: { studyMsPerItem: 1.3 } });
    const other = (c: typeof a) => c.residents.map((x) => x.days.map((d) =>
      d.categories.filter((k) => k.category !== 'memory').map((k) => k.rounds.map((r) => [r.gameId, r.level, r.outcome, r.boardSeconds]))));
    expect(JSON.stringify(other(b))).toBe(JSON.stringify(other(a)));
    const memory = (c: typeof a) => c.residents.map((x) => x.days.map((d) => d.categories[0].rounds.map((r) => r.boardSeconds)));
    expect(JSON.stringify(memory(b))).not.toBe(JSON.stringify(memory(a)));
  }, 60_000);
});
