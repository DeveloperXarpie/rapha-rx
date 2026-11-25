import { describe, expect, it } from 'vitest';
import { createScheduler, type Clock } from '../scheduler';

/** A manual clock: `advance` fires whatever falls due, in order. */
function fakeClock() {
  let t = 0;
  let seq = 0;
  const timers = new Map<number, { at: number; fn: () => void }>();
  const clock: Clock = {
    now: () => t,
    set: (fn, ms) => { timers.set(++seq, { at: t + ms, fn }); return seq; },
    clear: (id) => { timers.delete(id); },
  };
  function advance(ms: number) {
    const end = t + ms;
    for (;;) {
      const due = [...timers.entries()].filter(([, v]) => v.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      timers.delete(due[0]);
      t = due[1].at;
      due[1].fn();
    }
    t = end;
  }
  return { clock, advance, live: () => timers.size };
}

describe('scheduler', () => {
  it('runs a timer after its delay', () => {
    const { clock, advance } = fakeClock();
    const s = createScheduler(clock);
    let ran = 0;
    s.later(() => { ran++; }, 100);
    advance(99);
    expect(ran).toBe(0);
    advance(1);
    expect(ran).toBe(1);
  });

  it('cancels one timer', () => {
    const { clock, advance } = fakeClock();
    const s = createScheduler(clock);
    let ran = 0;
    const cancel = s.later(() => { ran++; }, 100);
    cancel();
    advance(200);
    expect(ran).toBe(0);
  });

  it('holds the remaining time while paused', () => {
    const { clock, advance } = fakeClock();
    const s = createScheduler(clock);
    let ran = 0;
    s.later(() => { ran++; }, 100);
    advance(40);
    s.pause();
    advance(1000);
    expect(ran).toBe(0);
    s.resume();
    advance(59);
    expect(ran).toBe(0);
    advance(1);
    expect(ran).toBe(1);
  });

  it('defers a timer set while paused until resume', () => {
    const { clock, advance } = fakeClock();
    const s = createScheduler(clock);
    let ran = 0;
    s.pause();
    s.later(() => { ran++; }, 10);
    advance(100);
    expect(ran).toBe(0);
    s.resume();
    advance(10);
    expect(ran).toBe(1);
  });

  it('cancels everything, paused or not', () => {
    const { clock, advance, live } = fakeClock();
    const s = createScheduler(clock);
    let ran = 0;
    s.later(() => { ran++; }, 10);
    s.later(() => { ran++; }, 20);
    s.cancelAll();
    expect(live()).toBe(0);
    s.resume();
    advance(100);
    expect(ran).toBe(0);
  });

  it('lets a timer schedule the next one', () => {
    const { clock, advance } = fakeClock();
    const s = createScheduler(clock);
    const seen: number[] = [];
    s.later(() => { seen.push(1); s.later(() => seen.push(2), 50); }, 50);
    advance(100);
    expect(seen).toEqual([1, 2]);
  });
});
