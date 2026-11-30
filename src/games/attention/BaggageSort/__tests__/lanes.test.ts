import { describe, it, expect } from 'vitest';
import { BAG_PX, BELT_END, BIN_Y, LANE_SCALE, LANE_TOP, type Size } from '../geometry';
import { MAX_CAPACITY, isFull, laneX, stopY } from '../lanes';

const SIZES: Size[] = [0, 1, 2, 3];

describe('stopY', () => {
  it('puts the front bag in the bin and the next at the belt end', () => {
    expect([BIN_Y, BELT_END]).toEqual([1394, 1262]);
    for (const s of SIZES) {
      expect(stopY(0, s)).toBe(BIN_Y);
      expect(stopY(1, s)).toBe(BELT_END);
    }
  });
  it('stacks later bags upward by the bag height', () => {
    for (const s of SIZES) {
      expect(stopY(2, s)).toBeCloseTo(BELT_END - BAG_PX[s].h * LANE_SCALE * 0.85);
      for (let k = 1; k < 4; k++) expect(stopY(k, s)).toBeLessThan(stopY(k - 1, s));
    }
  });
  it('fits a full lane of any size under its sign', () => {
    for (const s of SIZES) expect(stopY(MAX_CAPACITY - 1, s)).toBeGreaterThan(LANE_TOP);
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
