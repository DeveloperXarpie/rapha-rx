import { describe, it, expect } from 'vitest';
import { explainOutcome, explainLadder, explainScoreStep, explainNoMove, explainSummary } from '../explain';
import type { RoundRecord } from '../../db';
import {
  stationMasterOutcome, marketMemoryOutcome, spotFocusOutcome, baggageSortOutcome, clearTheWayOutcome, serveGuestsOutcome,
} from '../../roundOutcome';

/** The panel prints the game's own outcome and the numbers behind it. */
describe('explainOutcome', () => {
  it('shows Station Master at its clear line', () => {
    const m = { firstTryCorrect: 6, totalTrains: 8 };
    const text = explainOutcome('train-yard', { ...m, outcome: stationMasterOutcome(m) });
    expect(text).toContain('CLEAR');
    expect(text).toContain('6/8 = 0.75');
    expect(text).toContain('0.75');
  });

  it('shows a Shopping List fail', () => {
    const m = { correct: 3, listLength: 8, wrong: 0 };
    const text = explainOutcome('market-memory', { ...m, outcome: marketMemoryOutcome(m) });
    expect(text).toContain('FAIL');
    expect(text).toContain('3/8 = 0.38 < 0.50');
  });

  it('says a second trip is not graded', () => {
    expect(explainOutcome('market-memory', { correct: 8, listLength: 8, wrong: 0, secondTrip: true, outcome: 'hold' }))
      .toContain('not graded');
  });

  it('names the wrong-tap rule on a Spot Focus fail', () => {
    const m = { differencesFound: 5, totalDifferences: 5, falseTaps: 11, gaveUp: false };
    const outcome = spotFocusOutcome({ found: 5, total: 5, falseTaps: 11, gaveUp: false });
    expect(outcome).toBe('fail');
    const text = explainOutcome('spot-focus', { ...m, outcome });
    expect(text).toContain('FAIL');
    expect(text).toContain('wrong taps 11 > 10');
  });

  it('shows Tiffin Time served share and walkouts', () => {
    const m = { itemsServed: 9, itemsRequested: 10, walkouts: 0 };
    const text = explainOutcome('serve-guests', { ...m, outcome: serveGuestsOutcome(m) });
    expect(text).toContain('CLEAR');
    expect(text).toContain('9/10 = 0.90');
  });

  it('shows a Baggage Sort round that ran out of lives', () => {
    const m = { endedOnLives: true, firstTimeAccuracy: 0.9 };
    expect(explainOutcome('baggage-sort', { ...m, outcome: baggageSortOutcome(m) })).toContain('lives ran out');
  });

  it('shows a Free Me hint as a fail', () => {
    const m = { hintsUsed: 1, resets: 0 };
    const text = explainOutcome('clear-the-way', { ...m, outcome: clearTheWayOutcome(m) });
    expect(text).toContain('FAIL');
    expect(text).toContain('hints 1');
  });

  it('flags an outcome the rule disagrees with', () => {
    expect(explainOutcome('train-yard', { firstTryCorrect: 1, totalTrains: 8, outcome: 'clear' })).toContain('MISMATCH');
  });

  it('says a game without a rule takes the score path', () => {
    expect(explainOutcome('garden-keeper', { completed: true })).toBe('no clear/hold/fail rule; score path');
  });
});

describe('explainLadder', () => {
  it('steps up on a clear', () => expect(explainLadder({ level: 3, failStreak: 1 }, 'clear', { level: 4, failStreak: 0 }, 24)).toContain('3 → 4'));
  it('stays on a hold', () => expect(explainLadder({ level: 3, failStreak: 1 }, 'hold', { level: 3, failStreak: 0 }, 24)).toContain('stays 3'));
  it('counts a first fail', () => expect(explainLadder({ level: 3, failStreak: 0 }, 'fail', { level: 3, failStreak: 1 }, 24)).toContain('fails 1 of 2'));
  it('steps down on a second fail', () => expect(explainLadder({ level: 3, failStreak: 1 }, 'fail', { level: 2, failStreak: 0 }, 24)).toContain('3 → 2'));
  it('stays at the top', () => expect(explainLadder({ level: 24, failStreak: 0 }, 'clear', { level: 24, failStreak: 0 }, 24)).toContain('top'));
});

describe('explainScoreStep', () => {
  it('shows a step up', () => expect(explainScoreStep(0.42, { completed: true, performanceRatio: 0.8 }, 0.485)).toBe('0.420 + 0.05 x (0.5 + 0.80) = 0.485'));
  it('shows a step down', () => expect(explainScoreStep(0.42, { completed: false, performanceRatio: 0 }, 0.34)).toBe('0.420 - 0.08 = 0.340'));
  it('notes the clamp', () => expect(explainScoreStep(0.98, { completed: true, performanceRatio: 1 }, 1)).toContain('capped at 1'));
});

describe('explainNoMove', () => {
  it('names each reason', () => {
    expect(explainNoMove('helped')).toContain('helped');
    expect(explainNoMove('debug')).toContain('level jumper');
    expect(explainNoMove('secondTrip')).toContain('second trip');
    expect(explainNoMove('postcard')).toContain('own ladder');
  });
});

describe('explainSummary', () => {
  const row = (over: Partial<RoundRecord>): RoundRecord => ({
    userId: 'u', date: '2026-12-09', category: 'attention', gameId: 'spot-focus', metrics: {},
    bucket: 'core', endState: 'finished', ...over,
  });

  it('lists each score, the rounds counted and why the rest were left out', () => {
    const text = explainSummary(
      { rings: [{ skill: 'selectiveAttention', score: 20, change: null }], average: 20, headlineKey: 'x' },
      [row({}), row({ helped: true }), row({ endState: 'left' }), row({ bucket: 'extra' }), row({ bucket: 'test' })],
    );
    expect(text).toBe('selectiveAttention 20; average 20; counted 1 of 5 rounds; left out: helped 1, not finished 1, extra 1, level jumper 1');
  });

  it('says when nothing could be scored', () => {
    expect(explainSummary({ rings: [], average: null, headlineKey: null }, [])).toBe('no skill could be scored; counted 0 of 0 rounds');
  });
});
