/**
 * Builds Free Me's puzzle bank: `npm run freeme:bank`.
 *
 * Works backwards. A random set of blocks in fixed lanes is taken, every arrangement of it
 * is listed, and distances are measured outwards from the solved ones, so the fewest moves
 * of every arrangement is known at once. Arrangements of a wanted length are then labelled
 * by `analyse`, which shares nothing with that search, and kept if they pass the rules in
 * docs/redesign-v2/2026-12-01_free-me-level-design-rules.md (sections 4, 5 and 8).
 *
 * Seeded, so a run is repeatable. A shortfall writes nothing and exits 1: a level is never
 * topped up with a near match.
 */

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { analyse, STYLES, TIGHT_MOVABLE, type PuzzleStyle } from '../src/games/executive/ClearTheWay/analyse';
import { parseLevel, type LevelDef } from '../src/games/executive/ClearTheWay/model';
import { blockSet, isDifferent, MAX_ARRANGEMENTS, MAX_BLOCKS, MAX_SINGLES, shape } from '../src/games/executive/ClearTheWay/bankRules';
import { LADDER, type FreeMeParams } from '../src/lib/ladders/freeMe';

const OUT = fileURLToPath(new URL('../src/games/executive/ClearTheWay/bank.generated.ts', import.meta.url));
const TIME_LIMIT_MS = 25 * 60_000;

let seed = 20261201;
function rnd(): number {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
}
const pickOne = <T>(list: T[]): T => list[Math.floor(rnd() * list.length)];

// ─── Block sets and their arrangements ────────────────────────────────────────

/** kind: h slides across, v slides up and down, s is a free single cell. */
interface Block { kind: 'h' | 'v' | 's'; lane: number; length: number }

/** Every ordered run of 2s and 3s that fits a lane. */
function laneFills(n: number): number[][] {
  const out: number[][] = [[]];
  for (let i = 0; i < out.length; i++) {
    const used = out[i].reduce((a, b) => a + b, 0);
    for (const length of [2, 3]) if (used + length <= n) out.push([...out[i], length]);
  }
  return out;
}

function randomSet(n: number, fills: number[][]): Block[] | null {
  const exitRow = Math.floor(rnd() * Math.ceil(n / 2));
  const blocks: Block[] = [{ kind: 'h', lane: exitRow, length: 2 }];
  for (let r = 0; r < n; r++) {
    if (r !== exitRow) for (const length of pickOne(fills)) blocks.push({ kind: 'h', lane: r, length });
  }
  for (let c = 0; c < n; c++) for (const length of pickOne(fills)) blocks.push({ kind: 'v', lane: c, length });
  const singles = Math.floor(rnd() * (MAX_SINGLES[n] + 1));
  for (let i = 0; i < singles; i++) blocks.push({ kind: 's', lane: -1, length: 1 });

  const area = blocks.reduce((sum, b) => sum + b.length, 0);
  return blocks.length - 1 <= MAX_BLOCKS && area >= n * n * 0.4 && area <= n * n * 0.8 ? blocks : null;
}

/** Every arrangement, as each block's top-left cell; null when there are too many. */
function arrangements(n: number, blocks: Block[]): number[][] | null {
  const out: number[][] = [];
  const grid = new Uint8Array(n * n);
  const at: number[] = [];
  // Singles are listed once here but told apart by the game's solver, so its count is this
  // many times larger.
  const singles = blocks.filter((b) => b.kind === 's').length;
  const most = MAX_ARRANGEMENTS / [1, 1, 2, 6][singles];

  const place = (i: number): boolean => {
    if (i === blocks.length) { out.push([...at]); return out.length <= most; }
    const b = blocks[i];
    const prev = blocks[i - 1];
    const sameLane = !!prev && prev.kind === b.kind && prev.lane === b.lane;
    const step = b.kind === 'v' ? n : 1;

    let from = 0;
    if (sameLane && b.kind === 's') from = at[i - 1] + 1;
    else if (sameLane) from = (b.kind === 'h' ? at[i - 1] % n : Math.floor(at[i - 1] / n)) + prev.length;

    const last = b.kind === 's' ? n * n - 1 : n - b.length;
    for (let p = from; p <= last; p++) {
      const cell = b.kind === 'h' ? b.lane * n + p : b.kind === 'v' ? p * n + b.lane : p;
      let free = true;
      for (let k = 0; k < b.length; k++) if (grid[cell + k * step]) { free = false; break; }
      if (!free) continue;
      for (let k = 0; k < b.length; k++) grid[cell + k * step] = 1;
      at[i] = cell;
      const going = place(i + 1);
      for (let k = 0; k < b.length; k++) grid[cell + k * step] = 0;
      if (!going) return false;
    }
    return true;
  };
  return place(0) ? out : null;
}

/** Fewest moves to solved for each arrangement; -1 where it cannot be solved. */
function distances(n: number, blocks: Block[], states: number[][]): Int32Array {
  // Equal singles are interchangeable, so a state's key sorts them.
  const firstSingle = blocks.findIndex((b) => b.kind === 's');
  const keyOf = (s: number[]) => String.fromCharCode(...(firstSingle < 0
    ? s : [...s.slice(0, firstSingle), ...s.slice(firstSingle).sort((a, b) => a - b)]));
  const index = new Map(states.map((s, i) => [keyOf(s), i]));
  const dist = new Int32Array(states.length).fill(-1);
  const queue: number[] = [];
  const goal = blocks[0].lane * n + n - 2;
  states.forEach((s, i) => { if (s[0] === goal) { dist[i] = 0; queue.push(i); } });

  const grid = new Uint8Array(n * n);
  for (let head = 0; head < queue.length; head++) {
    const s = states[queue[head]];
    grid.fill(0);
    s.forEach((cell, i) => { for (let k = 0; k < blocks[i].length; k++) grid[cell + k * (blocks[i].kind === 'v' ? n : 1)] = 1; });

    blocks.forEach((b, i) => {
      for (const axis of ['h', 'v'] as const) {
        if (b.kind !== 's' && b.kind !== axis) continue;
        const step = axis === 'h' ? 1 : n;
        for (const dir of [-1, 1]) {
          let cell = s[i];
          for (;;) {
            const edge = dir < 0 ? cell : cell + (b.length - 1) * step;
            const along = axis === 'h' ? edge % n : Math.floor(edge / n);
            if (along + dir < 0 || along + dir >= n || grid[edge + dir * step]) break;
            cell += dir * step;
            const next = [...s];
            next[i] = cell;
            const id = index.get(keyOf(next))!;
            if (dist[id] < 0) { dist[id] = dist[queue[head]] + 1; queue.push(id); }
          }
        }
      }
    });
  }
  return dist;
}

function toLevel(n: number, blocks: Block[], state: number[], moves: number): LevelDef {
  const cells = new Array<string>(n * n).fill('.');
  state.forEach((cell, i) => {
    const letter = i === 0 ? 'K' : String.fromCharCode(96 + i);
    for (let k = 0; k < blocks[i].length; k++) cells[cell + k * (blocks[i].kind === 'v' ? n : 1)] = letter;
  });
  return {
    id: 'candidate', cols: n, rows: n, exit: { side: 'right', index: blocks[0].lane },
    layout: Array.from({ length: n }, (_, r) => cells.slice(r * n, (r + 1) * n).join('')),
    minMoves: moves, dependencyDepth: 0,
  };
}

// ─── Shelves ──────────────────────────────────────────────────────────────────

interface Kept { def: LevelDef; style: PuzzleStyle; shape: string; blocks: number; filled: number; tight: boolean; depth: number }

/** All the puzzles of one board size and move count, over every level that uses them. */
interface Shelf {
  size: 4 | 5 | 6;
  moves: number;
  levels: FreeMeParams[];
  want: Record<PuzzleStyle, number>;
  kept: Kept[];
  signatures: Set<string>;
}

/** How a level's styles split over its board sizes: largest size takes the rounding. */
function quota(p: FreeMeParams, size: number): Record<PuzzleStyle, number> {
  const sizes = Object.keys(p.boards).map(Number);
  if (sizes.length === 1) return { ...p.styles };
  const small = sizes[0];
  const total = p.boards[small as 4]!;
  // Small boards have few 'clear' puzzles at 3 moves, so they take a fixed, smaller share.
  const smallClear = p.styles.chain === 0 ? total : Math.min(4, p.styles.clear);
  const smallShare = { clear: smallClear, chain: total - smallClear, return: 0, halfway: 0, back: 0 };
  return size === small ? smallShare
    : Object.fromEntries(STYLES.map((s) => [s, p.styles[s] - smallShare[s]])) as Record<PuzzleStyle, number>;
}

const shelves: Shelf[] = [];
for (const p of LADDER) {
  for (const size of Object.keys(p.boards).map(Number) as (4 | 5 | 6)[]) {
    let shelf = shelves.find((s) => s.size === size && s.moves === p.moves);
    if (!shelf) {
      shelf = {
        size, moves: p.moves, levels: [], want: { clear: 0, chain: 0, return: 0, halfway: 0, back: 0 },
        kept: [], signatures: new Set(),
      };
      shelves.push(shelf);
    }
    shelf.levels.push(p);
    for (const s of STYLES) shelf.want[s] += quota(p, size)[s];
  }
}

const count = (shelf: Shelf, style: PuzzleStyle) => shelf.kept.filter((k) => k.style === style).length;
const full = (shelf: Shelf) => STYLES.every((s) => count(shelf, s) >= shelf.want[s]);
/** Loose puzzles stop being taken while the shelf still owes its tight ones. */
function roomForLoose(shelf: Shelf): boolean {
  const need = shelf.levels.reduce((sum, p) => sum + p.minTight, 0);
  const total = STYLES.reduce((sum, s) => sum + shelf.want[s], 0);
  return shelf.kept.filter((k) => !k.tight).length < total - need;
}

const usedBy = new Map<string, Shelf>();

function offer(shelf: Shelf, def: LevelDef): void {
  const board = parseLevel(def);
  const set = blockSet(board);
  const owner = usedBy.get(set);
  if (owner && owner !== shelf) return;

  const look = shape(board);
  if (!shelf.kept.every((k) => isDifferent(k.shape, look, shelf.size))) return;

  const a = analyse(board);
  if (!a || a.minMoves !== shelf.moves) throw new Error('the generator and analyse disagree on fewest moves');
  if (a.style === 'mixed' || count(shelf, a.style) >= shelf.want[a.style]) return;
  if (shelf.moves > 2 && a.mustMove < 2) return;
  const tight = a.movable <= TIGHT_MOVABLE;
  if (!tight && !roomForLoose(shelf)) return;
  if (a.signatures.some((s) => shelf.signatures.has(s))) return;

  a.signatures.forEach((s) => shelf.signatures.add(s));
  usedBy.set(set, shelf);
  shelf.kept.push({
    def: { ...def, dependencyDepth: a.depth }, style: a.style, shape: look, tight, depth: a.depth,
    blocks: board.pieces.length - 1, filled: def.layout.join('').replace(/\./g, '').length,
  });
}

const started = Date.now();
for (const size of [4, 5, 6] as const) {
  const mine = shelves.filter((s) => s.size === size);
  const fills = laneFills(size);
  let sets = 0;
  let told = Date.now();
  while (!mine.every(full)) {
    if (Date.now() - started > TIME_LIMIT_MS) break;
    if (Date.now() - told > 30_000) {
      told = Date.now();
      console.log(`${size}x${size}: ${sets} sets; short of ${mine.filter((s) => !full(s)).map((s) =>
        `${s.moves}[${STYLES.map((x) => s.want[x] - count(s, x)).join('/')}]`).join(' ')}`);
    }
    const blocks = randomSet(size, fills);
    const states = blocks && arrangements(size, blocks);
    if (!blocks || !states || states.length < 20) continue;
    const dist = distances(size, blocks, states);
    sets++;
    for (const shelf of mine) {
      if (full(shelf)) continue;
      const at: number[] = [];
      dist.forEach((d, i) => { if (d === shelf.moves) at.push(i); });
      if (at.length > 0) offer(shelf, toLevel(size, blocks, states[pickOne(at)], shelf.moves));
    }
  }
  console.log(`${size}x${size}: ${sets} sets, ${mine.reduce((n, s) => n + s.kept.length, 0)} kept, ${Math.round((Date.now() - started) / 1000)}s`);
}

const short = shelves.filter((s) => !full(s));
if (short.length > 0) {
  for (const s of short) console.error(`short: ${s.size}x${s.size} at ${s.moves} moves, missing ${STYLES.map((x) => `${x} ${s.want[x] - count(s, x)}`).join(', ')}`);
  process.exit(1);
}

// ─── Dealing shelves out to levels ────────────────────────────────────────────

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return (s[Math.floor((s.length - 1) / 2)] + s[Math.ceil((s.length - 1) / 2)]) / 2;
};

/** Zero when blocks and fullness never fall from level to level and every level is tight enough. */
function faults(shelf: Shelf, dealt: Kept[][]): number {
  let bad = 0;
  dealt.forEach((level, i) => {
    bad += Math.max(0, shelf.levels[i].minTight - level.filter((k) => k.tight).length);
    if (i === 0) return;
    bad += Math.max(0, median(dealt[i - 1].map((k) => k.blocks)) - median(level.map((k) => k.blocks)));
    bad += Math.max(0, median(dealt[i - 1].map((k) => k.filled)) - median(level.map((k) => k.filled)));
  });
  return bad;
}

const bank: Kept[][] = LADDER.map(() => []);
for (const shelf of shelves) {
  const dealt: Kept[][] = shelf.levels.map(() => []);
  for (const style of STYLES) {
    const pool = shelf.kept.filter((k) => k.style === style).sort((a, b) => a.filled + a.blocks - b.filled - b.blocks);
    shelf.levels.forEach((p, i) => dealt[i].push(...pool.splice(0, quota(p, shelf.size)[style])));
  }
  let bad = faults(shelf, dealt);
  for (let tries = 0; bad > 0 && tries < 200_000; tries++) {
    const [i, j] = [Math.floor(rnd() * dealt.length), Math.floor(rnd() * dealt.length)];
    const x = Math.floor(rnd() * dealt[i].length);
    const y = Math.floor(rnd() * dealt[j].length);
    if (i === j || dealt[i][x].style !== dealt[j][y].style) continue;
    [dealt[i][x], dealt[j][y]] = [dealt[j][y], dealt[i][x]];
    const now = faults(shelf, dealt);
    if (now <= bad) bad = now;
    else [dealt[i][x], dealt[j][y]] = [dealt[j][y], dealt[i][x]];
  }
  if (bad > 0) {
    console.error(`could not deal ${shelf.size}x${shelf.size} at ${shelf.moves} moves fairly`);
    process.exit(1);
  }
  shelf.levels.forEach((p, i) => bank[p.level - 1].push(...dealt[i]));
}

const rows = bank.map((level) => level.map(({ def, style }) =>
  `${def.cols} ${def.exit.index} ${def.minMoves} ${def.dependencyDepth} ${style} ${def.layout.join('')}`));
writeFileSync(OUT, `// Written by \`npm run freeme:bank\`. Do not edit by hand.\n\n/** See bank.ts for the row format. One list per ladder level. */\nexport const BANK: readonly (readonly string[])[] = ${JSON.stringify(rows, null, 1).replace(/"/g, "'")};\n`);
console.log(`wrote ${rows.flat().length} puzzles over ${rows.length} levels`);
