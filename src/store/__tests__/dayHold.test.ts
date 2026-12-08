import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAppStore } from '../index';
import { freshSession } from '../../lib/sessionLedger';

/** Epoch ms for a wall-clock time in India (UTC+05:30). */
const IST = (y: number, mo: number, d: number, h: number, mi: number) =>
  Date.UTC(y, mo - 1, d, h, mi) - (5 * 60 + 30) * 60_000;

/*
 * The day is held for a whole game visit (owner, 2026-12-08, option A): if midnight
 * passes during a round, its seconds and the rest of that visit count for the day the
 * visit started; the new day begins back on Home or Free Play.
 */
describe('day hold for a game visit', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(IST(2026, 12, 8, 23, 58));
    useAppStore.getState().releaseDay();
    useAppStore.setState({ currentSession: freshSession('2026-12-08') });
  });
  afterEach(() => {
    useAppStore.getState().releaseDay();
    vi.useRealTimers();
  });

  it('keeps the old day past midnight while held', () => {
    useAppStore.getState().holdDay();
    vi.setSystemTime(IST(2026, 12, 9, 0, 1));
    useAppStore.getState().ensureToday();
    useAppStore.getState().creditSecond('market-memory', 'memory');
    const s = useAppStore.getState().currentSession;
    expect(s.date).toBe('2026-12-08');
    expect(s.secondsInCurrentCategory).toBe(1);
  });

  it('starts the new day on release', () => {
    useAppStore.getState().holdDay();
    vi.setSystemTime(IST(2026, 12, 9, 0, 1));
    useAppStore.getState().releaseDay();
    expect(useAppStore.getState().currentSession.date).toBe('2026-12-09');
  });

  it('a visit that starts after midnight starts on the new day', () => {
    vi.setSystemTime(IST(2026, 12, 9, 0, 0));
    useAppStore.getState().holdDay();
    expect(useAppStore.getState().currentSession.date).toBe('2026-12-09');
  });

  it('holding twice is one hold', () => {
    useAppStore.getState().holdDay();
    useAppStore.getState().holdDay();
    vi.setSystemTime(IST(2026, 12, 9, 0, 1));
    useAppStore.getState().releaseDay();
    expect(useAppStore.getState().currentSession.date).toBe('2026-12-09');
  });
});
