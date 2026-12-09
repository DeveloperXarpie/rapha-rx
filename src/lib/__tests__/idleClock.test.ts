import { describe, it, expect } from 'vitest';
import { IDLE_PAUSE_MS, IdleTimer, boardClockRuns, isIdleSecond } from '../idleClock';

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

describe('IdleTimer (QC bug 1)', () => {
  it('is idle 30 s after the last touch', () => {
    const t = new IdleTimer(); t.touch(0);
    expect(t.isIdle(30_000)).toBe(false);
    expect(t.isIdle(30_001)).toBe(true);
    t.touch(40_000);
    expect(t.isIdle(50_000)).toBe(false);
  });

  it('is never idle in a study phase, and the 30 s start again when it ends', () => {
    const t = new IdleTimer(); t.touch(0);
    t.setStudying(true, 1_000);
    expect(t.isIdle(45_000)).toBe(false);
    t.setStudying(false, 45_000);
    expect(t.isIdle(60_000)).toBe(false); // was idle here before: 60 s since the last touch
    expect(t.isIdle(75_001)).toBe(true);
  });

  it('starts the 30 s again when a pause ends', () => {
    const t = new IdleTimer(); t.touch(0);
    t.resume(100_000); // the exit dialog was open for 100 s
    expect(t.isIdle(110_000)).toBe(false);
    expect(t.isIdle(130_001)).toBe(true);
  });

  it('a study phase that is reported again does not restart the 30 s', () => {
    const t = new IdleTimer(); t.touch(0);
    t.setStudying(false, 20_000);
    expect(t.isIdle(30_001)).toBe(true);
  });
});
