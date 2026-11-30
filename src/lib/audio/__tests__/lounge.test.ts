import { describe, it, expect } from 'vitest';
import { LOUNGE_BPM, SONG, VIBE_SCALE, loungeBar } from '../lounge';

function seeded(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const bars = Array.from({ length: 40 }, (_, bar) => ({ bar, notes: loungeBar(bar, seeded(bar + 1)) }));

describe('loungeBar', () => {
  it('is deterministic for a seeded rng', () => {
    expect(LOUNGE_BPM).toBe(84);
    expect(loungeBar(3, seeded(9))).toEqual(loungeBar(3, seeded(9)));
  });

  it('loops the eight-bar song', () =>
    expect(SONG.map(([root]) => root)).toEqual([48, 45, 50, 43, 52, 45, 50, 43]));

  it('keeps every bass note at the bar root or fifth', () => {
    for (const { bar, notes } of bars) {
      const root = SONG[bar % 8][0];
      const bass = notes.filter((n) => n.voice === 'bass');
      expect(bass.map((n) => [n.beat, n.midi[0]])).toEqual([[0, root], [2, root + 7]]);
    }
  });

  it('puts the electric piano on beats 0 and 2.5, on the bar chord', () => {
    for (const { bar, notes } of bars) {
      const piano = notes.filter((n) => n.voice === 'epiano');
      expect(piano.map((n) => n.beat)).toEqual([0, 2.5]);
      for (const n of piano) expect(n.midi).toEqual(SONG[bar % 8][1]);
    }
  });

  it('swings eight brush strokes', () => {
    const brush = bars[0].notes.filter((n) => n.voice === 'brush');
    expect(brush.map((n) => n.beat)).toEqual([0, 0.58, 1, 1.58, 2, 2.58, 3, 3.58]);
  });

  it('walks the vibraphone stepwise on the scale from the note before', () => {
    let heard = 0;
    for (const { bar } of bars) {
      let last = 72;
      for (const n of loungeBar(bar, seeded(bar + 1), last).filter((x) => x.voice === 'vibe')) {
        heard++;
        expect(VIBE_SCALE).toContain(n.midi[0]);
        expect(Math.abs(VIBE_SCALE.indexOf(n.midi[0]) - VIBE_SCALE.indexOf(last))).toBeLessThanOrEqual(2);
        last = n.midi[0];
      }
    }
    expect(heard).toBeGreaterThan(10);
  });
});
