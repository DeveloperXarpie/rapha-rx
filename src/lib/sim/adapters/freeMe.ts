import { puzzlesFor } from '../../../games/executive/ClearTheWay/bank';
import {
  applyMove, isSolved, keyEscapeSlide, legalMoves, parseLevel, serialize, type Board, type Move,
} from '../../../games/executive/ClearTheWay/model';
import { orient } from '../../../games/executive/ClearTheWay/orient';
import { dealSide, emptyHistory, markPlayed, pickPuzzle, type PuzzleHistory } from '../../../games/executive/ClearTheWay/pick';
import { solve } from '../../../games/executive/ClearTheWay/solver';
import { clearTheWayOutcome } from '../../roundOutcome';
import {
  afterHint, afterMove, afterReset, CLEAR_BEAT_MS, ESCAPE_MS, hintAvailable, START, SWIM_MS, type RunState,
} from '../rules/freeMe';
import type { GameAdapter } from '../types';
import { paramsFor } from '../variant';
import { endCard, maybePause, ROUND_CAP_S, TouchClock } from './harness';

/**
 * How a resident plays Free Me (spec 0.4): sees the right move with a chance set by
 * planning skill and form; otherwise moves a piece in the fish's way ("move the blocker"),
 * and now and then any piece. Stuck for a while, they take a hint once it is offered or
 * start over; staff may step in. All shares are ASSUMPTIONS; `resetShare` is the one to
 * sweep, since any restart or hint is a fail.
 */
export const FREE_ME_POLICY = {
  /** When stuck, the share who start over rather than take an offered hint. */
  resetShare: 0.4,
  /** Of the non-optimal moves, the share that go for a blocker. */
  blockerShare: 0.7,
  /**
   * Stuck spells in the round (each `persistenceS` without getting closer; frustration builds
   * over the whole puzzle) before leaving the board; one more if they have had no help yet.
   */
  leaveAfterStuckSpells: 3,
  /**
   * Seeing the right move gets harder the further the solution is: the chance is
   * skill ^ (1 + movesLeft / lookahead).
   */
  lookahead: 4,
};

interface Known { remaining: number; best: Move | null }

/**
 * Distance to solved for every position reachable from the start, and the move that
 * gets one closer: one breadth-first pass forward, one backward from the solved
 * positions. A resident only ever reaches positions in this set (a restart goes back to
 * the start), so each move is a lookup instead of a fresh solve. Cached per puzzle layout.
 */
const MAP_LIMIT = 300_000;
const distanceMaps = new Map<string, Map<string, Known> | null>();

/** The cache keeps the most recently used layouts (about 0.2 MB each). */
export const distanceCache = { limit: 200, size: () => distanceMaps.size };

function remember(key: string, map: Map<string, Known> | null): void {
  distanceMaps.delete(key);
  distanceMaps.set(key, map);
  while (distanceMaps.size > distanceCache.limit) distanceMaps.delete(distanceMaps.keys().next().value!);
}

function distanceMap(start: Board): Map<string, Known> | null {
  const startKey = serialize(start);
  if (distanceMaps.has(startKey)) {
    const hit = distanceMaps.get(startKey)!;
    remember(startKey, hit);
    return hit;
  }
  const edges = new Map<string, { move: Move; child: string }[]>();
  const solved: string[] = [];
  const boards = new Map<string, Board>([[startKey, start]]);
  let frontier = [startKey];
  while (frontier.length) {
    const next: string[] = [];
    for (const key of frontier) {
      const b = boards.get(key)!;
      if (isSolved(b)) { solved.push(key); edges.set(key, []); continue; }
      const out: { move: Move; child: string }[] = [];
      for (const move of legalMoves(b)) {
        const child = applyMove(b, move.pieceId, move.axis, move.delta);
        const ck = serialize(child);
        out.push({ move, child: ck });
        if (!boards.has(ck)) {
          if (boards.size >= MAP_LIMIT) { remember(startKey, null); return null; }
          boards.set(ck, child);
          next.push(ck);
        }
      }
      edges.set(key, out);
    }
    frontier = next;
  }
  const parents = new Map<string, string[]>();
  for (const [key, out] of edges) {
    for (const { child } of out) {
      const list = parents.get(child);
      if (list) list.push(key); else parents.set(child, [key]);
    }
  }
  const dist = new Map<string, number>(solved.map((k) => [k, 0]));
  let wave = solved;
  while (wave.length) {
    const next: string[] = [];
    for (const key of wave) {
      for (const parent of parents.get(key) ?? []) {
        if (dist.has(parent)) continue;
        dist.set(parent, dist.get(key)! + 1);
        next.push(parent);
      }
    }
    wave = next;
  }
  const map = new Map<string, Known>();
  for (const [key, out] of edges) {
    const d = dist.get(key) ?? Infinity;
    const best = d === 0 ? null : out.find((e) => dist.get(e.child) === d - 1)?.move ?? null;
    map.set(key, { remaining: d, best });
  }
  remember(startKey, map);
  return map;
}

/**
 * One move as the screen plays it: the move, then the auto-swim once the lane is open
 * (handlePointerUp and the 'clearing' effect; the swim counts as a move).
 */
export function playMove(board: Board, run: RunState, m: Move): { board: Board; run: RunState } {
  let b = applyMove(board, m.pieceId, m.axis, m.delta);
  let r = afterMove(run);
  const slide = isSolved(b) ? null : keyEscapeSlide(b);
  if (slide !== null) {
    const key = b.pieces.find((x) => x.isKey)!;
    const axis = b.exit.side === 'left' || b.exit.side === 'right' ? 'x' : 'y';
    b = applyMove(b, key.id, axis, slide);
    r = afterMove(r);
  }
  return { board: b, run: r };
}

function blockers(b: Board): Set<string> {
  const key = b.pieces.find((p) => p.isKey);
  const ids = new Set<string>();
  if (!key) return ids;
  const horizontal = b.exit.side === 'left' || b.exit.side === 'right';
  for (const p of b.pieces) {
    if (p.isKey) continue;
    const inLine = horizontal
      ? p.row <= key.row + key.h - 1 && p.row + p.h - 1 >= key.row
      : p.col <= key.col + key.w - 1 && p.col + p.w - 1 >= key.col;
    const ahead = b.exit.side === 'right' ? p.col > key.col
      : b.exit.side === 'left' ? p.col < key.col
        : b.exit.side === 'bottom' ? p.row > key.row : p.row < key.row;
    if (inLine && ahead) ids.add(p.id);
  }
  return ids;
}

export const freeMeAdapter: GameAdapter = {
  gameId: 'clear-the-way',
  category: 'executive',
  playRound(level, v, p, rng, ctx) {
    const params = paramsFor('clear-the-way', level, v) as { level: number; hintRatio: number };
    const history = (ctx.freeMeHistory as PuzzleHistory | undefined) ?? emptyHistory('sim');
    const puzzle = pickPuzzle(puzzlesFor(params.level), history, rng);
    const { side, bag } = dealSide(history, rng);
    const def = orient(puzzle, side, rng() < 0.5);
    const start = parseLevel(def);

    const memo = distanceMap(start) ?? new Map<string, Known>();
    const known = (b: Board): Known => {
      const k = serialize(b);
      let hit = memo.get(k);
      if (!hit) {
        // Only when the puzzle was too big to map: solve from here.
        const s = solve(b);
        hit = { remaining: s?.minMoves ?? Infinity, best: s?.path[0] ?? null };
        memo.set(k, hit);
      }
      return hit;
    };

    const t = p.traits;
    const clock = new TouchClock(v.idlePauseMs);
    let board = start;
    let run = START;
    let now = 0;
    let actions = 0;
    let bestRemaining = known(start).remaining;
    let lastProgress = 0;
    let staffMoves = 0;
    let stuckSpells = 0;
    let gaveUp = false;
    const confusedReset = p.confused();

    const play = (m: Move) => {
      ({ board, run } = playMove(board, run, m));
      actions++;
      clock.touch(now);
    };
    const restart = () => {
      board = start;
      run = afterReset(run);
      bestRemaining = known(start).remaining;
      lastProgress = now;
      clock.touch(now);
    };

    while (!isSolved(board) && now < ROUND_CAP_S) {
      const step = p.moveMs() / 1000;
      const pause = maybePause(p, step);
      if (pause) { clock.tick(now, pause, false); now += pause; }
      clock.tick(now, step, false);
      now += step;

      const k = known(board);
      if (k.remaining < bestRemaining) { bestRemaining = k.remaining; lastProgress = now; }
      const stuckFor = now - lastProgress;

      if (confusedReset && run.resets === 0 && run.moves >= 2) { restart(); continue; }
      if (staffMoves > 0 && k.best) { play(k.best); staffMoves--; continue; }
      if (stuckFor > t.persistenceS) {
        lastProgress = now;
        stuckSpells++;
        const helped = run.hintsUsed + run.resets > 0;
        if (stuckSpells >= FREE_ME_POLICY.leaveAfterStuckSpells + (helped ? 0 : 1)) {
          gaveUp = true;
          break;
        }
        if (p.chance(t.staffHelpChance)) { staffMoves = 2; continue; }
        // One choice: start over (resetShare), else take the hint if it is offered, else keep trying.
        if (p.chance(FREE_ME_POLICY.resetShare)) { restart(); continue; }
        if (hintAvailable(run, puzzle.minMoves, params.hintRatio)) {
          run = afterHint(run);
          clock.touch(now);
          if (k.best) play(k.best);
          continue;
        }
      }

      const moves = legalMoves(board);
      if (moves.length === 0) break;
      let move: Move;
      const see = Math.min(1, t.planningSkill * p.sharpness) ** (1 + k.remaining / FREE_ME_POLICY.lookahead);
      if (k.best && p.chance(see)) move = k.best;
      else {
        const inWay = blockers(board);
        const onBlocker = moves.filter((m) => inWay.has(m.pieceId));
        const pool = onBlocker.length && p.chance(FREE_ME_POLICY.blockerShare) ? onBlocker : moves;
        move = pool[Math.floor(rng() * pool.length)];
      }
      play(move);
    }

    const solved = isSolved(board);
    if (solved) now += (CLEAR_BEAT_MS + SWIM_MS + ESCAPE_MS) / 1000;
    // The finish card after a solve; leaving goes through the exit dialog, about as long.
    if (solved || gaveUp) now = endCard(clock, now, p, 0);
    const metrics = {
      levelKey: puzzle.id, exitSide: def.exit.side, movesUsed: run.moves, minMoves: puzzle.minMoves,
      resets: run.resets, hintsUsed: run.hintsUsed,
    };
    // Leaving an unsolved puzzle is a fail (clearTheWayLeave). The screen's third case, a
    // puzzle left with no move made counting for nothing, is not modelled: a sim resident
    // gives up only after several stuck spells, which come after moves.
    const outcome = solved ? clearTheWayOutcome(metrics) : 'fail';
    return {
      gameId: 'clear-the-way',
      level,
      outcome,
      metrics,
      boardSeconds: now,
      studySeconds: 0,
      idleSeconds: clock.idleSeconds,
      fixedSeconds: 0,
      actions,
      gaveUp,
      timedOut: !solved && !gaveUp && now >= ROUND_CAP_S,
      nearMiss: solved && outcome !== 'clear' && run.hintsUsed + run.resets === 1,
      nextHistory: markPlayed(history, puzzle, side, bag),
    };
  },
};
