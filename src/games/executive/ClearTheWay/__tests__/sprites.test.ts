import { describe, expect, it } from 'vitest';
import { ARTS, LADDER } from '../../../../lib/ladders/freeMe';
import { clearTheWayOutcome } from '../../../../lib/roundOutcome';
import { puzzlesFor } from '../bank';
import { arrowRect, boardMetrics } from '../geometry';
import { parseLevel } from '../model';
import { orient } from '../orient';
import { SIDES } from '../pick';
import { blockSlab, SKIN, skinFor } from '../skin';
import { artPath, SLABS } from '../sprites';

/** The art that actually exists on disk, listed with Vite's own glob rather than node:fs. */
const ON_DISK = new Set(
  Object.keys(import.meta.glob('/public/freeme-assets/**/*.webp')).map((p) => p.replace('/public', '')),
);

describe.each(ARTS)('the %s art', (art) => {
  it('has every slab, at least two to a shape', () => {
    for (const [shape, variants] of Object.entries(SLABS)) {
      expect(variants.length, shape).toBeGreaterThanOrEqual(2);
      for (const name of variants) expect(ON_DISK.has(artPath(art, name)), name).toBe(true);
    }
  });

  it('has its frame, floor and scene', () => {
    const s = skinFor(art);
    for (const path of [s.backdrop, s.railH, s.railV, s.corner, s.floorCell, SKIN.key, SKIN.exitArrow]) {
      expect(ON_DISK.has(path), path).toBe(true);
    }
  });

  it('dresses every block of its levels, whichever way they face', () => {
    const skin = skinFor(art);
    for (const p of LADDER.filter((row) => row.art === art)) {
      for (const puzzle of puzzlesFor(p.level)) {
        for (const side of SIDES) {
          for (const piece of parseLevel(orient(puzzle, side, false)).pieces) {
            if (!piece.isKey) expect(ON_DISK.has(blockSlab(skin, piece)), `${puzzle.id} ${piece.letter}`).toBe(true);
          }
        }
      }
    }
  });
});

describe('the exit beacon', () => {
  // A 360 px phone's board width, at each size the ladder uses.
  it.each(SIDES.flatMap((side) => [1, 10, 30].map((level) => [side, level] as const)))(
    'stays inside the panel exiting %s at level %i', (side, level) => {
      const board = parseLevel(orient(puzzlesFor(level)[0], side, false));
      const m = boardMetrics(board, 328, 520);
      const a = arrowRect(board.exit, board, m);
      expect(m.panelW).toBeLessThanOrEqual(328);
      expect(a.x).toBeGreaterThanOrEqual(-m.pad);
      expect(a.y).toBeGreaterThanOrEqual(-m.pad);
      expect(a.x + a.size).toBeLessThanOrEqual(m.boardW + m.pad);
      expect(a.y + a.size).toBeLessThanOrEqual(m.boardH + m.pad);
    },
  );
});

describe('the round outcome', () => {
  it('is a clear only with no hint and no restart', () => {
    expect(clearTheWayOutcome({ hintsUsed: 0, resets: 0 })).toBe('clear');
    expect(clearTheWayOutcome({ hintsUsed: 1, resets: 0 })).toBe('fail');
    expect(clearTheWayOutcome({ hintsUsed: 0, resets: 1 })).toBe('fail');
  });
});
