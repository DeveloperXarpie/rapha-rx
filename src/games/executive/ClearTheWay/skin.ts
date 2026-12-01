/**
 * The theme layer: how each of the six art styles dresses the board.
 *
 * Everything here is named for its role on the board, not for what it depicts. `model.ts`
 * and `solver.ts` have no idea a fish is involved, and no style changes a rule, a size or
 * a timing.
 */

import type { CSSProperties } from 'react';
import type { FreeMeArt } from '../../../lib/ladders/freeMe';
import type { Corner } from './geometry';
import type { ExitSide, Piece } from './model';
import { artPath, EXIT_ARROW, FISH, SLABS, type SlabShape } from './sprites';

/** What every style shares. */
export const SKIN = {
  /** The gap's beacon, and the light round it. */
  exitGlow: '#6ee7ff',
  exitArrow: EXIT_ARROW,

  /** The wake the key leaves behind on its auto-swim out. */
  bubbleFill: 'rgba(206,244,255,0.55)',
  bubbleEdge: 'rgba(255,255,255,0.75)',

  /**
   * The key piece: the thing being freed. It wears no slab - the fish swims in its cells
   * rather than being carried by a block - so only the fish is drawn.
   */
  key: FISH,
} as const;

interface StyleSpec {
  /** Under the floor tile, so a fractional last row is floor rather than nothing. */
  floorFill: string;
  /** Rail tile length over its thickness, so it repeats at the scale it was painted. */
  railRatio: { h: number; v: number };
  /** Corner ornament over rail thickness. */
  cornerRatio: number;
}

/** The ratios are the ones `npm run freeme:assets` prints. */
const STYLE_SPECS: Record<FreeMeArt, StyleSpec> = {
  stone:       { floorFill: '#0f5560', railRatio: { h: 223 / 56, v: 400 / 49 }, cornerRatio: 2.4 },
  toy:         { floorFill: '#04285c', railRatio: { h: 297 / 55, v: 276 / 53 }, cornerRatio: 2.3 },
  castle:      { floorFill: '#05224a', railRatio: { h: 291 / 53, v: 380 / 53 }, cornerRatio: 2.4 },
  watercolour: { floorFill: '#10335e', railRatio: { h: 320 / 54, v: 300 / 44 }, cornerRatio: 2.3 },
  wreck:       { floorFill: '#4fd8dc', railRatio: { h: 260 / 44, v: 225 / 42 }, cornerRatio: 1.8 },
  neon:        { floorFill: '#f6d98a', railRatio: { h: 455 / 46, v: 357 / 36 }, cornerRatio: 2.4 },
};

export interface Skin extends StyleSpec {
  art: FreeMeArt;
  backdrop: string;
  railH: string;
  railV: string;
  corner: string;
  floorCell: string;
}

export function skinFor(art: FreeMeArt): Skin {
  return {
    ...STYLE_SPECS[art],
    art,
    backdrop: artPath(art, 'backdrop'),
    railH: artPath(art, 'frame-rail-h'),
    railV: artPath(art, 'frame-rail-v'),
    corner: artPath(art, 'frame-corner'),
    floorCell: artPath(art, 'floor-cell'),
  };
}

/**
 * The board floor, tiled one cell at a time so its joints land on the grid lines at every
 * board size. `floorFill` shows through wherever the tile does not reach.
 */
export function floorPaint(skin: Skin, cell: number): CSSProperties {
  return {
    backgroundColor: skin.floorFill,
    backgroundImage: `url(${skin.floorCell})`,
    backgroundSize: `${cell}px ${cell}px`,
  };
}

/**
 * One rail of the frame. Two tiles serve four sides: the top rail is the bottom one turned
 * over and the left is the right one turned over.
 *
 * The tile repeats at its painted proportions rather than being stretched to the rail's
 * length, so a 4x4 board and a 6x6 one are built of the same size stones.
 */
export function railPaint(skin: Skin, side: ExitSide, wall: number): CSSProperties {
  const horizontal = side === 'top' || side === 'bottom';
  return {
    backgroundImage: `url(${horizontal ? skin.railH : skin.railV})`,
    backgroundRepeat: horizontal ? 'repeat-x' : 'repeat-y',
    backgroundSize: horizontal
      ? `${Math.round(wall * skin.railRatio.h)}px 100%`
      : `100% ${Math.round(wall * skin.railRatio.v)}px`,
    transform: side === 'top' ? 'scaleY(-1)' : side === 'left' ? 'scaleX(-1)' : undefined,
  };
}

/** Which way to turn the one painted ornament so it curls into each of the four corners. */
export function cornerFlip(corner: Corner): string | undefined {
  switch (corner) {
    case 'tl': return undefined;
    case 'tr': return 'scaleX(-1)';
    case 'bl': return 'scaleY(-1)';
    case 'br': return 'scale(-1, -1)';
  }
}

/**
 * Which way the fish faces. It is painted from the side, swimming right, so it is mirrored
 * for a left exit and stays upright for up and down: standing a side-on fish on its nose
 * reads as a dead one.
 */
export function keyFacing(exit: ExitSide): string {
  return exit === 'left' ? 'scaleX(-1)' : 'none';
}

/** The beacon is drawn pointing right. */
export function arrowTurn(exit: ExitSide): string {
  switch (exit) {
    case 'right':  return 'none';
    case 'bottom': return 'rotate(90deg)';
    case 'left':   return 'rotate(180deg)';
    case 'top':    return 'rotate(-90deg)';
  }
}

/**
 * The slab an obstacle wears.
 *
 * Picked from the piece letter, so a block keeps its look for the life of the puzzle -
 * including across a reset - and two blocks that happen to sit flush read as two objects
 * rather than one long one.
 */
export function blockSlab(skin: Skin, piece: Piece): string {
  const length = Math.max(piece.w, piece.h);
  const shape: SlabShape =
    length === 1 ? 's1' : ((piece.w > piece.h ? 'h' : 'v') + length) as SlabShape;
  const variants = SLABS[shape];
  return artPath(skin.art, variants[piece.letter.charCodeAt(0) % variants.length]);
}
