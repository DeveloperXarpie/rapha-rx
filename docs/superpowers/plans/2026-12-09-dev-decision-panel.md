# Dev decision panel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In dev mode, a semi-transparent panel on the right of the desktop window shows the live clock and round state and a log of every rule decision with its numbers.

**Architecture:** A dev-only module (`src/lib/dev/decisionLog.ts`) holds a capped log and a live-state object, both subscribable, and is a no-op unless enabled. Pure explainers (`src/lib/dev/explain.ts`) turn the numbers into one-line text. The rule-making code (GameShell, ladder store, difficulty, ledger store, summary screen) writes to the log; a `DecisionPanel` component, mounted once at the app root behind `debugAllowed`, renders it.

**Tech Stack:** React 18 + TypeScript, Zustand, Dexie, vitest (node, no DOM).

**Spec:** `docs/superpowers/specs/2026-12-09-dev-decision-panel-design.md`

## Global Constraints

- Gate: `debugAllowed(activeProfile)` (`src/lib/debugLevels.ts`). When it is false the panel is not mounted and `logDecision` / `setLive` return at once.
- Logging never changes or delays a decision: synchronous, no awaits added to rule code, errors swallowed.
- Log: newest first, at most 200 entries, kept in `sessionStorage` under `rapha-dev-decisions`.
- Toggle: Alt+Shift+D (Ctrl+Shift+D is the browsers' "bookmark all tabs") and a small "DEV" tab fixed on the right edge, which also collapses the panel so it never covers the board. Buttons: Clear, Copy (plain text, one entry per line, `HH:MM:SS kind: text`).
- The log is switched on in `main.tsx` before the first render (`setDecisionLogEnabled(debugAllowed(useAppStore.getState().activeProfile))`) and follows `activeProfile` through `useAppStore.subscribe`; the panel only renders.
- The game's own `metrics.outcome` is the truth. The explainer recomputes only to show the numbers; a second trip is "not graded"; a disagreement prints `MISMATCH`.
- `score` lines come only from games without a ladder (Garden Keeper and the nine Free Play games), never from the six daily games.
- Look: `position: fixed; right: 0; top: 0; bottom: 0; width: 340px`, background `rgba(15, 23, 42, 0.75)`, white monospace 12 px, `z-index` above the app, `pointer-events: auto` only on the panel itself.
- No new Dexie table, no analytics event. `advanceLadder` and `adjustDifficulty` keep their signatures and return values.
- Version: `1.53.0` (the uncommitted 1.52.0 helper system ships in the same batch). Do not commit: the owner batches commits. Never commit `sessionLedger.ts`'s local 30 s timer. No em dashes.

## Review Focus

1. **Gate shut means silence:** a resident build without a test profile must neither render the panel nor write `sessionStorage` (Task 1 test `does nothing when disabled`).
2. **The 200 cap and newest-first order survive a reload** (Task 1 tests with an injected storage).
3. **A game with no outcome rule** (the nine Free Play games, Garden Keeper) gets a clear "no clear/hold/fail rule" line, not a crash on missing metrics (Task 2 test).
4. **The clock must not log every second:** only changes of counting/paused reason (Task 4 manual check: 30 s of play gives a handful of lines, not 30).
5. **Picture Postcard** keeps its own engine: its rounds log "own ladder engine" and nothing else (Task 4).

---

### Task 1: Decision log and live state

**Files:**
- Create: `src/lib/dev/decisionLog.ts`
- Test: `src/lib/dev/__tests__/decisionLog.test.ts`

**Interfaces:**
- Produces: `type DecisionKind = 'clock' | 'round' | 'ladder' | 'score' | 'category' | 'help' | 'day' | 'summary'`; `interface Decision { at: number; kind: DecisionKind; text: string }`.
- Produces: `setDecisionLogEnabled(on: boolean, storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>): void` (loads saved entries when turned on), `logDecision(kind: DecisionKind, text: string, now?: number): void`, `getDecisions(): Decision[]` (newest first), `clearDecisions(): void`, `subscribeDecisions(fn: () => void): () => void`, `decisionsAsText(list: Decision[]): string`.
- Produces: `interface LiveState { category?: string; seconds?: number; target?: number; clock?: string; game?: string; level?: string; failStreak?: number }`, `setLive(patch: Partial<LiveState>): void`, `getLive(): LiveState`, `subscribeLive(fn: () => void): () => void`. `setLive` notifies only when a value changed.

- [ ] **Step 1: Write the failing tests**: `does nothing when disabled` (log then `getDecisions()` is `[]`, storage untouched); `keeps newest first and caps at 200` (log 205, length 200, first text is the 205th); `reloads from storage` (enable with a fake storage, log 2, enable again with the same storage, 2 entries back); `clear empties the log and storage`; `notifies subscribers`; `setLive notifies only on change`; `decisionsAsText` gives `HH:MM:SS round: text` lines (use a fixed `at` and local-time formatting).
- [ ] **Step 2: Run** `npx vitest run src/lib/dev`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement.** Storage writes are wrapped in try/catch.
- [ ] **Step 4: Run** `npx vitest run src/lib/dev`. Expected: PASS.

### Task 2: Explainers

**Files:**
- Create: `src/lib/dev/explain.ts`
- Test: `src/lib/dev/__tests__/explain.test.ts`

**Interfaces:**
- Consumes: `THRESHOLDS`, the six `*Outcome` functions (`src/lib/roundOutcome.ts`), `nextLevel`, `FAILS_TO_STEP_DOWN` (`src/lib/ladders/movement.ts`).
- Produces: `explainOutcome(gameId: string, metrics: Record<string, unknown>): string`: `metrics.outcome` in capitals (or `second trip: not graded` when `metrics.secondTrip`), the measure against its threshold, and `MISMATCH (rule says X)` if the rule's own result differs, using the same metric names the games send (verify each in the game's `onLevelComplete`): market-memory `correct/listLength/wrong`; spot-focus `differencesFound/totalDifferences/falseTaps/gaveUp` (mapped to `found/total` for `spotFocusOutcome`); serve-guests `itemsServed/itemsRequested/walkouts`; train-yard `firstTryCorrect/totalTrains`; baggage-sort `endedOnLives/firstTimeAccuracy`; clear-the-way `hintsUsed/resets`. The outcome it names must be the one the game's own function returns for those metrics. Any other game, or missing numbers: `"no clear/hold/fail rule; score path"`.
- Produces: `explainLadder(before: { level: number; failStreak: number }, outcome: RoundOutcome, after: { level: number; failStreak: number }, maxLevel: number): string`.
- Produces: `explainScoreStep(before: number, performance: { completed: boolean; performanceRatio: number }, after: number): string` (`0.42 + 0.05 x (0.5 + 0.80) = 0.485`, or `0.42 - 0.08 = 0.34`, with clamping noted).
- Produces: `explainNoMove(reason: 'helped' | 'debug' | 'secondTrip' | 'postcard'): string`.

- [ ] **Step 1: Write the failing tests**: `train-yard 6/8 = 0.75 >= 0.75 CLEAR`; `market-memory 3/8 = 0.38 < 0.50 FAIL`; `spot-focus` falseTaps over 2x total is FAIL and the text names the wrong-tap rule; `baggage-sort` lives out is FAIL; `clear-the-way` a hint is FAIL; `garden-keeper` gives the "no rule" text; each case passes `outcome` equal to the game function's result; a market-memory second trip (`secondTrip: true, outcome: 'hold'`) says `not graded`; a wrong `outcome` gives `MISMATCH`; `explainLadder` for clear (3 → 4), hold, first fail (streak 1 of 2, stays), second fail (3 → 2), clear at max (stays at max); `explainScoreStep` up, down and clamped at 1.
- [ ] **Step 2: Run** `npx vitest run src/lib/dev`. Expected: FAIL.
- [ ] **Step 3: Implement.** Ratios shown to 2 decimals.
- [ ] **Step 4: Run** `npx vitest run src/lib/dev`. Expected: PASS.

### Task 3: Instrument the rule code

**Files:**
- Modify: `src/lib/ladders/store.ts` (`advanceLadder`), `src/lib/dynamicDifficulty.ts` (`adjustDifficulty`), `src/store/index.ts` (`ensureToday`, `holdDay`, `releaseDay`, `completeActiveCategory`), `src/screens/CategorySummary.tsx`

**Interfaces:**
- Consumes: Task 1 `logDecision`, Task 2 explainers.

- [ ] **Step 1:** `advanceLadder` logs `ladder` with `explainLadder(levelForToday(row), outcome, next, maxLevel)` prefixed by the game id. `adjustDifficulty` logs `score` with `explainScoreStep(state.score, performance, newScore)`.
- [ ] **Step 2:** the store logs `day` wherever the date changes: `ensureToday`, `setActiveProfile` (store/index.ts ~134) and the persist `merge` (~287, comparing the saved date with today). A held day that blocks a due rollover logs once per hold (a store-local `heldLogged` flag, reset in `releaseDay`; `ensureToday` runs every second). `category` when `completeActiveCategory` completes one (`memory completed at N s; attention unlocked` or `day complete`).
- [ ] **Step 3:** `CategorySummary` logs `summary` once per mount: each skill's score, the number of rounds counted, and the number of today's rounds in that category left out, split by reason (helped, not finished, extra or test), read with one extra unfiltered query only when the log is enabled.
- [ ] **Step 4: Run** `npm test`. Expected: only the three 30 s timer failures.

### Task 4: GameShell, the panel and docs

**Files:**
- Create: `src/components/dev/DecisionPanel.tsx`
- Modify: `src/components/GameShell.tsx`, `src/main.tsx` (mount), `package.json` + `package-lock.json` (1.53.0), `CLAUDE.md` (one paragraph), the spec (Task 3 wording below)

- [ ] **Step 1: GameShell.** Compute the clock reason in the ticker effect's body, before its early return (the paused, helped and level-jumper cases never reach the interval), and each second inside the interval for idle and category; keep the last reason in a ref (per round, so a new round logs `counting` again); on unmount set `clock: 'no board'`. Reasons, first match: first match of `category not open` (`!creditsTime`), `level jumper`, `helped`, `exit dialog`, `hidden tab`, `rotate screen`, `idle 30 s`, else `counting` (`studying` noted as `counting (study phase)`). `setLive({ clock, category, seconds, target: CATEGORY_SESSION_SECONDS, game, level, failStreak })`; log `clock` only when the reason changes. At round end log `round` as the first statement after the `completedRef` guard (before `advanceLadder` writes its `ladder` line) with `explainOutcome(gameId, result.metrics)`; in `confirmExit` log `round: left` with the reported leave outcome (Free Me: unsolved = fail) or `left, no move`; then `explainNoMove` when a move is skipped (helped, debug, second trip, Picture Postcard), and `category` when `willComplete()` is true (`crossed N s >= target at round end`). On help, log `help` with the board second. On mount, read today's `failStreak` for ladder games into the live state (one Dexie read, dev only).
- [ ] **Step 2: `DecisionPanel`.** Mounted in `main.tsx` beside `<App />`, renders nothing unless `debugAllowed(activeProfile)`. Collapsed to the DEV tab by default; the tab and Alt+Shift+D toggle (remembered in `sessionStorage`). Top: category and credited seconds read from `useAppStore`, the rest from the live state; below: the log via `useSyncExternalStore`, kind as a coloured tag. Clear and Copy buttons.
- [ ] **Step 3: Docs and version.** CLAUDE.md: a "Dev decision panel (since v1.53.0)" paragraph. Spec: record the reviewed calls (Alt+Shift+D and the DEV tab, the outcome being the game's own, where score lines appear). Version 1.53.0.
- [ ] **Step 4: Verify.** `npm test` (only the timer failures), `npm run lint` (28 problems as before), `npm run build`.
- [ ] **Step 5: Smoke test** (`npm run dev`, desktop, test profile, Playwright): the DEV tab and Alt+Shift+D open and close the panel; 30 s on Shopping List gives clock lines only on change; idle 30 s shows `idle 30 s`; the exit dialog shows `exit dialog`; finishing a round logs the judgment before the ladder line; leaving Free Me logs `left` and the fail; 4 taps on the plate log help; Copy puts text on the clipboard; a refresh keeps the log; a non-test profile in a production build (`npm run preview`) shows no panel.
