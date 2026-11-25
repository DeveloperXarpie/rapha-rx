# Station Master Revamp Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Train Yard board with the revamped Station Master: 3-8 coloured stations, grey recall, one train at a time with unlimited retries, scored on first-tap Association and wrong-tap Sequence, on a numbered ladder.

**Architecture:** Rebuild under the same game id `train-yard`. Rules live in a pure, tested round model (`round.ts`) and layout module (`geometry.ts`); the React board only renders and animates them. The game joins the shared v2 machinery: ladder (`src/lib/ladders/`), round outcome with Replay (`roundOutcome.ts`), round log and skill scores (`scoring/measures.ts`).

**Tech Stack:** React 18 + TypeScript, Vite, vitest (node env, pure modules only), Python + Pillow/numpy for asset slicing, exceljs via `scripts/ladders-sheet.ts`.

**Spec:** `docs/superpowers/specs/2026-11-24-station-master-revamp-design.md` (approved 2026-11-24). Read it first; section numbers below refer to it.

## Global Constraints

- Game id stays `train-yard`; display name stays "Station Master"; folder stays `src/games/memory/TrainYard/`.
- Station count 3-8; one train per station, each colour once per round; random arrival order; no back-to-back repeat of the colour-to-position assignment.
- A station with its train stays grey and tappable; tapping it is a wrong tap. Retries unlimited; no hint; no hearts; no RESET.
- Outcome thresholds on `firstTryCorrect / totalTrains`: clear at `>= 0.75`, fail at `< 0.50`, else hold.
- Sequence per round = `1 - sum(min(wrong_i, N-1)) / (totalTrains * (N-1))`; Association = `firstTryCorrect / totalTrains`; both 0-100.
- Art follows `station-master-new-assets/` and the deck, overriding the project's shared game chrome for this game only. Touch targets stay >= 80 px.
- No grey station may differ from another; no engine stays visible in a station; stations stay grey until the round-end reveal.
- en, hi and kn locale entries for every new string; `t('key', 'Fallback')` everywhere.
- **Do not commit `src/lib/sessionLedger.ts` (the 30 s test timer) or `package-lock.json`.** Stage paths explicitly. The two `sessionLedger.test.ts` failures from the 30 s timer are expected.
- Release protocol (CLAUDE.md): one commit for the whole plan at the end, `package.json` bumped to **1.43.0**, lint error count not above 28, `npm test` passing apart from the two timer tests, `npm run build` clean.
- `LADDER_VERSION` bumps to `'0.3'`.

## Review Focus

1. **A resident taps fast while a train is moving or a card is up.** Expected: taps ignored, nothing counted. Test in Task 2 (`ignores taps while busy`).
2. **A resident keeps tapping the same wrong station for one train.** Expected: every tap counts as wrong in `wrongTaps`, but Sequence caps that train at N-1. Tests in Task 2 and Task 3.
3. **The tab is hidden or the exit dialog opens mid-train.** Expected: the animation timers do not fire a tap or skip a train; the round resumes where it was. Covered by the board using `later()`-style cancellable timers keyed to phase (Task 6, manual check 6).
4. **Old round-log rows (`firstTryCorrect`, `totalTrains`, no `wrongTaps`) reach the scorecard.** Expected: Association scores, Sequence left out (not 0). Test in Task 3.
5. **A 360 px phone at 8 stations.** Expected: every station's hit area >= 80 px and none overlap. Test in Task 4.

---

### Task 1: Inputs committed to their places, assets sliced

**Files:**
- Move: `station-master-new-assets/*` to `assets-src/Station_Master_Assets/` (a plain move: the folder is untracked), then remove the empty `station-master-new-assets/`
- Move: `docs/New Station Master_ Flow and visuals.pdf` stays where it is (tracked in the final commit)
- Create: `scripts/slice_station_master_assets.py`
- Create: `public/station-assets/` (output)

**Interfaces:**
- Produces, in `public/station-assets/`: `background.jpg`; `station-{cyan,pink,purple,yellow,red,blue,green,orange}.png`; `station-grey.png`; `engine-{same 8}.png`; `signal-green.png`, `signal-red.png`; `tree.png`, `bush.png`, `flowers.png`, `rock.png`, `grass.png`; `btn-back.png`, `btn-sound.png`; `track-straight.png`, `track-diag-left.png`, `track-diag-right.png`, `track-y.png`; and `manifest.json` listing each file's pixel width and height.
- Produces: the script's printed crop boxes and the 8 colours' mean body hex (used by Task 5's palette).

- [ ] **Step 1: Write the script** in the house style of `scripts/slice_spot_focus_assets.py` (module docstring explains the method; run from repo root; prints every crop box).
  - Find sprites by alpha-channel connected components on the sheet, then assign them to the sheet's four rows by y.
  - Row 1 (tracks): keep one straight, the two diagonals and one Y. Row 2: the 8 stations, left to right cyan, pink, purple, yellow, red, blue, green, orange. Row 3: the 8 engines in the same order. Row 4: signals, scenery, back and sound buttons. The sheet's cream pill and green bar are **not** exported (drawn in CSS so they can carry translated text).
  - **Yellow**: shift the yellow station's and engine's hue toward lemon (greener, lighter) in HSV, roof and body pixels only (saturation > 0.35), leaving the stone and outline alone.
  - **Grey**: build `station-grey.png` from the cyan station: desaturate the roof and sign pixels to a single mid grey (`#9AA0A6`, same luminance for every pixel that was roof), keep the stone arch as is.
  - **Check**: compute each station's mean roof colour in CIELAB and assert every pair has ΔE76 >= 25; exit non-zero and print the pair if not. Same for engines.
  - Save `Station_background.png` as `background.jpg` (quality 88).
- [ ] **Step 2: Run it**

  Run: `python scripts/slice_station_master_assets.py`
  Expected: prints crop boxes and 8 hex values, "all pairs distinct", exit 0, files above present.
- [ ] **Step 3: Look at them.** Open `public/station-assets/station-yellow.png`, `station-orange.png`, `engine-yellow.png`, `engine-orange.png`, `station-grey.png` and confirm yellow and orange read differently and grey carries no colour.

---

### Task 2: The round model

**Files:**
- Create: `src/games/memory/TrainYard/round.ts`
- Test: `src/games/memory/TrainYard/__tests__/round.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export const STATION_COLOURS = ['cyan','pink','purple','yellow','red','blue','green','orange'] as const;
  export type StationColour = typeof STATION_COLOURS[number];
  export interface RoundSetup { stationColours: StationColour[]; trainOrder: StationColour[] } // stationColours[i] = colour at position i
  export function createRound(stationCount: number, rng: () => number, previous?: StationColour[]): RoundSetup;
  export interface TrainLog { colour: StationColour; station: number; attempts: number }
  export interface RoundState { setup: RoundSetup; current: number; attempts: number; log: TrainLog[]; wrongTaps: number; busy: boolean }
  export function startRound(setup: RoundSetup): RoundState;
  export type TapResult = 'correct' | 'wrong' | 'ignored';
  export function tap(state: RoundState, position: number): { state: RoundState; result: TapResult };
  export function settle(state: RoundState): RoundState; // clears busy after the animation
  export function isDone(state: RoundState): boolean;
  export interface StationMasterMetrics { firstTryCorrect: number; totalTrains: number; wrongTaps: number; stationCount: number; trains: TrainLog[] }
  export function roundMetrics(state: RoundState): StationMasterMetrics;
  ```
  `tap` sets `busy: true` on every non-ignored result; the board calls `settle` when the animation and card finish. On `correct` it appends `{ colour, station: position, attempts: attempts + 1 }` and advances `current`.

- [ ] **Step 1: Write the failing tests**

  ```ts
  describe('createRound', () => {
    it('uses N distinct colours, one train each, for N = 3..8', ...);       // stationColours.length === N, Set size N, trainOrder is a permutation of stationColours
    it('never repeats the previous assignment', ...);                       // 200 seeded runs with previous = last result: never deep-equal
    it('picks colours from STATION_COLOURS only', ...);
  });
  describe('tap', () => {
    it('counts a correct first tap', ...);              // tap right position -> 'correct', log[0].attempts === 1
    it('counts every wrong tap, including a repeat of the same station', ...); // wrong, settle, same wrong, settle, right -> wrongTaps 2, attempts 3
    it('counts a tap on a finished station as wrong', ...);  // finish train 1, then for train 2 tap train 1's station -> 'wrong'
    it('ignores taps while busy', ...);                 // tap then tap again before settle -> 'ignored', no counters move
    it('ignores taps after the round is done', ...);
  });
  describe('roundMetrics', () => {
    it('reports first-try trains, totals and the per-train log', ...); // 4 stations, attempts [1,3,1,2] -> firstTryCorrect 2, wrongTaps 3, totalTrains 4, stationCount 4
  });
  ```
- [ ] **Step 2: Run** `npx vitest run src/games/memory/TrainYard/__tests__/round.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement `round.ts`.** Pure, no React. `createRound` shuffles with the given `rng` (Fisher-Yates, reuse `shuffled`'s logic but seeded) and redraws while the result equals `previous`.
- [ ] **Step 4: Run** the same command. Expected: PASS.

---

### Task 3: Outcome and skill scores

**Files:**
- Modify: `src/lib/roundOutcome.ts` (THRESHOLDS, new function, `SAME_LEVEL_ON_FAIL`)
- Modify: `src/lib/scoring/measures.ts:67-69`
- Test: `src/lib/__tests__/roundOutcome.test.ts`, `src/lib/scoring/__tests__/measures.test.ts`

**Interfaces:**
- Consumes: `StationMasterMetrics` field names from Task 2 (`firstTryCorrect`, `totalTrains`, `wrongTaps`, `stationCount`, `trains[].attempts`).
- Produces: `THRESHOLDS.stationMasterClearAt = 0.75`, `THRESHOLDS.stationMasterFailBelow = 0.5`; `export function stationMasterOutcome(m: { firstTryCorrect: number; totalTrains: number }): RoundOutcome`; `keepsLevelOnFail('train-yard') === true`.

- [ ] **Step 1: Write the failing tests**
  - `stationMasterOutcome`: 3/4 -> `'clear'`; 2/4 -> `'hold'`; 1/4 -> `'fail'`; 4/8 -> `'hold'`; 3/8 -> `'fail'`.
  - `keepsLevelOnFail('train-yard')` is `true`; update the existing `roundOutcome.test.ts:52-53` expectations so `train-yard` behaves like the other ladder games (moves only on a clear).
  - `skillScores('train-yard', ...)`:
    - rounds `{ firstTryCorrect: 2, totalTrains: 4, stationCount: 4, trains: attempts [1,3,1,2] }` -> `association 50`, `sequences 75` (wrong 0,2,0,1 capped at 3; 1 - 3/12).
    - one train with 9 wrong taps at 4 stations counts as 3: attempts [10,1,1,1] -> `sequences 75`.
    - two rounds pool: sum capped wrongs over sum of `totalTrains * (stationCount-1)`.
    - an old row `{ firstTryCorrect: 3, totalTrains: 4 }` (no `trains`) -> `{ association: 75 }` only, no `sequences` key.
- [ ] **Step 2: Run** `npx vitest run src/lib/__tests__/roundOutcome.test.ts src/lib/scoring/__tests__/measures.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Add `'train-yard'` to `SAME_LEVEL_ON_FAIL` and fix its comment. In `measures.ts`, `sequences` pools only rounds whose `trains` is an array; remove the "waits for staggered arrival" comment.
- [ ] **Step 4: Run** the same command. Expected: PASS. Then `npm test`: only the two timer failures.

---

### Task 4: Geometry for 3-8 stations

**Files:**
- Rewrite: `src/games/memory/TrainYard/geometry.ts`
- Test: `src/games/memory/TrainYard/__tests__/geometry.test.ts`; keep `src/lib/__tests__/boardFit.test.ts` and `portraitColumn.test.ts` passing (they import `CANVAS_W`, `CANVAS_H`, `SAFE_X` and the fit constants from this file)

**Interfaces:**
- Produces: `CANVAS_W = 941`, `CANVAS_H = 1672` (the background's size); `SAFE_X`, `GROUND` as `useStageScale` and `boardFit.test.ts` expect; `HEADER` (back button, pill, sound button boxes); `JUNCTION: {x, y}`; `TRAIN_WAIT: {x, y}`; `SIGNALS: [{x,y},{x,y}]`; and
  ```ts
  export interface StationSlot { x: number; y: number; w: number; h: number; row: 0 | 1 } // centre-bottom of the arch
  export function stationLayout(count: number): StationSlot[];
  export function trackPath(slot: StationSlot): { x: number; y: number }[]; // polyline JUNCTION -> station mouth
  ```

- [ ] **Step 1: Write the failing tests** for every `count` in 3..8:
  - returns `count` slots, all inside `CANVAS_W` x `CANVAS_H` and below `HEADER`;
  - no two slots' boxes overlap;
  - at the board scale a 360 x 640 play box gives (`fitBoard` from `src/lib/fitScale.ts`), every slot's box is >= 80 x 80 CSS px;
  - counts 3-4 use one row; 5-8 use two rows, back row above front row, centred on `CANVAS_W / 2`;
  - every `trackPath` starts at `JUNCTION` and ends at its slot's mouth.
- [ ] **Step 2: Run** `npx vitest run src/games/memory/TrainYard/__tests__/geometry.test.ts src/lib/__tests__/boardFit.test.ts src/lib/__tests__/portraitColumn.test.ts`. Expected: new tests FAIL.
- [ ] **Step 3: Implement.** Take positions from the art reference (`assets-src/Station_Master_Assets/Reference_Colourful Station Memory Game.png`: rows near y 300 and y 600, columns about 160, 365, 575, 780) and the sprite sizes from `manifest.json`. The 5-7 split is your call (spec 9); a back-row station sits in a front-row column so its track runs through that column.
- [ ] **Step 4: Run** the same command. Expected: PASS.

---

### Task 5: Ladder

**Files:**
- Modify: `src/lib/dynamicDifficulty.ts` (replace `TrainYardDynamicParams` and `getTrainYardParams`)
- Modify: `src/lib/ladders/sheet.ts` (new `STATION_MASTER_SHEET`, add to `GAME_SHEETS`)
- Modify: `src/lib/ladders/anchors.generated.ts` (one-time seed, see Step 3)
- Create: `src/lib/ladders/stationMaster.ts`
- Modify: `src/lib/ladders/index.ts` (register, `LADDER_VERSION = '0.3'`)
- Modify: `scripts/ladders-sheet.ts:176` (the "other tabs" note no longer lists Station Master)
- Test: `src/lib/ladders/__tests__/ladders.test.ts`, `src/lib/ladders/__tests__/sheet.test.ts`, `src/lib/__tests__/debugLevels.test.ts:84-85`

**Interfaces:**
- Produces: `export interface StationMasterParams { stationCount: number; signMsPerStation: number; retentionHoldMs: number; similarColours: boolean }` in `dynamicDifficulty.ts`; `ladderParams('train-yard', level)` returns it; `ladderLength('train-yard') === 24`.

- [ ] **Step 1: Write the failing tests** in `ladders.test.ts`:
  - ladder index knows four games, `train-yard` length 24, `LADDER_VERSION` `'0.3'`;
  - anchors kept verbatim (add `['train-yard', SM]` to the `it.each`);
  - guardrails per level: `stationCount` 3-8 and rises by at most 1 per level, never falls; `signMsPerStation` 750-3000 and never rises; `retentionHoldMs` 1000-6000 and never falls; `similarColours` only when `stationCount <= 4`; at most one knob changes per level.
  - `debugLevelFor('train-yard', 30)` is 24 and `(…, 4)` is 4.
- [ ] **Step 2: Run** `npx vitest run src/lib/ladders src/lib/__tests__/debugLevels.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.**
  - `STATION_MASTER_SHEET`: `gameId 'train-yard'`, `tab 'Station Master'` (replaces the 2026-11-11 draft tab in place), `rules 'DIFFICULTY_RULES.md section 3.2'`; columns `stationCount` (stations, 3-8, step 1, up), `signMsPerStation` (ms, 750-3000, step 250, down), `retentionHoldMs` (ms, 1000-6000, step 500, up), `similarColours` (on/off, options), `studyMs` (derived: `stationCount x signMsPerStation`); spec `stationCount` step 1, `signMsPerStation` step 250, `retentionHoldMs` step 500, `similarColours` switch.
  - Seed `STATION_MASTER` in `anchors.generated.ts` exactly in the generator's format, `length: 24`, source `'claude'`, note `'Spec sample.'`, with the spec section 7 anchors (levels 1, 4, 8, 12, 16, 20, 24).
  - If the fill makes two knobs move on one level, add anchors until each level moves one knob (as Spot Focus did); note why in the anchor's `note`.
- [ ] **Step 4: Run** the same command. Expected: PASS.
- [ ] **Step 5: Round-trip the sheet.** Close the workbook in Excel. Run `npm run ladders:export`, then `npm run ladders:import`. Expected: `git diff src/lib/ladders/anchors.generated.ts` shows no change after import (the seed matches the generator), and the workbook's Station Master tab now shows the 24 levels.

---

### Task 6: The board, wired in

**Files:**
- Rewrite: `src/games/memory/TrainYard/index.tsx`, `palette.ts`, `sprites.ts`
- Rewrite or delete: `Blind.tsx`, `Station.tsx`, `TrackLayer.tsx`, `Train.tsx`, `effectModel.ts`, `effects.tsx`, `styles.tsx` (keep a file only if the new board uses it)
- Create: `src/games/memory/TrainYard/FeedbackCard.tsx`, `RoundEndCard.tsx`, `Header.tsx`
- Modify: `src/screens/GameRouter.tsx:169-175` (ladder params; drop `getTrainYardParams` import)
- Modify: `src/components/GameShell.tsx` (own-chrome games; remove the `train-yard` case at `:551`)
- Modify: `public/locales/{en,hi,kn}/common.json`
- Delete: `public/train-assets/` once nothing references it

**Interfaces:**
- Consumes: Task 1 assets, Task 2 round model, Task 3 `stationMasterOutcome`, Task 4 geometry, Task 5 `StationMasterParams`.
- Produces in `GameShell`: `const OWN_CHROME_GAMES = new Set(['train-yard'])`. For those games the shell renders neither its exit button nor its level plate, and the cloned child also receives `chrome: { requestExit: () => void; levelLabel: string }`.
- `onLevelComplete` is called once per round with `completed: outcome !== 'fail'` and `metrics: { outcome, ...roundMetrics(state), studyMs, holdMs: params.retentionHoldMs }`.

- [ ] **Step 1: Palette.** `STANDARD_PALETTE`: the 8 `StationColour`s with `hex` from Task 1's printout and an i18n id each. `SIMILAR_PALETTE`: brick, rust, ochre, olive tinted from the new red, orange, yellow and green sprites; re-tune the CSS filters by eye against the new sprites. `paletteFor(similarColours, count)` throws if `similarColours && count > 4` (the ladder test already forbids it).
- [ ] **Step 2: Shell.** Implement `OWN_CHROME_GAMES` and the `chrome` prop as above; delete `computePerformanceRatio`'s `train-yard` branch (the game is a ladder game now, so the ratio is unused for it).
- [ ] **Step 3: Router.** `train-yard` reads `ladderParams(gameId, level)` when `onLadder`, else the ladder's level 1. `getTrainYardParams` is gone (Task 5).
- [ ] **Step 4: Board.** Phases `study -> hold -> dispatch -> roundEnd` (spec 4.1), timers through one cancellable `later()` helper cleared on unmount and paused with the tab (copy the pattern from `MarketMemory/index.tsx`).
  - Study: coloured stations, pill "Remember the Station Colours", `stationCount x signMsPerStation`.
  - Hold: every station `station-grey.png`, pill "Tap the station for this train", first train runs from the bottom edge to `TRAIN_WAIT`, signals red.
  - Dispatch: tap -> `tap()`; signals green; the engine follows `trackPath`. Correct: station flashes its colour with a glow, `FeedbackCard` "Correct!", engine fades into the arch, `settle()`, next train in. Wrong: station glows red, stays grey, `FeedbackCard` "Oops!", engine reverses to `TRAIN_WAIT`, `settle()`, signals red.
  - Round end: all stations in colour, `RoundEndCard` with the first-tap result in words and one button: Replay when `stationMasterOutcome` is `'fail'`, else Next; the button calls `onLevelComplete`.
  - `Header`: `btn-back.png` calls `chrome.requestExit`; cream pill (CSS) with the instruction; `btn-sound.png` toggles `settings.soundEnabled` through the store's existing settings setter (`SettingsScreen` uses `changeSetting('soundEnabled', v)`); level label small under the pill. Hit areas >= 80 px.
  - Reduced motion (`useReducedMotion`): engines jump instead of running; cards still show.
  - Remember the previous round's `stationColours` across rounds of a visit (module-level `let` keyed by `visit.id`, like `secondTrip.ts`) and pass it to `createRound`.
- [ ] **Step 5: Copy.** New keys under `sm.*` in en, hi and kn: the two instructions, "Correct!", "Oops!", "The {{colour}} train reached the {{colour}} station!", "The {{colour}} train reached the wrong station!", the round-end lines, "Next", "Replay", and `sm.colour.{8 colours + brick, rust, ochre, olive}`. Remove `ty.*` keys nothing references (`rg "ty\." src` to check).
- [ ] **Step 6: Verify.** `npm test` (only the 2 timer failures), `npm run lint` (<= 28 errors), `npm run build` (clean). Then on `npm run dev` at 390 x 844 and 768 x 1024, through `/app/game/train-yard` and the debug jumper at levels 1, 12 and 24:
  1. Study shows N coloured stations; grey stations all look identical.
  2. A wrong tap: red glow, Oops, train backs out, the station never shows its colour.
  3. A correct tap: Correct, the train vanishes into the arch, the station is grey again.
  4. Tapping a finished station counts as wrong.
  5. Finishing a round: colours revealed; 1 of 4 first-tap gives Replay and the same level; 3 of 4 gives Next and the next level.
  6. Hide the tab mid-run and come back; open and cancel the exit dialog mid-run: the round carries on correctly.
  7. With the 30 s timer, crossing completes Memory and the scorecard shows Association and Sequence for Station Master; the summary shows both rings.
  8. No console errors besides the known Amplitude/Firebase noise.

---

### Task 7: Docs, version, commit

**Files:**
- Modify: `docs/redesign-v2/FINAL_SPEC.md` (7.1 Sequence measure, 7.1a Station Master rows, D17 and D24 notes, section 10 row, a new D-number for the 2026-11-24 decisions, tagged [Owner])
- Modify: `docs/redesign-v2/DIFFICULTY_RULES.md` 3.2 (parameters, curation, clear/fail, samples as built; lives and `revealHomeStations` removed; open questions closed)
- Modify: `docs/redesign-v2/README.md` 6a and `docs/redesign-v2/2026-11-18_difficulty-and-game-design-progress.md` sections 3-4
- Modify: `CLAUDE.md` "Difficulty ladders" (four ladder games) and "Round outcome" (Station Master now graded)
- Modify: `package.json` version `1.43.0`

- [ ] **Step 1: Update the docs** as listed; only confirmed items, sources tagged, per the repo's spec-writing rule.
- [ ] **Step 2: Final gates.** `npm test`, `npm run lint`, `npm run build` as in Task 6 Step 6.
- [ ] **Step 3: Commit, staging paths explicitly** (never `git add -A`; `src/lib/sessionLedger.ts` and `package-lock.json` stay out):

  ```bash
  git add package.json CLAUDE.md docs/ assets-src/Station_Master_Assets public/station-assets public/locales \
    scripts/slice_station_master_assets.py scripts/ladders-sheet.ts \
    src/games/memory/TrainYard src/lib/roundOutcome.ts src/lib/scoring src/lib/ladders src/lib/dynamicDifficulty.ts \
    src/lib/__tests__ src/screens/GameRouter.tsx src/components/GameShell.tsx
  git add -u public/train-assets
  git status   # confirm sessionLedger.ts and package-lock.json are unstaged
  git commit -m "feat(v2): Station Master revamp - 3-8 stations, one train at a time, ladder and scoring"
  ```
