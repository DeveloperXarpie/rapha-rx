import { describe, it, expect } from 'vitest';
import { BAG_PX, LANES, MIN_BAG_GAP_PX, laneAt } from '../geometry';

describe('laneAt', () => {
  it('finds the lane under a point', () => {
    expect(laneAt(103, 1100)).toBe(0);
    expect(laneAt(838, 1100)).toBe(3);
  });
  it('is null above the drop line and off the lanes', () => {
    expect(laneAt(470, 600)).toBeNull();
    expect(laneAt(10, 1100)).toBeNull();
  });
  it('gives the shared edge of two lanes to one lane only', () => {
    expect(laneAt(239.9, 1100)).toBe(0);
    expect(laneAt(240, 1100)).toBe(1);
  });
});

describe('lanes', () => {
  it('holds each bin inside its own band, and no bands overlap', () => {
    LANES.forEach((l, i) => {
      expect(l.x0).toBeLessThan(l.bin);
      expect(l.bin).toBeLessThan(l.x1);
      if (i > 0) expect(l.x0).toBeGreaterThanOrEqual(LANES[i - 1].x1);
    });
  });
  it('asks for at least a Large bag of belt between bags', () =>
    expect(MIN_BAG_GAP_PX).toBeGreaterThan(BAG_PX[3].w));
});
