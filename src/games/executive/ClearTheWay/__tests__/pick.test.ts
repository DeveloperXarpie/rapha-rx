import { describe, expect, it } from 'vitest';
import { usableHistory } from '../../../../lib/puzzleHistory';
import { hintUnlocksAt, LADDER } from '../../../../lib/ladders/freeMe';
import { analyse, type PuzzleStyle } from '../analyse';
import { puzzlesFor } from '../bank';
import { keyEscapeSlide, parseLevel, type ExitSide, type LevelDef } from '../model';
import { orient } from '../orient';
import { dealSide, emptyHistory, markPlayed, pickPuzzle, SIDES } from '../pick';
import { solve } from '../solver';

const right = (id: string, index: number, layout: string[]): LevelDef => ({
  id, cols: layout[0].length, rows: layout.length, exit: { side: 'right', index }, layout,
  minMoves: 0, dependencyDepth: 0,
});

describe('analyse', () => {
  const example = (style: PuzzleStyle) => LADDER.flatMap((p) => puzzlesFor(p.level)).find((p) => p.style === style)!;

  it('calls a lone blocker in the way a clear', () => {
    const a = analyse(parseLevel(right('t', 1, ['....', 'KKb.', '..b.', '....'])))!;
    expect(a).toMatchObject({ minMoves: 2, style: 'clear', mustMove: 1, depth: 1 });
  });

  it('calls it a chain when the blocker is itself blocked', () => {
    // b can only leave the lane downwards, and c is in its way.
    const a = analyse(parseLevel(right('t', 1, ['....', 'KKb.', '..b.', '..cc'])))!;
    expect(a).toMatchObject({ minMoves: 3, style: 'chain', mustMove: 2 });
  });

  it('reads the fish\'s own moves for halfway and back up', () => {
    const keyMoves = (style: PuzzleStyle) =>
      solve(parseLevel(example(style)))!.path.filter((m) => m.pieceId === 'K').map((m) => m.delta);
    expect(keyMoves('halfway').length).toBeGreaterThan(1);
    expect(keyMoves('halfway').every((d) => d > 0)).toBe(true);
    expect(keyMoves('back').some((d) => d < 0)).toBe(true);
  });

  it('calls it a return when a block has to move twice', () => {
    const ids = solve(parseLevel(example('return')))!.path.map((m) => m.pieceId);
    expect(new Set(ids).size).toBeLessThan(ids.length);
  });
});

describe('orient', () => {
  it.each(SIDES.flatMap((side) => [true, false].map((mirror) => [side, mirror] as const)))(
    'exits %s (mirror %s) with the same fewest moves', (side, mirror) => {
      for (const level of [1, 8, 20]) {
        const puzzle = puzzlesFor(level)[0];
        const turned = orient(puzzle, side, mirror);
        expect(turned.exit.side).toBe(side);
        expect(solve(parseLevel(turned))!.minMoves).toBe(puzzle.minMoves);
      }
    },
  );

  it('lands the fish facing the exit on every side', () => {
    for (const side of SIDES) {
      const open = parseLevel(orient(right('t', 0, ['KK..', '....', '....', '....']), side, false));
      expect(keyEscapeSlide(open), side).toBe(side === 'right' || side === 'bottom' ? 2 : -2);
    }
  });

  it('refuses to turn a board twice', () => {
    const once = orient(puzzlesFor(1)[0], 'left', false);
    expect(() => orient(once, 'top', false)).toThrow(/already turned/);
  });
});

describe('pickPuzzle', () => {
  const play = (rounds: number, level: number) => {
    let h = emptyHistory('v');
    return Array.from({ length: rounds }, () => {
      const p = pickPuzzle(puzzlesFor(level), h);
      h = markPlayed(h, p, 'right', []);
      return p;
    });
  };

  it('plays all forty before any repeats', () => {
    expect(new Set(play(40, 14).map((p) => p.id)).size).toBe(40);
  });

  it('then gives the one seen longest ago', () => {
    const ids = play(80, 14).map((p) => p.id);
    expect(ids.slice(40)).toEqual(ids.slice(0, 40));
  });

  it('changes style each round while another style is left', () => {
    const list = play(40, 14);
    list.slice(1).forEach((p, i) => {
      const left = list.slice(i + 1);
      if (left.some((q) => q.style !== list[i].style)) expect(p.style).not.toBe(list[i].style);
    });
  });
});

describe('dealSide', () => {
  it('uses each side once in four rounds and never twice running', () => {
    let h = emptyHistory('v');
    const dealt: ExitSide[] = [];
    for (let i = 0; i < 400; i++) {
      const { side, bag } = dealSide(h);
      dealt.push(side);
      h = markPlayed(h, puzzlesFor(1)[0], side, bag);
    }
    for (let i = 0; i < dealt.length; i += 4) expect(new Set(dealt.slice(i, i + 4)).size).toBe(4);
    dealt.slice(1).forEach((side, i) => expect(side).not.toBe(dealt[i]));
  });
});

describe('saved history', () => {
  it('keeps this version and drops another', () => {
    const saved = markPlayed(emptyHistory('1'), puzzlesFor(1)[0], 'left', []);
    expect(usableHistory(saved, '1')).toBe(saved);
    expect(usableHistory(saved, '2')).toEqual(emptyHistory('2'));
    expect(usableHistory(undefined, '2')).toEqual(emptyHistory('2'));
  });
});

describe('the hint', () => {
  it('rounds up', () => {
    expect(hintUnlocksAt(5, 2.5)).toBe(13);
    expect(hintUnlocksAt(2, 3)).toBe(6);
    expect(hintUnlocksAt(16, 1.5)).toBe(24);
  });
});
