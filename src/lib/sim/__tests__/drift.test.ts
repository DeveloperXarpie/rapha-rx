import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import * as baggage from '../rules/baggageSort';
import * as freeMe from '../rules/freeMe';
import * as tiffin from '../rules/serveGuests';
import * as station from '../rules/stationMaster';
import * as market from '../rules/marketMemory';
import * as spot from '../rules/spotFocus';

/**
 * The simulator copies a few rules that live only in game screens (it never changes the
 * app). These tests fail when the screen's version changes, so the copy cannot drift
 * silently. On a failure: re-check the sim's rules file named in the message, then update it.
 */
const read = (file: string) => readFileSync(resolve(__dirname, '../../../..', file), 'utf8');

function constantIn(file: string, name: string): number {
  const m = read(file).match(new RegExp(`\\b${name}\\s*=\\s*([\\d_.]+)`));
  if (!m) throw new Error(`${name} not found in ${file}`);
  return Number(m[1].replace(/_/g, ''));
}

/** Hash of the source between two anchors, whitespace-normalised. */
function regionHash(file: string, from: string, to: string): string {
  const src = read(file);
  const a = src.indexOf(from);
  const b = src.indexOf(to, a + from.length);
  if (a < 0 || b < 0) throw new Error(`anchors not found in ${file}: "${from}" .. "${to}"`);
  return createHash('sha1').update(src.slice(a, b).replace(/\s+/g, ' ')).digest('hex').slice(0, 12);
}

describe('drift: Baggage Sort screen rules (src/lib/sim/rules/baggageSort.ts)', () => {
  it.each(['END_SOUND_MS', 'END_CARD_MS'] as const)('%s matches the screen', (name) => {
    expect(constantIn(baggage.SOURCE, name)).toBe(baggage[name]);
  });
});

describe('drift: Free Me screen rules (src/lib/sim/rules/freeMe.ts)', () => {
  it.each(['CLEAR_BEAT_MS', 'SWIM_MS'] as const)('%s matches the screen', (name) => {
    expect(constantIn(freeMe.SOURCE, name)).toBe(freeMe[name]);
  });

  it.each(freeMe.REGIONS.map((r) => [r.from, r] as const))('the screen code from "%s" is unchanged', (_, r) => {
    expect(regionHash(freeMe.SOURCE, r.from, r.to), 'Free Me screen changed: re-check src/lib/sim/rules/freeMe.ts and adapters/freeMe.ts, then update the hash')
      .toBe(r.hash);
  });
});

describe('drift: Tiffin Time screen rules (src/lib/sim/rules/serveGuests.ts)', () => {
  it.each(['TICK_MS', 'MAX_DT'] as const)('%s matches the screen', (name) => {
    expect(constantIn(tiffin.SOURCE, name)).toBe(tiffin[name]);
  });

  it.each(tiffin.REGIONS.map((r) => [r.from, r] as const))('the screen code from "%s" is unchanged', (_, r) => {
    expect(regionHash(tiffin.SOURCE, r.from, r.to), 'Tiffin screen changed: re-check src/lib/sim/rules/serveGuests.ts, then update the hash')
      .toBe(r.hash);
  });
});

describe('drift: Station Master screen rules (src/lib/sim/rules/stationMaster.ts)', () => {
  it.each(['ARM_MS', 'ARRIVE_MS', 'RUN_MS', 'FEEDBACK_MS', 'BACK_MS', 'END_SOUND_S'] as const)('%s matches the screen', (name) => {
    expect(constantIn(station.SOURCE, name)).toBe(station[name]);
  });

  it.each(station.REGIONS.map((r) => [r.from, r] as const))('the screen code from "%s" is unchanged', (_, r) => {
    expect(regionHash(station.SOURCE, r.from, r.to), 'Station Master screen changed: re-check src/lib/sim/rules/stationMaster.ts and adapters/stationMaster.ts, then update the hash')
      .toBe(r.hash);
  });
});

describe('drift: Shopping List screen rules (src/lib/sim/rules/marketMemory.ts)', () => {
  it.each(['ARM_MS', 'HINT_MS', 'CARD_IN_S'] as const)('%s matches the screen', (name) => {
    expect(constantIn(market.SOURCE, name)).toBe(market[name]);
  });

  it('BLIND_MS matches the styles', () => {
    expect(constantIn(market.STYLES, 'BLIND_MS')).toBe(market.BLIND_MS);
  });

  it.each(market.REGIONS.map((r) => [r.from, r] as const))('the screen code from "%s" is unchanged', (_, r) => {
    expect(regionHash(market.SOURCE, r.from, r.to), 'Shopping List screen changed: re-check src/lib/sim/rules/marketMemory.ts and adapters/marketMemory.ts, then update the hash')
      .toBe(r.hash);
  });
});

describe('drift: Spot Focus screen rules (src/lib/sim/rules/spotFocus.ts)', () => {
  it.each(['FOUND_MS', 'REVEAL_MS'] as const)('%s matches the screen', (name) => {
    expect(constantIn(spot.SOURCE, name)).toBe(spot[name]);
  });

  it.each(spot.REGIONS.map((r) => [r.from, r] as const))('the screen code from "%s" is unchanged', (_, r) => {
    expect(regionHash(spot.SOURCE, r.from, r.to), 'Spot Focus screen changed: re-check src/lib/sim/rules/spotFocus.ts and adapters/spotFocus.ts, then update the hash')
      .toBe(r.hash);
  });
});
