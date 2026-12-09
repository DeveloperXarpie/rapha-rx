import { describe, it, expect } from 'vitest';
import { BAG_PX, BELT_END, BIN_Y, LANE_PAINT_TOP, LANE_SCALE, type Size } from '../geometry';
import { MAX_CAPACITY, isFull, laneScale, laneX, stopY } from '../lanes';

const SIZES: Size[] = [0, 1, 2, 3];

/** A lane bag's drawn height. */
const drawnH = (s: Size) => BAG_PX[s].h * laneScale(s);

describe('laneScale (QC #22)', () => {
  it('keeps the old lane size wherever a full lane already fits', () => {
    for (const s of [0, 1, 2] as Size[]) expect(laneScale(s)).toBe(LANE_SCALE);
  });
  it('shrinks only the Large bag, and it stays taller than a Medium one', () => {
    expect(laneScale(3)).toBeLessThan(LANE_SCALE);
    expect(drawnH(3)).toBeGreaterThan(drawnH(2));
  });
});

describe('stopY', () => {
  it('puts the front bag in the bin, and the next no lower than the belt end', () => {
    for (const s of SIZES) {
      expect(stopY(0, s)).toBe(BIN_Y);
      expect(stopY(1, s)).toBeLessThanOrEqual(BELT_END);
    }
    expect(stopY(1, 0)).toBe(BELT_END);
  });
  it('never lets two bags in a lane overlap (QC #22)', () => {
    for (const s of SIZES) {
      for (let k = 1; k < MAX_CAPACITY; k++) {
        // The bag in front's top is at or below the next bag's wheels.
        expect(stopY(k - 1, s) - drawnH(s), `size ${s}, bag ${k}`).toBeGreaterThanOrEqual(stopY(k, s) - 0.001);
      }
    }
  });
  it('fits a full lane of any size under its sign', () => {
    for (const s of SIZES) {
      expect(stopY(MAX_CAPACITY - 1, s) - drawnH(s), `size ${s}`).toBeGreaterThanOrEqual(LANE_PAINT_TOP - 0.001);
    }
  });
});

describe('laneX', () => {
  it('follows the slanted lane, then the bin', () => {
    expect(laneX(0, 912)).toBeCloseTo((60 + 205) / 2);
    expect(laneX(0, BELT_END)).toBeCloseTo((45 + 182) / 2);
    expect(laneX(0, BIN_Y)).toBe(103);
  });
});

describe('isFull', () => {
  it('is full at capacity', () => {
    expect(isFull([1, 2], 2)).toBe(true);
    expect(isFull([1], 2)).toBe(false);
  });
});
