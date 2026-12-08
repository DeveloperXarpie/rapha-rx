import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { appDb, getDifficultyState } from '../../db';
import { advanceLadder, getTodayLevel } from '../store';

describe('ladder store', () => {
  beforeEach(async () => { await appDb.difficultyState.clear(); });

  // Dates far from the real today, so the test cannot pass by reading the clock.
  it('a clear after midnight moves the start day, not the new day', async () => {
    await advanceLadder('u1', 'spot-focus', 'clear', 24, '2020-01-01');
    expect((await getDifficultyState('u1', 'spot-focus', '2020-01-01'))?.level).toBe(2);
    expect(await getDifficultyState('u1', 'spot-focus', '2020-01-02')).toBeUndefined();
  });

  it('the next round of a held visit reads the visit day, not the clock', async () => {
    await advanceLadder('u1', 'spot-focus', 'clear', 24, '2020-01-01');
    expect(await getTodayLevel('u1', 'spot-focus', '2020-01-01')).toBe(2);
  });
});
