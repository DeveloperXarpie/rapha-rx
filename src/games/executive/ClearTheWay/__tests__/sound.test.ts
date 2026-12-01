import { describe, expect, it } from 'vitest';
import { dragFeel } from '../sound';

describe('dragFeel', () => {
  it('follows the cell the piece is over', () => {
    expect(dragFeel(0, -1, 2, 50)).toEqual({ cell: 0, contact: 0 });
    expect(dragFeel(30, -1, 2, 50).cell).toBe(1);
    expect(dragFeel(-30, -1, 2, 50).cell).toBe(-1);
  });

  it('never leaves the free run, and says which end it is pressed against', () => {
    expect(dragFeel(500, -1, 2, 50)).toEqual({ cell: 2, contact: 1 });
    expect(dragFeel(-500, -1, 2, 50)).toEqual({ cell: -1, contact: -1 });
  });

  it('is not pressed against anything exactly at the end of its run', () => {
    expect(dragFeel(100, -1, 2, 50).contact).toBe(0);
  });

  it('is pressed at once when there is nowhere to go', () => {
    expect(dragFeel(8, 0, 0, 50)).toEqual({ cell: 0, contact: 1 });
    expect(dragFeel(-8, 0, 0, 50)).toEqual({ cell: 0, contact: -1 });
  });
});
