import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  setDecisionLogEnabled, logDecision, getDecisions, clearDecisions, subscribeDecisions, decisionsAsText,
  setLive, getLive, subscribeLive, DECISION_LOG_KEY, MAX_DECISIONS,
} from '../decisionLog';

/** A Storage stand-in: node has no sessionStorage. */
function fakeStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, v); },
    removeItem: (k: string) => { m.delete(k); },
    map: m,
  };
}

beforeEach(() => {
  setDecisionLogEnabled(true, fakeStorage());
  clearDecisions();
  setDecisionLogEnabled(false);
});

describe('decision log', () => {
  it('does nothing when disabled', () => {
    const s = fakeStorage();
    setDecisionLogEnabled(false, s);
    logDecision('round', 'x', 1000);
    expect(getDecisions()).toEqual([]);
    expect(s.map.size).toBe(0);
  });

  it('keeps newest first and caps at 200', () => {
    setDecisionLogEnabled(true, fakeStorage());
    for (let i = 1; i <= 205; i++) logDecision('clock', `n${i}`, i);
    expect(MAX_DECISIONS).toBe(200);
    expect(getDecisions()).toHaveLength(200);
    expect(getDecisions()[0].text).toBe('n205');
    expect(getDecisions()[199].text).toBe('n6');
  });

  it('reloads from storage', () => {
    const s = fakeStorage();
    s.setItem(DECISION_LOG_KEY, JSON.stringify([{ at: 2, kind: 'ladder', text: 'b' }, { at: 1, kind: 'ladder', text: 'a' }]));
    setDecisionLogEnabled(true, s);
    expect(getDecisions().map((d) => d.text)).toEqual(['b', 'a']);
  });

  it('saves each entry to storage', () => {
    const s = fakeStorage();
    setDecisionLogEnabled(true, s);
    logDecision('ladder', 'a', 1);
    expect(JSON.parse(s.map.get(DECISION_LOG_KEY)!)).toEqual([{ at: 1, kind: 'ladder', text: 'a' }]);
  });

  it('clear empties the log and storage', () => {
    const s = fakeStorage();
    setDecisionLogEnabled(true, s);
    logDecision('day', 'a', 1);
    clearDecisions();
    expect(getDecisions()).toEqual([]);
    expect(s.map.has(DECISION_LOG_KEY)).toBe(false);
  });

  it('notifies subscribers', () => {
    setDecisionLogEnabled(true, fakeStorage());
    let n = 0;
    const off = subscribeDecisions(() => { n++; });
    logDecision('help', 'a', 1);
    off();
    logDecision('help', 'b', 2);
    expect(n).toBe(1);
  });

  it('writes one line per entry, oldest last', () => {
    const at = new Date(2026, 11, 9, 10, 42, 7).getTime();
    expect(decisionsAsText([{ at, kind: 'round', text: 'FAIL' }])).toBe('10:42:07 round: FAIL');
  });
});

describe('live state', () => {
  it('notifies only on change', () => {
    setDecisionLogEnabled(true, fakeStorage());
    let n = 0;
    const off = subscribeLive(() => { n++; });
    setLive({ seconds: 5, clock: 'counting' });
    setLive({ seconds: 5, clock: 'counting' });
    setLive({ seconds: 6 });
    off();
    expect(n).toBe(2);
    expect(getLive()).toMatchObject({ seconds: 6, clock: 'counting' });
  });

  it('stays empty when disabled', () => {
    setLive({ seconds: 9 });
    expect(getLive().seconds).toBeUndefined();
  });
});

describe('before dev mode is known', () => {
  it('keeps early lines when the log is turned on', async () => {
    vi.resetModules();
    const fresh = await import('../decisionLog');
    fresh.logDecision('day', 'restored yesterday', 1);
    fresh.setDecisionLogEnabled(true, fakeStorage());
    expect(fresh.getDecisions().map((d) => d.text)).toEqual(['restored yesterday']);
  });

  it('drops early lines when the log is turned off', async () => {
    vi.resetModules();
    const fresh = await import('../decisionLog');
    fresh.logDecision('day', 'restored yesterday', 1);
    fresh.setDecisionLogEnabled(false, fakeStorage());
    fresh.setDecisionLogEnabled(true, fakeStorage());
    expect(fresh.getDecisions()).toEqual([]);
  });
});
