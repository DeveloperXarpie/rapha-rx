import { describe, it, expect } from 'vitest';
import { isScoredRound } from '../scored';
import type { RoundRecord } from '../../db';

const base: RoundRecord = {
  userId: 'u', date: '2026-12-03', category: 'memory', gameId: 'market-memory', at: 1, metrics: {},
};

/**
 * Only a finished round inside the 10 minutes feeds a skill score. Rows from before
 * v6 carry neither field and were all finished core rounds, so they still count.
 */
describe('isScoredRound', () => {
  it('counts a row from before version 6', () => {
    expect(isScoredRound(base)).toBe(true);
  });

  it('counts a finished core round', () => {
    expect(isScoredRound({ ...base, bucket: 'core', endState: 'finished' })).toBe(true);
  });

  it.each([
    ['extra bucket', { bucket: 'extra' as const, endState: 'finished' as const }],
    ['test bucket', { bucket: 'test' as const, endState: 'finished' as const }],
    ['left', { bucket: 'core' as const, endState: 'left' as const }],
    ['interrupted', { bucket: 'core' as const, endState: 'interrupted' as const }],
    ['open', { bucket: 'core' as const, endState: 'open' as const }],
  ])('leaves out a round that is %s', (_name, fields) => {
    expect(isScoredRound({ ...base, ...fields })).toBe(false);
  });
});
