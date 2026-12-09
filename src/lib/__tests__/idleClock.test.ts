import { describe, it, expect } from 'vitest';
import { IDLE_PAUSE_MS, boardClockRuns, isIdleSecond } from '../idleClock';

/**
 * A board left untouched stops counting toward the category's ten minutes (owner,
 * 2026-12-03: 30 seconds), except while a game asks the resident to look and not touch.
 */
describe('isIdleSecond', () => {
  it('pauses after 30 seconds without a touch', () => {
    expect(IDLE_PAUSE_MS).toBe(30_000);
    expect(isIdleSecond(30_000, false)).toBe(false);
    expect(isIdleSecond(30_001, false)).toBe(true);
  });

  it('counts a long look while a game is in a study phase', () => {
    expect(isIdleSecond(120_000, true)).toBe(false);
  });

  it('counts a second right after a touch', () => {
    expect(isIdleSecond(0, false)).toBe(false);
  });
});

describe('boardClockRuns', () => {
  it('runs only when the round is not a probe, not paused and not helped', () => {
    expect(boardClockRuns({ debug: false, paused: false, helped: false })).toBe(true);
    expect(boardClockRuns({ debug: false, paused: false, helped: true })).toBe(false);
    expect(boardClockRuns({ debug: true, paused: false, helped: false })).toBe(false);
    expect(boardClockRuns({ debug: false, paused: true, helped: false })).toBe(false);
  });
});
