import { describe, it, expect } from 'vitest';
import {
  levelToScore, parseDebugLevel, debugLevelFor, DEBUG_LEVEL_PARAM, MAX_DEBUG_LEVEL, MAX_SCORE_LEVEL,
  debugAllowed,
} from '../debugLevels';
import { scoreToLevel } from '../dynamicDifficulty';

/**
 * The debug jumper picks a level; every game downstream reads a 0.0-1.0
 * difficulty score. `levelToScore` is the only bridge between the two, so it is
 * only correct insofar as it round-trips through `scoreToLevel`.
 *
 * That round-trip is the test that earns its keep: `scoreToLevel` is
 * `Math.ceil(score * 10)`, and anyone retuning that formula without this file
 * would silently land the jumper one band off - "level 7" quietly serving
 * level 6 - which is invisible by eye and ruins every test done through it.
 */

describe('levelToScore', () => {
  it('round-trips through scoreToLevel for every level', () => {
    for (let level = 1; level <= MAX_SCORE_LEVEL; level++) {
      expect(scoreToLevel(levelToScore(level))).toBe(level);
    }
  });

  it('stays inside the 0..1 range the difficulty system expects', () => {
    for (let level = 1; level <= MAX_SCORE_LEVEL; level++) {
      const score = levelToScore(level);
      expect(score).toBeGreaterThan(0);
      expect(score).toBeLessThan(1);
    }
  });

  it('lands mid-band, not on the boundary', () => {
    // A boundary value is one floating-point nudge away from the wrong band.
    expect(levelToScore(7)).toBeCloseTo(0.65, 10);
  });
});

describe('parseDebugLevel', () => {
  it('accepts every level in range', () => {
    for (let level = 1; level <= MAX_DEBUG_LEVEL; level++) {
      expect(parseDebugLevel(String(level))).toBe(level);
    }
  });

  it('returns null when the param is absent', () => {
    expect(parseDebugLevel(null)).toBeNull();
  });

  /*
   * Everything below must return null rather than throw or clamp. This param
   * ships to production behind the tap-unlock, so a mistyped or hand-edited URL
   * has to fall back to the resident's real difficulty, never to a guess.
   */
  it.each([
    ['empty', ''],
    ['whitespace', '   '],
    ['zero', '0'],
    ['negative', '-1'],
    ['above the ceiling', '31'],
    ['fractional', '3.5'],
    ['not a number', 'abc'],
    ['number with suffix', '7abc'],
    ['infinity', 'Infinity'],
  ])('returns null for %s', (_label, raw) => {
    expect(parseDebugLevel(raw)).toBeNull();
  });
});

describe('DEBUG_LEVEL_PARAM', () => {
  it('is the query key the router and the picker both agree on', () => {
    expect(DEBUG_LEVEL_PARAM).toBe('debugLevel');
  });
});

describe('ladder games in the jumper (plan 3a)', () => {
  it('reaches the top of the longest ladder', () => {
    expect(MAX_DEBUG_LEVEL).toBe(30);
    expect(parseDebugLevel('24')).toBe(24);
  });
  it('clamps a level to the game: its ladder, or the ten score bands', () => {
    expect(debugLevelFor('spot-focus', 30)).toBe(24);
    expect(debugLevelFor('serve-guests', 30)).toBe(30);
    expect(debugLevelFor('train-yard', 30)).toBe(24);
    expect(debugLevelFor('train-yard', 4)).toBe(4);
    expect(debugLevelFor('baggage-sort', 40)).toBe(28);
  });
});

describe('debugAllowed', () => {
  const profile = (testProfile?: boolean) => ({ testProfile }) as Parameters<typeof debugAllowed>[0];

  it('allows the level jumper on a test profile in a live build', () => {
    expect(debugAllowed(profile(true), false)).toBe(true);
  });
  it('refuses it on a resident profile in a live build', () => {
    expect(debugAllowed(profile(false), false)).toBe(false);
    expect(debugAllowed(profile(undefined), false)).toBe(false);
    expect(debugAllowed(null, false)).toBe(false);
  });
  it('allows it to anyone in npm run dev', () => {
    expect(debugAllowed(null, true)).toBe(true);
  });
});
