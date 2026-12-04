import { describe, expect, it } from 'vitest';
import { aggregate } from '../metrics';
import { flags, TARGETS } from '../targets';
import { renderReport, toCsv } from '../report';
import { BASELINE } from '../variant';
import { mulberry32 } from '../rng';
import { sampleResident } from '../profiles';
import type { CohortResult, CategoryResult, SimRoundRecord } from '../session';
import type { RoundOutcome } from '../../roundOutcome';

function round(day: number, index: number, outcome: RoundOutcome, level: number, levelAfter: number, extra: Partial<SimRoundRecord> = {}): SimRoundRecord {
  return {
    gameId: 'baggage-sort', level, outcome, metrics: {}, boardSeconds: 100, studySeconds: 0, idleSeconds: 0,
    fixedSeconds: 0, actions: 5, gaveUp: false, timedOut: false, nearMiss: false,
    day, category: 'attention', index, levelAfter, secondTrip: false, creditedSoFar: index * 100, ...extra,
  };
}

function cat(rounds: SimRoundRecord[]): CategoryResult {
  return {
    category: 'attention', rounds, creditedSeconds: rounds.length * 100, wallSeconds: rounds.length * 100,
    overrunSeconds: Math.max(0, rounds.length * 100 - 600), completed: rounds.length * 100 >= 600, leaves: 0, quit: false,
  };
}

/** One Typical resident, two days of Attention (Baggage Sort only). */
function cohort(): CohortResult {
  const resident = sampleResident('typical', mulberry32(1), 'typical-0');
  const day0 = [
    round(0, 1, 'clear', 1, 2), round(0, 2, 'clear', 2, 3), round(0, 3, 'fail', 3, 3),
    round(0, 4, 'fail', 3, 2), round(0, 5, 'fail', 2, 2), round(0, 6, 'hold', 2, 2, { nearMiss: true }),
  ];
  const day1 = [
    round(1, 1, 'clear', 1, 2), round(1, 2, 'clear', 2, 3), round(1, 3, 'clear', 3, 4),
    round(1, 4, 'clear', 4, 5), round(1, 5, 'hold', 5, 5), round(1, 6, 'clear', 5, 6),
    round(1, 7, 'fail', 6, 6, { timedOut: true }),
  ];
  return {
    meta: { seed: 1, days: 2, residentsPerProfile: 1, variant: BASELINE, ladderVersion: '0.5', fatigue: true },
    residents: [{ resident, days: [{ day: 0, categories: [cat(day0)], quit: false }, { day: 1, categories: [cat(day1)], quit: false }] }],
  };
}

describe('aggregate', () => {
  const m = aggregate(cohort());
  const g = m.games.find((x) => x.gameId === 'baggage-sort' && x.profile === 'typical')!;
  const c = m.categories.find((x) => x.category === 'attention' && x.profile === 'typical')!;

  it('rates exclude rounds stopped at the cap, and count them apart', () => {
    expect(g.rounds).toBe(12);
    expect(g.clearRate).toBeCloseTo(7 / 12, 9);
    expect(g.clearOrHoldRate).toBeCloseTo(9 / 12, 9);
    expect(g.timedOutRate).toBeCloseTo(1 / 13, 9);
    expect(g.nearMissRate).toBeCloseTo(1 / 12, 9);
  });

  it('counts runs of three fails and the daily peak', () => {
    expect(g.failRuns3Per100).toBeCloseTo(100 / 12, 9);
    expect(g.peakLevelMedian).toBe(4.5); // day 0 peak 3, day 1 peak 6
    expect(g.newBestShare).toBe(1); // day 1 beat day 0
  });

  it('reports how a session feels', () => {
    expect(c.sessions).toBe(2);
    expect(c.roundsPerSessionMedian).toBe(6.5);
    expect(c.firstRoundClearShare).toBe(1);
    expect(c.endsOnClearShare).toBe(0); // a hold, then a fail
    expect(c.longestFailRunMedian).toBe(1.5); // 3 and 0: a round stopped at the cap is not a fail run
    expect(c.dropsPerSession).toBe(0.5);
    expect(c.sessionsWithClearShare).toBe(1);
    expect(c.clearByPosition[0]).toBe(1);
  });

  it('gives a sample strip of each session', () => {
    expect(m.strips.find((s) => s.profile === 'typical')!.strips[0]).toBe('C C F F F H');
  });
});

describe('flags and report', () => {
  const m = aggregate(cohort());

  it('flags a fail-heavy game against the targets', () => {
    const f = flags(m);
    expect(f.some((x) => x.gameId === 'baggage-sort' && x.rule === 'failRuns3Per100')).toBe(true);
    expect(TARGETS.failRuns3Per100Max['baggage-sort']).toBeLessThan(TARGETS.failRuns3Per100Max.default);
  });

  it('labels flags assumption-driven unless the perfect bot breaks the rule too', () => {
    for (const f of flags(m)) expect(f.kind).toBe('assumption');
  });

  it('renders a report with its header, assumptions, no NaN and no em dash', () => {
    const md = renderReport(m, flags(m), cohort().meta, '1.48.0');
    expect(md.startsWith('# ')).toBe(true);
    expect(md).toMatch(/\*\*Date\*\*: \d{4}-\d{2}-\d{2}/);
    expect(md).toContain('**Content Type**: Simulation report');
    expect(md).toContain('uncalibrated');
    expect(md).toContain('1.48.0');
    expect(md).not.toMatch(/NaN|undefined/);
    expect(md).not.toContain('—');
  });

  it('diffs two variants', () => {
    const md = renderReport(m, [], cohort().meta, '1.48.0', { name: 'baseline', metrics: m, flags: flags(m) });
    expect(md).toContain('Cleared');
  });

  it('writes one CSV row per round and per session', () => {
    const csv = toCsv(cohort());
    expect(csv.rounds.trim().split('\n')).toHaveLength(1 + 13);
    expect(csv.sessions.trim().split('\n')).toHaveLength(1 + 2);
  });
});

describe('flag kinds (round time)', () => {
  const stats = (profile: 'typical' | 'perfectBot', medianRoundS: number) => ({
    gameId: 'spot-focus', profile, rounds: 10, clearRate: 0.8, clearOrHoldRate: 0.8, feltSuccessRate: 0.8, nearMissRate: 0,
    gaveUpRate: 0, timedOutRate: 0, idleShare: 0, medianRoundS, p90RoundS: medianRoundS, failRuns3Per100: 0,
    peakLevelMedian: 3, newBestShare: 0, ladderShare: 1, byLevel: [],
  });

  it('rounds too short is never structural: the instant bot is always faster than residents', () => {
    const f = flags({ games: [stats('typical', 27), stats('perfectBot', 2)], categories: [], strips: [] });
    expect(f.find((x) => x.rule === 'medianRoundS')!.kind).toBe('assumption');
  });

  it('rounds too long are structural when even the bot takes too long', () => {
    const f = flags({ games: [stats('typical', 400), stats('perfectBot', 200)], categories: [], strips: [] });
    expect(f.find((x) => x.rule === 'medianRoundS')!.kind).toBe('structural');
  });
});
