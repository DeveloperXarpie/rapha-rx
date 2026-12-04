import { describe, expect, it } from 'vitest';
import { sensitivity } from '../sensitivity';
import { renderPredictions } from '../report';
import { runCohort } from '../session';
import { BASELINE } from '../variant';

describe('sensitivity sweep', () => {
  it('lists, per trait and direction, the flags that appear or clear', () => {
    const base = { seed: 1, days: 1, residentsPerProfile: 1, variant: BASELINE, profiles: ['typical'] as const };
    const rows = sensitivity(base, ['memorySpan'], 0.3);
    expect(rows.map((r) => [r.trait, r.factor])).toEqual([['memorySpan', 0.7], ['memorySpan', 1.3]]);
    for (const r of rows) {
      expect(Array.isArray(r.appeared)).toBe(true);
      expect(Array.isArray(r.cleared)).toBe(true);
    }
    expect(sensitivity(base, ['memorySpan'], 0.3)).toEqual(rows);
  }, 60_000);
});

describe('pilot predictions', () => {
  it('writes one row per game and profile with blank pilot columns', () => {
    const c = runCohort({ seed: 2, days: 1, residentsPerProfile: 6, variant: BASELINE, profiles: ['typical', 'mci'] });
    const md = renderPredictions(c, '1.48.0');
    expect(md).toContain('**Content Type**: Predictions');
    for (const name of ['Shopping List', 'Station Master', 'Spot Focus', 'Baggage Sort', 'Tiffin Time', 'Free Me']) {
      expect(md).toContain(name);
    }
    expect(md).not.toMatch(/NaN|undefined|—/);
  }, 60_000);
});
