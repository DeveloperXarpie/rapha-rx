import { describe, expect, it } from 'vitest';
import { createInitialState, spoilProgress, tapDish, tick, type GameState } from '../model';
import { tiffinEvents } from '../sound';

const spoiling = (s: GameState, i: number) => spoilProgress(s, s.dishes[i]) > 0;
const heard = (a: GameState, b: GameState, warnings = true) =>
  tiffinEvents(a, b, warnings, spoiling).map((e) => e.cue);
const step = (s: GameState, dt = 0.1) => tick(s, dt, 1, () => 0.5);
const WARNINGS = ['ready', 'spoiling', 'impatient'];

/** A round with one dish tapped whenever `tap` says so, and every cue it makes. */
function play(tap: (s: GameState) => number | null, warnings: boolean) {
  let s = createInitialState(() => 0.5);
  const cues: string[] = [];
  for (let i = 0; i < 6000 && !s.done; i++) {
    const dish = tap(s);
    if (dish !== null) {
      const next = tapDish(s, dish);
      cues.push(...heard(s, next, warnings));
      s = next;
    }
    const next = step(s);
    cues.push(...heard(s, next, warnings));
    s = next;
  }
  return { s, cues, count: (c: string) => cues.filter((x) => x === c).length };
}

describe('tiffinEvents', () => {
  it('is silent when nothing changed', () => {
    const s = createInitialState(() => 0.5);
    expect(heard(s, s)).toEqual([]);
    expect(heard(s, { ...s, t: 1 })).toEqual([]);
  });

  it('hears every guest arrive and leave, and every walkout, when nobody cooks', () => {
    const { s, count } = play(() => null, true);
    expect(s.done).toBe(true);
    expect(count('guest') + count('guestHurry')).toBe(s.config.totalGuests);
    expect(count('leave')).toBe(s.config.totalGuests);
    expect(count('walkout')).toBe(s.walkouts);
    expect(count('impatient')).toBe(s.walkouts);
  });

  it('hears cooking, serving and finished orders', () => {
    const wanted = (s: GameState) => {
      const i = s.dishes.findIndex((d) => (d.state === 'idle' || d.state === 'ready')
        && s.seats.some((g) => g?.phase === 'wait' && g.items.some((it) => !it.served && it.dishId === d.id)));
      return i < 0 ? null : i;
    };
    const { s, count } = play(wanted, false);
    expect(s.itemsServed).toBeGreaterThan(0);
    expect(count('serve')).toBe(s.itemsServed);
    expect(count('orderDone')).toBe(s.guestsFullyServed);
    expect(count('cook')).toBeGreaterThanOrEqual(s.itemsServed);
  });

  it('hears a dish nobody ordered refused, burn and be thrown away', () => {
    let s = createInitialState(() => 0.5);
    s = { ...s, seats: s.seats.map(() => null), nextSpawn: s.nextSpawn.map(() => Infinity) };
    const cues: string[] = [];
    const go = (next: GameState) => { cues.push(...heard(s, next)); s = next; };
    go(tapDish(s, 0));
    while (s.dishes[0].state === 'cooking') go(step(s));
    go(tapDish(s, 0));
    while (s.dishes[0].state === 'ready') go(step(s));
    go(tapDish(s, 0));
    expect(cues).toEqual(['cook', 'ready', 'refuse', 'spoiling', 'burnt', 'dispose']);
  });

  it('gives no warning while the decision is off', () => {
    const { cues } = play((s) => (s.t < 1 ? 0 : null), false);
    expect(cues.filter((c) => WARNINGS.includes(c))).toEqual([]);
  });
});
