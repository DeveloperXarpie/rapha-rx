import { describe, expect, it } from 'vitest';
import { STATION_COLOURS } from '../round';
import { SIMILAR_PALETTE, STANDARD_PALETTE, entryFor, paletteFor } from '../palette';

describe('palette', () => {
  it('has one standard entry per station colour, unfiltered', () => {
    expect(STANDARD_PALETTE.map((e) => e.base)).toEqual([...STATION_COLOURS]);
    expect(STANDARD_PALETTE.every((e) => e.filter === '' && e.id === e.base)).toBe(true);
  });

  it('tints four distinct sprites for the similar set, each with its own name', () => {
    expect(new Set(SIMILAR_PALETTE.map((e) => e.base)).size).toBe(4);
    expect(SIMILAR_PALETTE.map((e) => e.id)).toEqual(['brick', 'rust', 'ochre', 'olive']);
    expect(SIMILAR_PALETTE.every((e) => e.filter !== '')).toBe(true);
  });

  it('picks the set by the ladder flag', () => {
    expect(paletteFor(false, 8)).toBe(STANDARD_PALETTE);
    expect(paletteFor(true, 4)).toBe(SIMILAR_PALETTE);
  });

  it('refuses similar colours above four stations', () => {
    expect(() => paletteFor(true, 5)).toThrow(RangeError);
  });

  it('finds the entry for a round colour, and throws for one the set lacks', () => {
    expect(entryFor(SIMILAR_PALETTE, 'yellow').id).toBe('ochre');
    expect(() => entryFor(SIMILAR_PALETTE, 'cyan')).toThrow();
  });
});
