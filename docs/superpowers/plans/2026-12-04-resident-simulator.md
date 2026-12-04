# Resident Simulator Implementation Plan

**Date**: 2026-12-04
**Content Type**: Implementation plan
**Revised**: 2026-12-04, owner rule: the app is not changed for the simulator. No game file, ladder, movement or ledger file is modified.
**Revised again**: 2026-12-04, after the game designer review (spec section 0). Changes to the tasks below:
- **Task 0 (done 2026-12-04):** `src/lib/sim/rng.ts` (`mulberry32`, `fork`), `src/lib/sim/staircase.ts` (rules, `stepRule`, `equilibriumClearRate`, `simulateDays`), `scripts/sim-rules.ts`, `docs/sim/2026-12-04_movement-rules-analysis.md`. Task 2's `stepLevel` becomes `stepRule` from `staircase.ts`, and variants name a rule by `RuleId`; drop `failsToStepDown`.
- **Task 1:** profiles `typical` and `mci` only, plus `perfectBot` and `weakBot`; traits add `frustrationPerFail`, `leaveChanceAfterFails`, `staffHelpChance`, `firstPlayConfusion`, `dayToDaySd`, and a per-game power-law `learning`; drop `attendance` and `learningPerDay`.
- **Task 3-8 order:** Baggage Sort, Free Me, Tiffin Time, Station Master, Shopping List, Spot Focus. Free Me's policy is a "move the blocker" heuristic with the reset policy as a swept parameter. Baggage adds accidental early drops.
- **Task 9:** variety default `'stay'`; tile choice and leave-to-Home modelled; `days` default 5; start levels per variant (`'one' | 'yesterdayMinus'`, drop 1-3, per-game overrides).
- **Task 11:** day-feel metrics as listed in spec section 0.3; `TARGETS` per game and profile as in 0.5; every `Flag` gets `kind: 'structural' | 'assumption'`; add `sensitivity(...)` sweep (+/-30% per trait) listing flags that flip.
- **New Task 13:** `docs/sim/<date>_pilot-predictions.md` written from the baseline run before 14 Dec (rounds per category, first-fail round, round time, day-1 level, per game), with a comparison table to fill from the pilot.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A headless simulator that plays the six daily games as synthetic care-home residents through the app's real rules, ladders and session ledger, and writes a balance report per variant.

**Architecture:** Pure engine in `src/lib/sim/` (profiles, player models, one adapter per game, session/day/cohort runners, metrics, report), driven by a `tsx` CLI in `scripts/sim.ts`. Adapters import the games' existing logic modules unchanged. The few rules that exist only in game screens (`index.tsx`) are re-written in `src/lib/sim/rules/`, and a drift test fails when the screen's version changes. Variants (ladder overrides, step-down rule, start level, idle pause) are data.

**Tech Stack:** TypeScript, vitest (node env), tsx. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-04-resident-simulator-design.md`

## Global Constraints

- **The app is not changed for the simulator (owner, 2026-12-04).** Files changed by this plan: `src/lib/sim/**`, `scripts/sim.ts`, `docs/sim/**`, `package.json` (script + version), `CLAUDE.md`. Nothing else under `src/`.
- Node only, no DOM, no `.tsx` imports; nothing in the app imports `src/lib/sim`.
- The sim never touches Dexie, Zustand or `localStorage`; history and ladder state are passed in.
- All randomness flows from one seeded RNG. Game modules that call `Math.random` directly (for example `generateSpotFocusContent`) get it through a swap of `Math.random` for the run's duration, restored after. Same seed, same `summary.json`.
- Defaults equal today's app: `FAILS_TO_STEP_DOWN = 2`, start level 1 daily, `IDLE_PAUSE_MS = 30000`, `CATEGORY_SESSION_SECONDS = 600`. Import these, never retype them.
- Run budget: 50 residents x 4 profiles x 30 days, one variant, under 5 minutes.
- Release protocol (CLAUDE.md): lint adds no errors (baseline 29), `npm test` green, `npm run build` passes. Version **1.48.0**. The owner commits on request, so steps say "checkpoint". Commit v1.47.0 before starting.
- Reports go to `docs/sim/<YYYY-MM-DD>_<variant>/` and start with **Date** and **Content Type** lines. Never use the em dash in written copy.
- Every profile value carries an `// assumption:` comment (spec section 6).

## Review Focus

1. **A round that never ends** (never gives up in Spot Focus, never solves Free Me, never presses READY): every adapter stops at `ROUND_CAP_S = 900` and sets `timedOut: true`; the report counts them. Tests in Task 3 and each adapter's "stuck player" case.
2. **State leaking between simulated residents** (`secondTrip.ts` keeps a module-level `visits` Map; `visitMemory.ts` likewise): the sim never resets app modules; it gives every visit a unique id (`<residentId>:<day>:<category>:<n>`), so no two residents share state. Test in Task 10: interleaved residents equal each run alone.
3. **Hidden `Math.random` calls** inside game modules: the `Math.random` swap plus a determinism test that fails if any value differs between two runs. Test in Task 10.
4. **Bad variant data** (unknown game id, level past the ladder length, unknown param key): `loadVariant` throws naming the offending path. Test in Task 2.
5. **Empty cells in the report** (no rounds at some level, a resident who never attends): rates print as `-`, never `NaN`. Test in Task 11.

---

## File map

| File | Responsibility |
|---|---|
| `src/lib/sim/rng.ts` | Seeded RNG (`mulberry32`), `fork(seed, label)`, samplers, `withSeededMathRandom(rng, fn)` |
| `src/lib/sim/types.ts` | `SimRound`, `GameAdapter`, `PlayerModel`, `RoundContext` |
| `src/lib/sim/profiles.ts` | Four profiles, cohort shares, `sampleResident` |
| `src/lib/sim/player.ts` | `playerFor` (traits + fatigue + learning) |
| `src/lib/sim/variant.ts` | `Variant`, `BASELINE`, `loadVariant`, `paramsFor`, `stepLevel` |
| `src/lib/sim/rules/*.ts` | The sim's copies of screen-only rules, one file per game, each with a source reference |
| `src/lib/sim/adapters/*.ts` | One adapter per game |
| `src/lib/sim/session.ts` | Category, day and cohort runners |
| `src/lib/sim/metrics.ts`, `targets.ts`, `report.ts` | Aggregation, balance targets and flags, Markdown/CSV/JSON |
| `src/lib/sim/__tests__/drift.test.ts` | Fails when a copied screen rule changes in the game |
| `scripts/sim.ts` | CLI |

## How the screen-only rules are copied (Tasks 4-8)

Each `src/lib/sim/rules/<game>.ts` holds:
- the copied constants and small functions, each with a comment `// copy of <path>:<lines>`;
- `export const SOURCE = { file: '<path>', anchors: [...], hash: '<sha1>' }`.

`drift.test.ts` does two checks per game, reading the game files as text with `node:fs`:
1. **Constants:** a regex finds each copied constant in the screen file (for example `/HINT_MS\s*=\s*(\d+)/`) and asserts it equals the sim's value. Constants already exported from a `.ts` module (`GIVE_UP_DELAY_S` in `SpotFocus/timing.ts`, `hintUnlocksAt` in `ladders/freeMe.ts`, `IDLE_PAUSE_MS`) are imported, not copied.
2. **Logic:** the text between two anchor strings in the screen file (for example from `const handleTap` to `const handleGiveUp`) is whitespace-normalised and hashed; the test compares it with `SOURCE.hash`. On failure it prints: `<game> screen rules changed in <file>; re-check src/lib/sim/rules/<game>.ts, then update its hash`.

---

## Phase A: engine core and game adapters

### Task 1: RNG, types, profiles, player model

**Files:**
- Create: `src/lib/sim/rng.ts`, `src/lib/sim/types.ts`, `src/lib/sim/profiles.ts`, `src/lib/sim/player.ts`
- Test: `src/lib/sim/__tests__/rng.test.ts`, `src/lib/sim/__tests__/profiles.test.ts`

**Interfaces:**
- Produces:
  - `type Rng = () => number`; `mulberry32(seed: number): Rng`; `fork(seed: number, label: string): Rng`
  - `normal(rng, mean, sd): number`; `logNormalMs(rng, medianMs, spread): number`
  - `withSeededMathRandom<T>(rng: Rng, fn: () => T): T` (swaps `Math.random`, restores in `finally`)
  - `type ProfileId = 'sharp' | 'typical' | 'mci' | 'frail'`
  - `interface Traits { motorMs; dragErrorPx; searchMsPerItem: { bold; medium; subtle }; falseTapRate; memorySpan; decayPerSecond; similarityConfusion; planningDepth; moveMs; multitaskSlots; reactMs; studyMsPerItem; readyBias; persistenceS; fatiguePerMin; idleChancePerMin; idleLengthS; learningPerDay; attendance }` (all `number`)
  - `PROFILES: Record<ProfileId, { label: string; share: number; traits: TraitDistributions }>`
  - `sampleResident(profile: ProfileId, rng: Rng, id: string): Resident` (`Resident = { id; profile; traits: Traits }`)
  - `playerFor(r: Resident, day: number, minutesIntoDay: number, rng: Rng): PlayerModel` (`PlayerModel = { traits; rng; tapMs(): number; searchMs(salience: 'bold'|'medium'|'subtle'): number; recalls(item: number, ofSpan: number, heldSeconds: number, similar: boolean): boolean }`)

- [ ] **Step 1: Write the failing tests**
  - `mulberry32(1)` gives the same first 5 values twice; `fork(1,'a')` differs from `fork(1,'b')`.
  - `withSeededMathRandom` restores the original `Math.random`, also when `fn` throws.
  - Shares: sharp 0.2, typical 0.4, mci 0.3, frail 0.1 (sum 1).
  - Over 1,000 sampled residents: median `memorySpan` 6 / 5 / 4 / 3; median `motorMs` within 800-2500 and rising sharp to frail; `searchMsPerItem` ratios to sharp about 1 / 1.3 / 1.8 / 2.5 (within 10%); `decayPerSecond` rising sharp to frail.
  - Fatigue: median `tapMs()` at 25 minutes into the day > at 0.
  - Learning: day 20 recall rate >= day 0; day 200 equals day 60 within 1% (capped).
- [ ] **Step 2: Run** `npx vitest run src/lib/sim/__tests__` - Expected: FAIL, modules missing.
- [ ] **Step 3: Implement.** `recalls`: p = clamp01(spanFactor(item, ofSpan) * exp(-decayPerSecond * heldSeconds) * (similar ? 1 - similarityConfusion : 1)), where spanFactor is 1 while `ofSpan <= memorySpan` and falls off linearly beyond it.
- [ ] **Step 4: Run** - Expected: PASS.

### Task 2: Variants and the sim's step rule

**Files:**
- Create: `src/lib/sim/variant.ts`
- Test: `src/lib/sim/__tests__/variant.test.ts`

**Interfaces:**
- Consumes: `ladderParams`, `ladderLength`, `LADDER_VERSION` (`src/lib/ladders/index.ts`), `nextLevel`, `FAILS_TO_STEP_DOWN` (`src/lib/ladders/movement.ts`)
- Produces:
  - `interface Variant { name: string; ladderOverrides?: Record<string, Record<number, Record<string, unknown>>>; failsToStepDown?: number; startLevel?: 'one' | 'yesterdayMinus'; startLevelDrop?: number; idlePauseMs?: number; sessionSeconds?: number; variety?: 'alternate' | 'random' | 'favourite' }`
  - `BASELINE: Variant` = `{ name: 'baseline', failsToStepDown: FAILS_TO_STEP_DOWN, startLevel: 'one', startLevelDrop: 0, idlePauseMs: IDLE_PAUSE_MS, sessionSeconds: CATEGORY_SESSION_SECONDS, variety: 'alternate', ladderOverrides: {} }`
  - `loadVariant(raw: unknown): Variant` (throws naming the bad path)
  - `paramsFor(gameId: string, level: number, v: Variant): unknown`
  - `stepLevel(s: LadderPosition, outcome: RoundOutcome, maxLevel: number, failsToStepDown: number): LadderPosition` (calls the app's `nextLevel` when `failsToStepDown === FAILS_TO_STEP_DOWN`; its own copy of the same rule otherwise)

- [ ] **Step 1: Write the failing tests**
  - For every level 1-30, streak 0-1, each outcome: `stepLevel(s, o, 30, 2)` deep-equals `nextLevel(s, o, 30)`.
  - `stepLevel({level:5,failStreak:2}, 'fail', 30, 3)` -> `{level:4,failStreak:0}`; streak 1 -> `{level:5,failStreak:2}`.
  - `loadVariant({name:'x', ladderOverrides:{nope:{}}})` throws `/ladderOverrides.nope/`; level 99 for `baggage-sort` throws `/baggage-sort.99/`; unknown param key throws naming it.
  - `paramsFor('baggage-sort', 3, {name:'x', ladderOverrides:{'baggage-sort':{3:{bagCount:10}}}})` has `bagCount: 10`, all other keys equal to `ladderParams('baggage-sort', 3)`.
- [ ] **Step 2: Run** `npx vitest run src/lib/sim` - Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** - Expected: PASS.

### Task 3: Adapter harness and Baggage Sort adapter

Baggage Sort's rules are all in logic files, so it needs no copied rules and proves the adapter interface.

**Files:**
- Create: `src/lib/sim/adapters/harness.ts`, `src/lib/sim/adapters/baggageSort.ts`, `src/lib/sim/rules/baggageSort.ts` (screen durations only)
- Test: `src/lib/sim/__tests__/baggageSort.adapter.test.ts`, start `src/lib/sim/__tests__/drift.test.ts`

**Interfaces:**
- Consumes: `dealSchedule` (`BaggageSort/round.ts:66`), `createSim` (`sim.ts:94`) and its `advance`, `grab`, `moveTo`, `release`, `metrics`; `laneX`, `stopY` (`lanes.ts`); `baggageSortOutcome` (`lib/roundOutcome.ts:74`); `isIdleSecond`, `IDLE_PAUSE_MS` (`lib/idleClock.ts`)
- Produces:
  - `interface SimRound { gameId: string; level: number; outcome: RoundOutcome; metrics: Record<string, unknown>; boardSeconds: number; studySeconds: number; idleSeconds: number; fixedSeconds: number; actions: number; gaveUp: boolean; timedOut: boolean }`
  - `interface RoundContext { visit?: { id: string; round: number }; freeMeHistory?: PuzzleHistory; idlePauseMs: number }`
  - `interface GameAdapter { gameId: string; category: GameCategory; playRound(level: number, v: Variant, p: PlayerModel, rng: Rng, ctx: RoundContext): SimRound }`
  - `harness.ts`: `ROUND_CAP_S = 900`; `idleSplit(p: PlayerModel, boardSeconds: number, studySeconds: number, idlePauseMs: number): { idleSeconds: number; creditedSeconds: number }`
  - `rules/baggageSort.ts`: `END_SOUND_MS = 500`, `END_CARD_MS = 900` (copy of `BaggageSort/index.tsx:25-27`)

- [ ] **Step 1: Write the failing tests**
  - Perfect bot (zero motor time, no drag error, instant reaction) clears level 1 and level `ladderLength('baggage-sort')`.
  - Random-lane bot ends on lives at level 10 in at least 9 of 10 seeds.
  - Same seed twice -> identical `SimRound`.
  - Every round's `outcome` equals `baggageSortOutcome(metrics)` over a 20-round run.
  - Frozen bot (never grabs) ends with `timedOut: false` before `ROUND_CAP_S`.
  - `idleSplit` with one forced 60 s pause outside study and `idlePauseMs` 30000 marks 30 s idle; study seconds are never idle.
  - Drift: `END_SOUND_MS` and `END_CARD_MS` match `BaggageSort/index.tsx`.
- [ ] **Step 2: Run** - Expected: FAIL.
- [ ] **Step 3: Implement.** Policy: grab the noticed bag nearest the belt end (after `reactMs`), aim at `laneX` of the lane the player believes is right (wrong with probability from `similarityConfusion` and the colour count), miss by `dragErrorPx`. Step the sim at 1/60 s with no-op `SimEvents`.
- [ ] **Step 4: Run** - Expected: PASS.

### Task 4: Tiffin Time adapter

**Files:**
- Create: `src/lib/sim/rules/serveGuests.ts`, `src/lib/sim/adapters/serveGuests.ts`
- Test: `src/lib/sim/__tests__/serveGuests.adapter.test.ts`, add Tiffin to `drift.test.ts`

**Interfaces:**
- Consumes: `createInitialState`, `tick`, `tapDish`, `guestsHandled` (`ServeTheGuests/model.ts`), `serveGuestsOutcome`
- Produces (rules file, copy of `ServeTheGuests/index.tsx:56, 72-74, 93-104`): `roundConfigFrom(params): { config: RoundConfig; maxItemsPerGuest: number; mix: unknown }`, `TICK_MS = 100`, `MAX_DT = 0.5`

- [ ] **Step 1: Failing tests** - `roundConfigFrom(ladderParams('serve-guests', n))` for n = 1, 10 and the top level equals expected objects worked out by hand from `index.tsx`; perfect bot clears level 1; a bot with `multitaskSlots: 1` and slow `reactMs` has walkouts at the top level; outcome equals `serveGuestsOutcome(...)`; drift hash over `index.tsx` lines from the `DEFAULT_PARAMS` anchor to the end of the config mapping.
- [ ] **Step 2: Run** - FAIL.
- [ ] **Step 3: Implement.** `tick(state, 0.1, ...)` loop; the player taps the ready or most urgent dish among the `multitaskSlots` it watches, after `reactMs`.
- [ ] **Step 4: Run** - PASS.

### Task 5: Station Master adapter

**Files:**
- Create: `src/lib/sim/rules/stationMaster.ts`, `src/lib/sim/adapters/stationMaster.ts`
- Test: `src/lib/sim/__tests__/stationMaster.adapter.test.ts`, add to `drift.test.ts`

**Interfaces:**
- Consumes: `createRound`, `startRound`, `tap`, `settle`, `isDone`, `roundMetrics` (`TrainYard/round.ts`), `paletteFor` (`palette.ts`), `stationMasterOutcome`
- Produces (copy of `TrainYard/index.tsx:42-51, 216-300`): `DISPATCH_MS = { arm: 50, arrive: 1000, run: 1200, feedback: 1700, back: 1000, endSound: 500 }`, `studyMs(p): number` = `stationCount * signMsPerStation + retentionHoldMs`, `tapBusyMs(result: 'correct' | 'wrong'): number`

- [ ] **Step 1: Failing tests** - `tapBusyMs('correct') === 2900`, `tapBusyMs('wrong') === 3900`; perfect-memory bot clears the top level; span-3 bot fails at 8 stations in most seeds; `studySeconds === studyMs(p) / 1000`; retry after a wrong tap follows the screen's rule; drift: each `DISPATCH_MS` value matches its constant in `index.tsx`, and a hash over the dispatch chain.
- [ ] **Step 2: Run** - FAIL.
- [ ] **Step 3: Implement.** Per train: `recalls(stationIndex, stationCount, heldSeconds, similarColours)`.
- [ ] **Step 4: Run** - PASS.

### Task 6: Spot Focus adapter

**Files:**
- Create: `src/lib/sim/rules/spotFocus.ts`, `src/lib/sim/adapters/spotFocus.ts`
- Test: `src/lib/sim/__tests__/spotFocus.adapter.test.ts`, add to `drift.test.ts`

**Interfaces:**
- Consumes: `generateSpotFocusContent` (`lib/contentGenerators/spotFocus.ts:92`, called inside `withSeededMathRandom`), `GIVE_UP_DELAY_S` (`SpotFocus/timing.ts:6`, imported), `spotFocusOutcome`
- Produces (copy of `SpotFocus/index.tsx:57-58, 149-197`): `SpotState { found: Set<string>; falseTaps: number; gaveUp: boolean; findTimesMs: number[] }`, `tapCell(s, cellKey, isDifference, atMs): SpotState` (re-tapping a found cell counts nothing), `FOUND_MS = 700`, `REVEAL_MS = 1500`

- [ ] **Step 1: Failing tests** - a false tap increments `falseTaps`; a repeat find changes nothing; perfect bot clears the top level with zero false taps; a bot with `persistenceS: 50` and slow subtle search gives up on high levels (`gaveUp: true`, never before 45 s); outcome equals `spotFocusOutcome(...)`; two runs with one seed give the same board; drift on `FOUND_MS`, `REVEAL_MS` and a hash over `handleTap`..`handleGiveUp`.
- [ ] **Step 2: Run** - FAIL.
- [ ] **Step 3: Implement.** Time per find = `searchMs(salience)` scaled by cell count; false taps at `falseTapRate` per second searched; give up when elapsed >= max(`GIVE_UP_DELAY_S`, `persistenceS`) and no find in the last `persistenceS / 2`.
- [ ] **Step 4: Run** - PASS.

### Task 7: Shopping List adapter

**Files:**
- Create: `src/lib/sim/rules/marketMemory.ts`, `src/lib/sim/adapters/marketMemory.ts`
- Test: `src/lib/sim/__tests__/marketMemory.adapter.test.ts`, add to `drift.test.ts`

**Interfaces:**
- Consumes: `buildRound`, `buildRoundForList`, `scoreRound`, `resultRows` (`MarketMemory/round.ts`), `marketMemoryPerformance`, `recordFirstRound`, `needsSecondTrip`, `requestSecondTrip`, `retentionScore` (`secondTrip.ts`), `marketMemoryOutcome`
- Produces (copy of `MarketMemory/index.tsx:50-52, 266-306, 352-378` and `styles.tsx:84`): `ShopState { picked: string[]; hintsUsed: number }`, `tapCrate(s, itemId, listLength): { state: ShopState; full: boolean }`, `hintFor(remaining: string[], rng): string`, `canFinish(s): boolean`, `shopMetrics(list, s, extras)`, `COVER_MS = 160`, `REVEAL_MS = 120`, `HINT_MS = 3000`

- [ ] **Step 1: Failing tests** - tapping a picked crate unpicks; the cart caps at `listLength`; finishing needs one pick; `shopMetrics` for a known list and picks equals the object worked out by hand from `index.tsx:352-378`; perfect bot clears the top level; span-3 bot fails lists of 7; study time = list length x `studyMsPerItem` x `readyBias`, counted as study; the second trip runs via `needsSecondTrip` with a unique visit id and returns `'hold'`; drift on the constants and a hash over the tap and hint handlers.
- [ ] **Step 2: Run** - FAIL.
- [ ] **Step 3: Implement.** Recall per item: `recalls(i, listLength, seconds from READY to shopping, similarPackaging)`; wrong look-alike picks at `similarityConfusion`; a hint when recalling under half and the level allows hints.
- [ ] **Step 4: Run** - PASS.

### Task 8: Free Me adapter

**Files:**
- Create: `src/lib/sim/rules/freeMe.ts`, `src/lib/sim/adapters/freeMe.ts`
- Test: `src/lib/sim/__tests__/freeMe.adapter.test.ts`, add to `drift.test.ts`

**Interfaces:**
- Consumes: `puzzlesFor` (`bank.ts:31`), `pickPuzzle`, `markPlayed` (`pick.ts`), `parseLevel`, `legalMoves`, `applyMove`, `isSolved` (`model.ts`), `nextBestMove` (`solver.ts:83`), `hintUnlocksAt` (`ladders/freeMe.ts:96`, imported), `clearTheWayOutcome`
- Produces (copy of `ClearTheWay/index.tsx:34-37, 196-317`): `RunState { moves; spent; resets; hintsUsed }`, `afterMove`, `afterReset` (moves fold into `spent`), `hintAvailable(s, minMoves, ratio)` (`moves + spent >= hintUnlocksAt(...)`), `afterHint`, `FREE_ME_MS = { clearBeat: 300, swim: 450, escape: 950 }`

- [ ] **Step 1: Failing tests** - counter rules; `hintAvailable` matches three hand cases from `index.tsx:317`; a bot that always plays `nextBestMove` clears every level with no hints; a depth-1 bot resets or hints on level 30; the history is passed in and returned, never read from Dexie; drift on constants and a hash over the move/reset/hint handlers.
- [ ] **Step 2: Run** - FAIL.
- [ ] **Step 3: Implement.** With probability set by `planningDepth` against the puzzle's remaining optimal moves, play `nextBestMove`, else a random legal move; reset after `persistenceS` without progress; hint when available and stuck. Time per move = `moveMs` + swim/beat.
- [ ] **Step 4: Run** - PASS.

**Phase A checkpoint:** `npm test` green, lint 29, build passes, `git status` shows changes only under `src/lib/sim/`.

---

## Phase B: sessions, report, CLI

### Task 9: Session, day and cohort runners

**Files:**
- Create: `src/lib/sim/session.ts`
- Test: `src/lib/sim/__tests__/session.test.ts`

**Interfaces:**
- Consumes: `ADAPTERS` (registry of Tasks 3-8), `CATEGORY_ORDER`, `shouldCompleteCategory` (`sessionLedger.ts:41`), `shouldMoveLadder` (`movement.ts`), `stepLevel`, `paramsFor`, `playerFor`, `idleSplit`, `needsSecondTrip`
- Produces:
  - `DAILY_GAMES = { memory: ['market-memory','train-yard'], attention: ['spot-focus','baggage-sort'], executive: ['serve-guests','clear-the-way'] }` (test: matches the `inDailySession` games in `gameCatalog.ts`)
  - `runCategory(resident, category, positions: Record<string, LadderPosition>, v, rng, day, minutesIntoDay): CategoryResult` (`{ rounds: SimRound[]; creditedSeconds; wallSeconds; overrunSeconds; positions }`)
  - `runDay(resident, state: ResidentState, v, rng, day): DayResult`
  - `runCohort(opts: { seed: number; days: number; residentsPerProfile: number; variant: Variant; profiles?: ProfileId[] }): CohortResult` (`{ meta: { seed; days; variant; ladderVersion; appVersion }; residents: { resident: Resident; days: DayResult[] }[] }`)

- [ ] **Step 1: Failing tests**
  - A category ends on the first round whose end puts credited seconds >= `v.sessionSeconds`; that round always finishes; `overrunSeconds` = credited - 600.
  - `'alternate'` alternates the two games of a category.
  - The Shopping List second trip runs once when Memory completes after 2+ rounds and does not move the ladder.
  - `startLevel: 'yesterdayMinus', startLevelDrop: 2`, yesterday ending at 7 -> today starts at 5; `'one'` -> 1.
  - Attendance 0 -> a day with no rounds, no error.
  - Same seed -> deep-equal `CohortResult`.
- [ ] **Step 2: Run** - FAIL.
- [ ] **Step 3: Implement.** Seeds: `fork(seed, resident.id)` per resident and `fork(seed, id + ':' + day)` per day, so variants never shift another resident's dice. The whole run is inside `withSeededMathRandom`.
- [ ] **Step 4: Run** - PASS.

### Task 10: Isolation and determinism guard

**Files:**
- Test: `src/lib/sim/__tests__/isolation.test.ts`

- [ ] **Step 1: Write the tests** - residents A and B run interleaved day by day equal A alone and B alone; two full `runCohort` calls with the same seed give byte-identical `JSON.stringify`; `Math.random` is the original function after the run.
- [ ] **Step 2: Run** - fix `session.ts` until PASS (unique visit ids, no shared mutable state in adapters).

### Task 11: Metrics, targets and report

**Files:**
- Create: `src/lib/sim/metrics.ts`, `src/lib/sim/targets.ts`, `src/lib/sim/report.ts`
- Test: `src/lib/sim/__tests__/metrics.test.ts`, `src/lib/sim/__tests__/report.test.ts`

**Interfaces:**
- Produces:
  - `aggregate(c: CohortResult): Metrics` with, per game x profile: `byLevel: { level; rounds; clear; hold; fail; medianWallS; p90WallS }[]`, `settleLevel` (median level days 8-30), `curve: number[]` (median end level per day), `climbBackS`, `failStreaks3Per100`, `gaveUpRate`, `timedOutRate`, `idleShare`; per category x profile: `roundsPer10Min`, `medianOverrunS`
  - `TARGETS = { clearRate: [0.60, 0.75], failStreaks3Per100Max: 5, roundsPerCategoryMin: 3, medianRoundWallS: [60, 180], medianOverrunSMax: 90, typicalClimb30dMin: 5, topNotBeforeDay: 14 }`
  - `flags(m: Metrics): Flag[]` (`Flag = { gameId; profile; rule: keyof typeof TARGETS; value: number; levels?: number[] }`)
  - `renderReport(m, flags, meta, diffAgainst?: { m; flags; name }): string`, `toCsv(c): { rounds: string; sessions: string }`, `toSummaryJson(m, flags): string`

- [ ] **Step 1: Failing tests**
  - A hand-built 10-round `CohortResult` gives the expected clear rate, median and settle level.
  - A level with no rounds renders `-`; the Markdown contains no `NaN`.
  - Clear rate 0.29 at the settle level raises a `clearRate` flag.
  - The report starts with `**Date**:` and `**Content Type**: Simulation report`, shows variant, seed, `LADDER_VERSION`, app version, the profile assumption table and the word "uncalibrated".
  - The diff lists a flag in the base but not the variant under "Cleared".
  - No U+2014 in the output.
- [ ] **Step 2: Run** - FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** - PASS.

### Task 12: CLI, npm script and first runs

**Files:**
- Create: `scripts/sim.ts`, `docs/sim/variants/baseline.json`, `docs/sim/variants/start-yesterday-minus-2.json`, `docs/sim/variants/step-down-after-3.json`
- Modify: `package.json` (`"sim": "tsx scripts/sim.ts"`, version `1.48.0`), `CLAUDE.md` (command + a short "Resident simulator" section stating the no-app-changes rule and the drift test)

**Interfaces:**
- `npm run sim -- --variant <file> [--compare <file>] [--residents 50] [--days 30] [--seed 1] [--profiles sharp,typical,mci,frail]`
- Writes `docs/sim/<YYYY-MM-DD>_<variant>/report.md`, `rounds.csv`, `sessions.csv`, `summary.json`.

- [ ] **Step 1:** Implement the CLI (`loadVariant`, `runCohort`, `aggregate`, `flags`, `renderReport`, write files, print path and elapsed seconds).
- [ ] **Step 2: Run** `npm run sim -- --variant docs/sim/variants/baseline.json` - Expected: files written, under 300 s.
- [ ] **Step 3: Validation** (spec section 5), recorded in the baseline report's appendix:
  - Monotonic: sharp's settle level >= typical >= mci >= frail in every game; breaks listed.
  - Ladder order: for a fixed typical resident, clear rate never rises more than 10 points from one level to the next; breaks name the anchors.
  - Cross-check: Baggage Sort typical settle clear rate shown next to the Baggage report's ~29%.
- [ ] **Step 4: Run** the two other variants with `--compare docs/sim/variants/baseline.json`.
- [ ] **Step 5:** `npm test`, `npm run lint` (29), `npm run build`; `git status` shows no change under `src/` outside `src/lib/sim/`.

**Phase B checkpoint:** the owner reads the baseline report and the two diffs, then decides targets, profiles and which ladder or rule changes to try. Commit as v1.48.0 on request.

---

## Phase C (after the pilot, not built now)

`npm run sim:calibrate` reads exported `round_ended` events (`docs/2026-12-03_tracking-plan.md`), compares per-level clear rates and round times with the sim, and fits trait medians per profile. Its own spec once real events exist.
