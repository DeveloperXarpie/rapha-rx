import { describe, it, expect } from 'vitest';
import { appDate, dayBefore, todayISO, daysBetweenISO, isoDaysAgo } from '../../dates';

/** Epoch ms for a wall-clock time in India (UTC+05:30), independent of the machine's zone. */
const IST = (y: number, mo: number, d: number, h: number, mi: number, s = 0) =>
  Date.UTC(y, mo - 1, d, h, mi, s) - (5 * 60 + 30) * 60_000;

describe('dates', () => {
  it('appDate is the India-time date', () => {
    expect(appDate(IST(2026, 12, 8, 23, 59, 59))).toBe('2026-12-08');
    expect(appDate(IST(2026, 12, 9, 0, 0, 0))).toBe('2026-12-09');
  });
  it('appDate does not change at the old 05:30 IST boundary', () => {
    expect(appDate(IST(2026, 12, 9, 5, 29))).toBe('2026-12-09');
    expect(appDate(IST(2026, 12, 9, 5, 31))).toBe('2026-12-09');
  });
  it('appDate crosses months and years', () => {
    expect(appDate(IST(2027, 1, 1, 0, 0))).toBe('2027-01-01');
    expect(appDate(IST(2026, 12, 31, 23, 59))).toBe('2026-12-31');
  });
  it('todayISO is appDate of now', () => {
    expect(todayISO()).toBe(appDate(Date.now()));
  });
  it('daysBetweenISO computes calendar-day difference', () => {
    expect(daysBetweenISO('2026-07-24', '2026-07-31')).toBe(7);
    expect(daysBetweenISO('2026-07-31', '2026-07-24')).toBe(-7);
  });
  it('isoDaysAgo returns an earlier ISO date', () => {
    expect(daysBetweenISO(isoDaysAgo(30), todayISO())).toBe(30);
  });
  it('dayBefore steps back one calendar day', () => {
    expect(dayBefore('2027-01-01')).toBe('2026-12-31');
    expect(dayBefore('2026-03-01')).toBe('2026-02-28');
  });
});
