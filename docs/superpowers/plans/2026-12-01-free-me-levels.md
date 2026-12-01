# Free Me Levels Implementation Plan

**Date**: 2026-12-01
**Content Type**: Implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A 30-level Free Me ladder of 1,200 checked puzzles, six art styles and exits on any side.

**Architecture:** An offline seeded generator fills a checked-in bank from a ladder table. At runtime a pure picker chooses an unplayed puzzle and an exit side, and the board turns it. Art is cut per style from the owner's sheets, and a skin is chosen by level.

**Tech Stack:** TypeScript, tsx, vitest, sharp, Dexie. No new dependencies.

**Spec:** `docs/redesign-v2/2026-12-01_free-me-level-design-rules.md`

## Global Constraints

- 30 levels x 40 puzzles; moves, boards, style counts and art exactly as spec section 3.
- At most 12 blocks; 40-80% full; 1x1 at most 3 / 1 / 0 on 4x4 / 5x5 / 6x6; at most 5,000 arrangements.
- Hint ratio per five levels: 3, 2.5, 2, 2, 1.75, 1.5, rounded up.
- A clear has no hint and no restart; a hint, restart or leaving is a fail.
- Planning counts moves since the last restart.
- Contrast at least 3:1; under 1 MB per style; the fish is the only character.
- No commit without the owner's word. Lint adds no new problems (baseline 29). Docs carry date and content type.

## Review Focus

1. A puzzle solved then left with the X: keeps its real outcome, never a fail (Task 4).
2. A restart after many moves: the hint stays unlocked, and the score counts only the new attempt (Task 4).
3. Every puzzle played: the next one is the longest-unseen, and never a crash (Task 3).
4. Saved history from an older ladder version: ignored (Task 3).
5. Top and bottom exits on a 360 px phone: panel fits and the arrow stays inside it (Task 5).

### Task 1: Analysis and turning

**Files:** create `src/games/executive/ClearTheWay/{analyse,orient}.ts` and their tests.

**Produces:** `analyse(board, maxPaths?): Analysis | null` with `{ minMoves, depth, style, signatures, movable }`; `orient(def, side, mirror): LevelDef`.

- [ ] Tests: one board per style; each of the 8 orientations parses, keeps `minMoves` and keeps its style.
- [ ] Implement with every shortest solution considered, spec section 5 order.

### Task 2: Ladder, generator and bank

**Files:** create `src/lib/ladders/freeMe.ts`, `scripts/free-me-bank.ts`, `src/games/executive/ClearTheWay/{bank,bank.generated}.ts`; test `__tests__/bank.test.ts`; delete `levels.ts`.

**Produces:** `FREE_ME_LADDER: FreeMeParams[]`, `puzzlesFor(level): LevelDef[]`.

- [ ] Ladder tests: counts sum to 40, move steps 0 or 1, holds at 6, 11, 16, 21 and 26.
- [ ] Bank tests: spec sections 4, 5 and 8 over all 1,200, with the game's solver.
- [ ] Generate; a shortfall exits non-zero and writes nothing.

### Task 3: Choosing a puzzle

**Files:** create `src/games/executive/ClearTheWay/pick.ts`, `src/lib/puzzleHistory.ts`; modify `src/lib/db.ts` (version 5), `src/lib/contentGenerators/clearTheWay.ts`, `GameRouter.tsx`.

**Produces:** `pickPuzzle(pool, history, rnd)`, `nextSide(history, rnd)`, `markPlayed(history, puzzle, side, version)`.

- [ ] Tests: no repeat within 40; style not repeated while others are unplayed; four sides per four rounds, and never twice running across bags; wrap gives the longest-unseen; old version ignored.

### Task 4: Rounds

**Files:** modify `roundOutcome.ts`, `GameShell.tsx`, the board component; create `src/lib/leaveOutcome.ts`.

- [ ] Tests: outcome is clear only with no hint and no restart.
- [ ] Register the ladder, set `LADDER_VERSION` to 0.5, show Replay on a fail.
- [ ] Leaving moves the ladder by the board's current outcome.

### Task 5: Art

**Files:** create `scripts/slice-free-me-assets.mjs`, `public/freeme-assets/<style>/`; rewrite `skin.ts` and `sprites.ts`; modify `geometry.ts` (arrow), component and styles; delete `public/reef-assets`.

- [ ] Tests: every file exists, five shapes with two pictures each, 3:1 measured, under 1 MB, arrow inside the panel on all four sides.
- [ ] Check every style by eye with all exits.

### Task 6: Finish

- [ ] Update CLAUDE.md, DIFFICULTY_RULES and the spec status; version 1.46.0; lint, tests, build.
