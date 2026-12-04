import { describe, expect, it } from 'vitest';
import { fork, mulberry32 } from '../rng';
import { PROFILES, sampleResident, type ProfileId } from '../profiles';
import { playerFor } from '../player';

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
const residents = (p: ProfileId, n = 1000) => {
  const rng = mulberry32(11);
  return Array.from({ length: n }, (_, i) => sampleResident(p, rng, `${p}-${i}`));
};

describe('profiles', () => {
  it('has Typical and MCI residents plus the two bounding bots', () => {
    expect(Object.keys(PROFILES).sort()).toEqual(['mci', 'perfectBot', 'typical', 'weakBot']);
    expect(PROFILES.typical.share + PROFILES.mci.share).toBeCloseTo(1, 9);
    expect(PROFILES.perfectBot.share).toBe(0);
  });

  it('MCI residents are slower, forget more and confuse more than Typical ones', () => {
    const t = residents('typical');
    const m = residents('mci');
    const med = (rs: typeof t, f: (r: (typeof t)[0]) => number) => median(rs.map(f));
    expect(med(t, (r) => r.traits.memorySpan)).toBeGreaterThan(med(m, (r) => r.traits.memorySpan));
    expect(med(m, (r) => r.traits.motorMs)).toBeGreaterThan(med(t, (r) => r.traits.motorMs));
    expect(med(m, (r) => r.traits.decayPerSecond)).toBeGreaterThan(med(t, (r) => r.traits.decayPerSecond));
    expect(med(m, (r) => r.traits.similarityConfusion)).toBeGreaterThan(med(t, (r) => r.traits.similarityConfusion));
    expect(med(m, (r) => r.traits.reactMs)).toBeGreaterThan(med(t, (r) => r.traits.reactMs));
  });

  it('medians sit on the assumed values (spec section 6)', () => {
    expect(median(residents('typical').map((r) => r.traits.memorySpan))).toBeCloseTo(5, 0);
    expect(median(residents('mci').map((r) => r.traits.memorySpan))).toBeCloseTo(4, 0);
    const motor = median(residents('typical').map((r) => r.traits.motorMs));
    expect(motor).toBeGreaterThan(800);
    expect(motor).toBeLessThan(2500);
  });

  it('residents differ from one another but the same seed gives the same resident', () => {
    const [a, b] = residents('typical', 2);
    expect(a.traits.motorMs).not.toBe(b.traits.motorMs);
    expect(sampleResident('mci', mulberry32(5), 'x')).toEqual(sampleResident('mci', mulberry32(5), 'x'));
  });

  it('bots do not vary', () => {
    expect(sampleResident('perfectBot', mulberry32(1), 'a').traits)
      .toEqual(sampleResident('perfectBot', mulberry32(2), 'b').traits);
  });
});

describe('playerFor', () => {
  const r = sampleResident('typical', mulberry32(3), 'r');
  const ctx = { day: 0, minutesIntoDay: 0, recentFails: 0, roundsPlayed: 5 };
  const medTap = (c: typeof ctx, seed = 1) => {
    const p = playerFor(r, c, fork(seed, 'p'));
    return median(Array.from({ length: 2001 }, () => p.tapMs()));
  };

  it('tires over the day', () => {
    expect(medTap({ ...ctx, minutesIntoDay: 25 })).toBeGreaterThan(medTap(ctx));
  });

  it('slows after fails (frustration)', () => {
    expect(medTap({ ...ctx, recentFails: 3 })).toBeGreaterThan(medTap(ctx));
  });

  it('learns a game fast at first, then levels off', () => {
    const at = (n: number) => playerFor(r, { ...ctx, roundsPlayed: n }, mulberry32(1));
    const m = (n: number) => at(n).sharpness;
    expect(m(10) - m(0)).toBeGreaterThan(m(60) - m(50));
    expect(m(1000) / at(1000).dayFactor).toBeLessThanOrEqual(1 + r.traits.learningGain);
  });

  it('has good and bad days', () => {
    const days = Array.from({ length: 50 }, (_, day) => playerFor(r, { ...ctx, day }, mulberry32(1)).sharpness);
    expect(Math.max(...days) - Math.min(...days)).toBeGreaterThan(0.05);
    expect(playerFor(r, { ...ctx, day: 7 }, mulberry32(1)).sharpness)
      .toBe(playerFor(r, { ...ctx, day: 7 }, mulberry32(99)).sharpness);
  });

  it('is confused only on first play', () => {
    const first = playerFor(r, { ...ctx, roundsPlayed: 0 }, mulberry32(1));
    const later = playerFor(r, { ...ctx, roundsPlayed: 3 }, mulberry32(1));
    expect(first.firstPlay).toBe(true);
    expect(later.confused()).toBe(false);
  });

  it('recall falls with time held and with list length past the span', () => {
    const p = playerFor(r, ctx, mulberry32(1));
    expect(p.recallChance(1, 3, 2, false)).toBeGreaterThan(p.recallChance(1, 3, 30, false));
    expect(p.recallChance(1, 3, 2, false)).toBeGreaterThan(p.recallChance(1, 9, 2, false));
    expect(p.recallChance(1, 3, 2, false)).toBeGreaterThan(p.recallChance(1, 3, 2, true));
  });

  it('the perfect bot always recalls and is instant', () => {
    const bot = sampleResident('perfectBot', mulberry32(1), 'b');
    const p = playerFor(bot, ctx, mulberry32(1));
    expect(p.recallChance(1, 12, 60, true)).toBe(1);
    expect(p.tapMs()).toBeLessThan(5);
  });
});

describe('good and bad days follow the run seed (I7)', () => {
  it('the same resident id under another seed has other days', () => {
    const a = sampleResident('typical', mulberry32(1), 'typical-0');
    // Same traits, other run seed: only the seed may change the days.
    const b = { ...sampleResident('typical', mulberry32(2), 'typical-0'), traits: a.traits };
    const days = (r: typeof a) => Array.from({ length: 5 }, (_, day) =>
      playerFor(r, { day, minutesIntoDay: 0, recentFails: 0, roundsPlayed: 5 }, mulberry32(1)).dayFactor);
    expect(days(a)).not.toEqual(days(b));
    expect(days(a)).toEqual(days(sampleResident('typical', mulberry32(1), 'typical-0')));
  });
});
