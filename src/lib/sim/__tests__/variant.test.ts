import { describe, expect, it } from 'vitest';
import { BASELINE, loadVariant, paramsFor } from '../variant';
import { ladderParams } from '../../ladders';
import { IDLE_PAUSE_MS } from '../../idleClock';
import { CATEGORY_SESSION_SECONDS } from '../../sessionLedger';

describe('variants', () => {
  it("the baseline is today's app", () => {
    expect(BASELINE).toMatchObject({
      rule: 'baseline', startLevel: 'one', idlePauseMs: IDLE_PAUSE_MS,
      sessionSeconds: CATEGORY_SESSION_SECONDS, variety: 'stay',
    });
  });

  it('fills a partial variant from the baseline', () => {
    const v = loadVariant({ name: 'warm', rule: 'twoUpWarm' });
    expect(v.rule).toBe('twoUpWarm');
    expect(v.idlePauseMs).toBe(IDLE_PAUSE_MS);
  });

  it('rejects bad data, naming where it is', () => {
    expect(() => loadVariant({ name: 'x', rule: 'nope' })).toThrow(/rule/);
    expect(() => loadVariant({ name: 'x', ladderOverrides: { nope: {} } })).toThrow(/ladderOverrides\.nope/);
    expect(() => loadVariant({ name: 'x', ladderOverrides: { 'baggage-sort': { 99: { bagCount: 1 } } } }))
      .toThrow(/baggage-sort\.99/);
    expect(() => loadVariant({ name: 'x', ladderOverrides: { 'baggage-sort': { 3: { bagz: 1 } } } }))
      .toThrow(/bagz/);
    expect(() => loadVariant({ name: 'x', startLevel: 'yesterdayMinus', startLevelDrop: -1 })).toThrow(/startLevelDrop/);
    expect(() => loadVariant({})).toThrow(/name/);
  });

  it('merges an override into that level only', () => {
    const v = loadVariant({ name: 'x', ladderOverrides: { 'baggage-sort': { 3: { bagCount: 10 } } } });
    expect(paramsFor('baggage-sort', 3, v)).toEqual({ ...(ladderParams('baggage-sort', 3) as object), bagCount: 10 });
    expect(paramsFor('baggage-sort', 4, v)).toEqual(ladderParams('baggage-sort', 4));
  });
});

describe('variants: review fixes (I6)', () => {
  it('rejects unknown top-level keys', () => {
    expect(() => loadVariant({ name: 'x', failsToStepDown: 3 })).toThrow(/failsToStepDown/);
    expect(() => loadVariant({ name: 'x', startLevelDorp: 2 })).toThrow(/startLevelDorp/);
  });

  it('rejects values of the wrong type', () => {
    expect(() => loadVariant({ name: 'x', idlePauseMs: '30000' })).toThrow(/idlePauseMs/);
    expect(() => loadVariant({ name: 'x', ladderOverrides: { 'baggage-sort': { 3: { bagCount: 'ten' } } } }))
      .toThrow(/bagCount/);
    expect(() => loadVariant({ name: 'x', ladderOverrides: { 'baggage-sort': { 3: { bagCount: -5 } } } }))
      .toThrow(/bagCount/);
  });
});
