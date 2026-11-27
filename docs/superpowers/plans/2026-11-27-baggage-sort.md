# Baggage Sort Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Baggage Sort (`baggage-sort`) into Rapha as the daily-session Attention game in Garden Keeper's place. Port the approved prototype's look, physics and sound, and add 3 lives, a round in thirds, the ladder and the two scores.

**Architecture:** The game rules live in pure, unit-tested modules under `src/games/attention/BaggageSort/`: geometry and lanes, the round model, and physics. A React board drives DOM `<img>` bags on a 941 x 1672 stage. Station Master (`src/games/memory/TrainYard/`) is the pattern to follow: own chrome, `useStageScale`, a round-end card, and `onLevelComplete` with an outcome. The prototype's Web Audio synth becomes a shared engine in `src/lib/audio/`, with the game's sounds in its folder.

**Tech Stack:** React 18, TypeScript, Vite, vitest (node env, no DOM), Web Audio API, Python + Pillow for the asset script, Playwright for the smoke test.

**Spec:** `docs/superpowers/specs/2026-11-27-baggage-sort-design.md`. The prototype being ported is `C:\Users\darkw\AppData\Local\Temp\claude\dec4f018bc4ca7d9\aeb299e3-c5ec-401e-a0c5-94b7a7c6cdcd\scratchpad\baggage-demo\index.html` (v4). It is the reference for every visual, physics and sound constant. Copy it into `docs/baggage-sort/prototype-v4.html` in Task 1, so it outlives the scratchpad.

## Global Constraints

- Never use the em dash in code, comments, copy or docs; use a plain dash.
- Every player-facing message exists in en, hi and kn and is under 10 words (FINAL_SPEC D10). Read it with `t('key', 'English fallback')`.
- Touch targets are at least 80 px on screen. A bag's hit area is padded beyond its art to at least 80 px at the current stage scale.
- Works on phone and tablet (D21). The board scales by height in the portrait column. 941/1672 = 0.563 is under the 0.64 column cap.
- No points on screen and no shaming feedback: no red crosses, no "Wrong!" (spec 2).
- 3 lives per round. Only a wrong-lane drop costs a life (spec 4.2).
- Outcome: `fail` when lives run out; `clear` when the round finished with first-time accuracy >= 0.8; `hold` otherwise (spec 4.3).
- `npm test` has 2 known failures from the deliberate `CATEGORY_SESSION_SECONDS = 30` in the uncommitted `src/lib/sessionLedger.ts`. Nothing else may fail. Do not touch or commit that file, `package-lock.json`, the progress doc or the other untracked docs that are not this work's.
- Lint gate: no new errors over the baseline of 28 (`npm run lint`).
- Never hand-edit `src/lib/ladders/anchors.generated.ts`, except the one-time seed of a new game in Task 4, which follows the v1.43.0 precedent.
- No commits during the tasks. The user commits only when asked (Task 9). The release bumps `package.json` to `1.44.0`.

## Review Focus

1. **Paused mid-round** (exit dialog open or tab hidden, `chrome.paused`): belts, bags, the 2 s bin glow, spawning and music all freeze, and resume without bags jumping. The physics step clamps `dt` to 50 ms (test in Task 6). The board stops its rAF and timers while paused (smoke check in Task 9).
2. **A bag held when the round ends** (lives run out or the last bag bins): the release does nothing, and no record is written after `over`. Test in Task 2: `events after the round is over are ignored`.
3. **A second finger** grabbing another bag while one is held is ignored. Only the first `pointerId` drags (Task 7 step; smoke check in Task 9).
4. **Repeated drops on a full lane** never cost a life. Each one is logged once with `full: true` and counts as right for Self-control. Test in Task 2: `full-lane drops cost no life and are logged as right`.
5. **Leaving mid-round** (back arrow, confirm): the audio stops, rAF and timers are cancelled, and `onLevelComplete` never fires after unmount. Test in Task 5: `stop() is idempotent and silences every bus`. Unmount cleanup is in Task 7, with a smoke check in Task 9.

---

### Task 1: Assets, geometry and lanes

**Files:**
- Create: `scripts/prepare_baggage_sort_assets.py`
- Create: `public/baggage-assets/board.jpg`
- Create: `public/baggage-assets/bag-{tiny,small,medium,large}-{1..7}.png`
- Create: `public/games/splash-baggage.webp`
- Create: `public/games/tile-baggage.png`
- Create: `public/skills/selfControl.webp`
- Create: `docs/baggage-sort/prototype-v4.html`
- Create: `src/games/attention/BaggageSort/geometry.ts`
- Create: `src/games/attention/BaggageSort/lanes.ts`
- Test: `src/games/attention/BaggageSort/__tests__/geometry.test.ts`
- Test: `src/games/attention/BaggageSort/__tests__/lanes.test.ts`

**Interfaces:**
- Produces from `geometry.ts`:
  - `CANVAS_W = 941`, `CANVAS_H = 1672`, `BELT_Y = 634`, `DROP_LINE = 700`, `LANE_TOP = 940`, `BELT_END = 1262`, `BIN_Y = 1394`, `LANE_SCALE = 0.8`.
  - `type Size = 0 | 1 | 2 | 3` (tiny, small, medium, large).
  - `SIZE_NAMES: readonly ['tiny','small','medium','large']`.
  - `BAG_PX: Record<Size, {w:number;h:number}>` = 110x106, 137x138, 165x169, 191x252.
  - `LANES: readonly LaneGeom[]`, where `LaneGeom = { tl:number; tr:number; bl:number; br:number; bin:number; x0:number; x1:number }`, with the prototype values for Tiny, Small, Medium and Large.
  - `laneAt(x:number, y:number): Size | null`: the lane under a stage point at or below `DROP_LINE`, by its `x0..x1` band, else null.
  - `SAFE_X`, `GROUND`: the `useStageScale` options, chosen like TrainYard's.
  - `MIN_BAG_GAP_PX = BAG_PX[3].w + 20`.
- Produces from `lanes.ts`:
  - `MAX_CAPACITY = 3`.
  - `stopY(k:number): number`: k = 0 is `BIN_Y`, k = 1 is `BELT_END`, and later bags stack upward by the prototype's spacing.
  - `type LaneQueue = readonly number[]` (bag indices, front first).
  - `isFull(q:LaneQueue, capacity:number): boolean`.

- [ ] **Step 1:** Write `scripts/prepare_baggage_sort_assets.py`, modelled on `scripts/slice_station_master_assets.py`. It reads from `docs/baggage-sort/Baggage_Sort_assets/` and skips `__MACOSX`.
  - `Airport_Sort_Background.png` becomes `board.jpg` (JPEG q82).
  - `suitcase_crops_alpha/{size}_{n}.png` become `bag-{size}-{n}.png`, optimised PNGs.
  - `StartScreen_Baggage Sort_02.png` becomes `splash-baggage.webp` (q85).
  - The tile placeholder is a centred square crop of the start screen's logo area, resized to the size of `public/games/tile-station.png`.
  - The `selfControl.webp` placeholder is the size of `public/skills/sustainedAttention.webp`: a crop of `bag-large-1` on a transparent ground.
  - Run it and copy the prototype HTML into `docs/baggage-sort/prototype-v4.html`.
- [ ] **Step 2:** Write the failing tests:
  - `laneAt(103, 1100) === 0` and `laneAt(838, 1100) === 3`.
  - `laneAt(470, 600) === null` (above `DROP_LINE`) and `laneAt(10, 1100) === null`.
  - Every lane's `x0 < bin < x1`, and the lanes' bands do not overlap.
  - `stopY(0) === 1394` and `stopY(1) === 1262`. `stopY(k)` strictly decreases, and `stopY(3) > LANE_TOP`, so 3 bags fit under the signs.
  - `isFull([1,2], 2) === true` and `isFull([1], 2) === false`.
- [ ] **Step 3:** Run `npx vitest run src/games/attention/BaggageSort`. Expected: FAIL, modules missing.
- [ ] **Step 4:** Implement `geometry.ts` and `lanes.ts` with the prototype's values.
- [ ] **Step 5:** Run the same command. Expected: PASS.

### Task 2: Round model

**Files:**
- Create: `src/games/attention/BaggageSort/round.ts`
- Modify: `src/lib/dynamicDifficulty.ts` (add `BaggageSortParams`, fields as listed in Task 4)
- Test: `src/games/attention/BaggageSort/__tests__/round.test.ts`

**Interfaces:**
- Consumes: `Size` and `isFull` (Task 1). This task adds `BaggageSortParams` to `dynamicDifficulty.ts`, with the fields listed in Task 4.
- Produces:
  - `LIVES = 3`.
  - `SIZES_IN_PLAY: Record<2|3|4, readonly Size[]> = { 2: [0,3], 3: [0,2,3], 4: [0,1,2,3] }`. This is Claude's call: the most distinct sizes come first.
  - `interface BagSpec { index:number; size:Size; colour:number /* 1-based */; spawnAtMs:number }`.
  - `dealSchedule(p: BaggageSortParams, rng: () => number): BagSpec[]`. There are `p.bagCount` bags, and bag i spawns at `i * p.spawnIntervalMs`. Within each third, sizes are dealt as evenly as the third allows and then shuffled. Colours are uniform on `1..p.colours`.
  - `type BagOutcome = 'hit' | 'wrong' | 'miss'`.
  - `interface DropRecord { bag:number; size:Size; lane:Size; correct:boolean; full:boolean; t:number }`.
  - `interface RoundState { schedule: readonly BagSpec[]; outcome: (BagOutcome|null)[]; laps: number[]; done: boolean[]; drops: DropRecord[]; lives: number; over: null | 'lives' | 'done' }`.
  - `createRound(schedule: readonly BagSpec[]): RoundState`.
  - `drop(s, bag:number, lane:Size, laneFull:boolean, t:number): { state: RoundState; result: 'accepted' | 'full' | 'wrong' | 'ignored' }`.
    - A right lane that is full returns `full`: it is logged with `correct: true, full: true`, sets the outcome to `hit` if none yet, and costs no life.
    - A right lane with room returns `accepted`: outcome `hit` if none yet.
    - A wrong lane returns `wrong`: outcome `wrong` if none yet, and the lives drop by one. At 0 lives, `over = 'lives'`.
  - `reachEnd(s, bag:number, t:number): { state; result: 'lap' | 'lost' | 'ignored' }`. The outcome becomes `miss` if none yet. The first time returns `lap`. The second time returns `lost`, which marks the bag `done`.
  - `binned(s, bag:number): RoundState` marks the bag done. When every bag is done, `over = 'done'`.
  - `progress(s): number` is the share of bags done, 0 to 1.
  - `roundMetrics(s): BaggageSortMetrics` returns `{ bags: {index,size,outcome,t}[]; drops: DropRecord[]; bagCount; hits; firstTimeAccuracy; livesLeft; endedOnLives: boolean; thirds: { first:{hits:number;bags:number}; last:{hits:number;bags:number} } }`.
    - Thirds are by spawn index: n3 = floor(n/3), the first third is `[0,n3)` and the last is `[n-n3,n)`.
    - A bag with no outcome when the round ends on lives counts as a miss.
- Drops on lanes whose size is not in play never reach `drop`. The board treats them as drops outside any lane (Task 7).

- [ ] **Step 1:** Write the failing tests, all with a seeded rng:
  - `dealSchedule deals each third evenly`: for `bagCount: 12, sizes: 4`, each third holds one of each size plus no more than a one-bag difference. For `sizes: 2`, only sizes 0 and 3 appear.
  - `dealSchedule spaces spawns by spawnIntervalMs`.
  - `a wrong drop costs a life and the third ends the round on lives`: after three wrong drops, `over === 'lives'` and `lives === 0`.
  - `full-lane drops cost no life and are logged as right`: three full drops of the same bag leave `lives === 3`, give 3 records each with `full: true, correct: true`, and the outcome is `hit`.
  - `outcome is the first resolution`: a wrong drop, then a right drop, gives `wrong`. A miss, then a right drop, gives `miss`.
  - `a missed bag laps once then is lost`.
  - `the round is done when every bag is binned or lost`.
  - `events after the round is over are ignored`: `drop`, `reachEnd` and `binned` return `ignored` or an unchanged state, and the drop count is unchanged.
  - `roundMetrics thirds and accuracy`: 12 bags, hits on bags 0-3 and 8-9 only, gives first `{4,4}`, last `{2,4}` and `firstTimeAccuracy` 0.5. A round ended on lives counts unresolved bags as misses.
- [ ] **Step 2:** Run `npx vitest run src/games/attention/BaggageSort/__tests__/round.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement `round.ts`. Every function is pure and returns new state; no `Date.now()`.
- [ ] **Step 4:** Run the same command. Expected: PASS.

### Task 3: Outcome, measures and the Self-control skill

**Files:**
- Modify: `src/lib/roundOutcome.ts` (THRESHOLDS, new function, `SAME_LEVEL_ON_FAIL`)
- Modify: `src/lib/scoring/measures.ts` (new case)
- Modify: `src/lib/gameSkills.ts` (`SkillId`, `SKILLS`, `SCORED_SKILLS`, `GAME_SKILLS`)
- Modify: `public/locales/{en,hi,kn}/common.json`
- Test: `src/lib/__tests__/roundOutcome.test.ts`
- Test: `src/lib/scoring/__tests__/measures.test.ts`
- Test: `src/lib/__tests__/gameSkills.test.ts`

**Interfaces:**
- Consumes: the `roundMetrics` shape (Task 2).
- Produces:
  - `THRESHOLDS.baggageSortClearAt = 0.8`.
  - `baggageSortOutcome(m: { endedOnLives: boolean; firstTimeAccuracy: number }): RoundOutcome`.
  - `'baggage-sort'` added to `SAME_LEVEL_ON_FAIL`.
  - `SkillId` gains `'selfControl'` (attention).
  - `SCORED_SKILLS['baggage-sort'] = ['sustainedAttention', 'selfControl']`.
  - `skillScores('baggage-sort', rounds)` returns `{ sustainedAttention, selfControl }`.

- [ ] **Step 1:** Write the failing tests:
  - `baggageSortOutcome({endedOnLives:true, firstTimeAccuracy:1}) === 'fail'`.
  - `({false, 0.8}) === 'clear'` and `({false, 0.79}) === 'hold'`.
  - `keepsLevelOnFail('baggage-sort') === true`.
  - Self-control: drops `[correct, correct, wrong, full(correct)]` give 75. No drops in any round leaves it out.
  - Sustained attention, pooled over rounds with `endedOnLives: false` only:
    - Round A has first {4,4} and last {3,4}. Round B has first {2,4} and last {4,4}. That gives acc1 = 6/8 and acc3 = 7/8, so `min(100, round(100 * (7/8)/(6/8))) === 100`.
    - Round A alone gives 75.
    - A round with `endedOnLives: true` is ignored.
    - acc1 = 0 or no finished round leaves it out.
  - `skillsFor('baggage-sort')` equals `['sustainedAttention','selfControl']`.
- [ ] **Step 2:** Run `npx vitest run src/lib/__tests__/roundOutcome.test.ts src/lib/scoring src/lib/__tests__/gameSkills.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement the changes. Add locale keys in all three files: `skill.selfControl.name` "Self-control" and `skill.selfControl.line` "Checks each bag before placing it". The hi and kn drafts get a `_review` note in the commit message, not in JSON.
- [ ] **Step 4:** Run the same command. Expected: PASS.

### Task 4: Ladder

**Files:**
- Modify: `src/lib/ladders/sheet.ts` (`BAGGAGE_SORT_SHEET`, `GAME_SHEETS`, `EXPORT_NAME`)
- Modify: `src/lib/ladders/anchors.generated.ts` (one-time seed)
- Create: `src/lib/ladders/baggageSort.ts`
- Modify: `src/lib/ladders/index.ts` (register; `LADDER_VERSION = '0.4'`)
- Modify: `scripts/ladders-sheet.ts` (`CURRENT`)
- Modify: `src/lib/debugLevels.ts`
- Modify: `docs/redesign-v2/DIFFICULTY_LADDERS.xlsx` (via export)
- Test: `src/lib/ladders/__tests__/ladders.test.ts`
- Test: `src/lib/ladders/__tests__/sheet.test.ts`
- Test: `src/lib/__tests__/debugLevels.test.ts`

**Interfaces:**
- Consumes: `BaggageSortParams` (added in Task 2): `interface BaggageSortParams { sizes: 2|3|4; colours: number; beltSpeed: number /* stage px/s */; spawnIntervalMs: number; bagCount: number; laneCapacity: number; slideSpeed: number /* stage px/s */ }`.
- Sheet columns (header, unit, min-max, step, direction):
  - `sizes`: sizes, 2-4, step 1, up.
  - `colours`: colours, 1-7, step 1, up.
  - `beltSpeed`: px/s, 50-120, step 10, up.
  - `spawnIntervalMs`: ms, 2000-6000, step 1000, down.
  - `bagCount`: bags, 12-24, step 3, up.
  - `laneCapacity`: bags, 1-3, step 1, down.
  - `slideSpeed`: px/s, 140-200, step 20, down.
  - A derived `roundMs` = `bagCount * spawnIntervalMs`.
- Tab name `Baggage Sort`, rules `design spec section 7`.

Anchors (28 levels, every level an anchor, one knob per step; source `claude`). Each level changes one setting from the level before it:

- **L1** starts at sizes 2, colours 2, beltSpeed 50, spawnIntervalMs 6000, bagCount 12, laneCapacity 3, slideSpeed 200.
- **L2-L7:**
  - L2: bags 15
  - L3: colours 3
  - L4: speed 60
  - L5: sizes 3
  - L6: interval 5000
  - L7: colours 4
- **L8-L14:**
  - L8: speed 70
  - L9: bags 18
  - L10: slide 180
  - L11: sizes 4
  - L12: colours 5
  - L13: speed 80
  - L14: interval 4000
- **L15-L21:**
  - L15: capacity 2
  - L16: bags 21
  - L17: colours 6
  - L18: speed 90
  - L19: slide 160
  - L20: interval 3000
  - L21: speed 100
- **L22-L28:**
  - L22: colours 7
  - L23: bags 24
  - L24: speed 110
  - L25: capacity 1
  - L26: slide 140
  - L27: interval 2000
  - L28: speed 120

- [ ] **Step 1:** Write the failing guardrail tests in `ladders.test.ts` for `baggage-sort`:
  - The ladder is 28 levels long.
  - Every adjacent pair differs in exactly one knob by one step, in its direction.
  - `beltSpeed * spawnIntervalMs / 1000 >= MIN_BAG_GAP_PX` on every level.
  - `bagCount % 3 === 0 && bagCount / 3 >= 4` on every level.
  - `laneCapacity <= MAX_CAPACITY`.
  - Level 1 and level 28 match the table.
  - In `sheet.test.ts`, the Baggage Sort sheet round-trips (`anchorsToRows`, then `rowsToAnchors`).
  - `debugLevelFor('baggage-sort', 40) === 28`.
- [ ] **Step 2:** Run `npx vitest run src/lib/ladders src/lib/__tests__/debugLevels.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implement the sheet and `baggageSort.ts` (same shape as `stationMaster.ts`). Seed `BAGGAGE_SORT` in `anchors.generated.ts` in `renderGenerated`'s exact output format. Register the ladder, bump `LADDER_VERSION` to `'0.4'`, and extend `CURRENT` and `debugLevels`.
- [ ] **Step 4:** Run the same command. Expected: PASS.
- [ ] **Step 5:** Close the workbook in Excel, then run `npm run ladders:export` and then `npm run ladders:import`. Expected: the export lists `Baggage Sort`, and the import prints `The sheet matches the app. Nothing to import.`

### Task 5: Shared audio engine and the game's sounds

**Files:**
- Create: `src/lib/audio/engine.ts`
- Create: `src/lib/audio/voices.ts`
- Create: `src/lib/audio/lounge.ts`
- Create: `src/games/attention/BaggageSort/sound.ts`
- Create: `src/games/attention/BaggageSort/useBaggageSound.ts`
- Test: `src/lib/audio/__tests__/lounge.test.ts`
- Test: `src/games/attention/BaggageSort/__tests__/sound.test.ts`

**Interfaces:**
- `engine.ts`:
  - `createEngine(ctx: BaseAudioContext): AudioEngine`.
  - `AudioEngine = { ctx; master: GainNode; buses: { amb: GainNode; mus: GainNode; fx: GainNode }; reverbSend(bus, amount:number): void; noise: { white: AudioBuffer; brown: AudioBuffer } }`.
  - The reverb is the prototype v4 impulse: 1.3 s, decay 3.5, return 0.18.
- `voices.ts`: `epiano`, `bass`, `vibe`, `brush` and `tone` from the prototype, each `(e: AudioEngine, bus: GainNode, at:number, ...)`.
- `lounge.ts`:
  - `LOUNGE_BPM = 84`.
  - `loungeBar(bar:number, rng: () => number): NoteEvent[]`, where `NoteEvent = { voice:'epiano'|'bass'|'vibe'|'brush'; beat:number; midi:number[]; vel:number; dur:number }`.
  - The SONG roots are `48,45,50,43,52,45,50,43` with the prototype's voicings.
  - `epiano` plays on beat 0 and 2.5, `bass` on the root and fifth, and `brush` plays swung eighths.
  - The `vibe` is sparse, stepwise and on `[60,62,64,67,69,72,74,76,79]`.
  - `createLounge(e: AudioEngine): { start(): void; stop(): void }` is the 120 ms lookahead scheduler.
- `sound.ts`: `createBaggageSound(): BaggageSound` with:
  - `start()`, `pause(p:boolean)`, `setEnabled(on:boolean)` and `stop()`, which is idempotent and closes the context.
  - `motor(running:boolean, speed:number)` and `tick()`.
  - `pick()`, `whoosh()`, `thud(size:Size, k:number, rattle:boolean)` and `bin(size:Size, k:number)`.
  - `chime(n:number)`, `wrong()`, `lifeLost()`, `full()`, `fanfare()` and `roundLost()`.
  - Bus levels are prototype v4: amb 0.1 hall at a 220 Hz lowpass, babble 0.1, mus 0.5, and the PA chime every 26-46 s.
  - `lifeLost` is `wrong` plus a soft low thump, about 70 Hz for 150 ms.
  - `roundLost` is a gentle descending three-note triangle phrase, in place of the fanfare.
  - The AudioContext is created lazily on `start()`. If it is suspended, `resume()` runs on the next pointerdown.
- `useBaggageSound(soundOn:boolean, paused:boolean): BaggageSound`:
  - It creates the sound on mount and calls `stop()` on unmount.
  - It mirrors `setEnabled(soundOn)` and `pause(paused || document.hidden)`.

- [ ] **Step 1:** Write the failing tests:
  - `loungeBar` is deterministic for a seeded rng.
  - `loungeBar` keeps every vibe note in the scale and every bass note at the bar's root or fifth.
  - `loungeBar` puts the epiano on beats 0 and 2.5.
  - `stop() is idempotent and silences every bus`: use a minimal fake `BaseAudioContext`, written in the test, that records `gain.setValueAtTime` and `close` calls. Call `stop()` twice and expect one `close` and every bus gain at 0.
- [ ] **Step 2:** Run `npx vitest run src/lib/audio src/games/attention/BaggageSort/__tests__/sound.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Port the prototype's `Sound` IIFE into these modules unchanged in sound design. Keep every constant from v4.
- [ ] **Step 4:** Run the same command. Expected: PASS.

### Task 6: Physics

**Files:**
- Create: `src/games/attention/BaggageSort/physics.ts`
- Test: `src/games/attention/BaggageSort/__tests__/physics.test.ts`

**Interfaces:**
- Produces:
  - `G = 3200` and `MAX_DT = 0.05`.
  - `interface Body { x:number; y:number; vx:number; vy:number; rot:number; vrot:number; squash:number; vsquash:number }`.
  - `launch(b: Body, tx:number, ty:number, t:number): Body` sets the velocity so the body reaches (tx, ty) after t seconds under G.
  - `step(b: Body, dt:number): Body` uses `min(dt, MAX_DT)`.
  - `springs(b: Body, dt:number): Body` applies the prototype's squash and rotation springs.
  - `bounce(b: Body, floorY:number): { body: Body; hit: boolean; speed:number }`, with the prototype's restitution.

- [ ] **Step 1:** Write the failing tests:
  - `launch` then stepping `t` seconds at 1/120 lands within 2 px of the target.
  - `step(b, 1)` moves no further than `step(b, 0.05)`.
  - Springs return squash to 1 and rot to 0 within 1.5 s from squash 0.6 and rot 0.3.
  - `bounce` below the floor reflects vy, scaled by the restitution, and reports `hit`.
- [ ] **Step 2:** Run `npx vitest run src/games/attention/BaggageSort/__tests__/physics.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Port the prototype's `launch`, its integration and `springs()` into these functions.
- [ ] **Step 4:** Run the same command. Expected: PASS.

### Task 7: The board

**Files:**
- Create: `src/games/attention/BaggageSort/index.tsx` (board, rAF loop, drag)
- Create: `src/games/attention/BaggageSort/Belts.tsx` (top belt, rollers, lane overlays, lamps, barriers)
- Create: `src/games/attention/BaggageSort/Header.tsx` (back, hearts, progress strip, sound)
- Create: `src/games/attention/BaggageSort/RoundEndCard.tsx`
- Create: `src/games/attention/BaggageSort/sprites.ts` (asset URLs, `roundSpriteUrls(schedule)`)
- Modify: `public/locales/{en,hi,kn}/common.json`

**Interfaces:**
- Consumes: Tasks 1, 2, 4, 5 and 6; `BoardChrome` (export it from TrainYard or move it to `src/games/types`, without changing its shape); `useStageScale`, `useImagesReady`, `useReducedMotion` and `StageBackdrop`, as TrainYard uses them.
- Produces: `export default function BaggageSort(props: { levelConfig: LevelConfig; onLevelComplete: (r: LevelResult) => void; chrome?: BoardChrome })`.
- Copy (en; hi and kn drafted):
  - `game.baggage-sort.name` "Baggage Sort", plus a twin of every other `game.train-yard.*` key.
  - `bs.instruction` "Drag each bag to its size belt".
  - `bs.lane.tiny|small|medium|large` "Tiny|Small|Medium|Large".
  - `bs.wrong` "That is the {{lane}} belt. Try another."
  - `bs.full` "That belt is full. Wait for it to clear."
  - `bs.end.clear` "All sorted!" and `bs.end.hold` "Well done!".
  - `bs.end.fail` "Out of lives" with body `bs.end.failBody` "Let us try that again."
  - `bs.end.body` "{{hits}} of {{total}} bags sorted first time".
  - The buttons use the existing `btn.continue` and `btn.replay`.

- [ ] **Step 1:** Build the board from the prototype:
  - Stage 941 x 1672 through `useStageScale(CANVAS_W, CANVAS_H, { safe: SAFE_X, ground: GROUND })`.
  - Board `board.jpg`.
  - `Belts.tsx`: the moving top belt (clip-path slats, animated background position at `beltSpeed`), spinning rollers, and lane overlays with chevron alpha 0.18 at `slideSpeed`.
  - Lamps go green when free, amber when taken and red when full. The barrier `scaleX(0)` changes to `scaleX(1)` when full.
  - Lanes for sizes not in play show the barrier down and are dimmed.
- [ ] **Step 2:** Run the round:
  - `dealSchedule(params, Math.random)` once per mount, then `createRound`.
  - One rAF loop spawns due bags at the belt's left edge and moves belt bags at `beltSpeed`. It calls `reachEnd` at the right edge: on a lap the bag re-enters at the left edge when there is space, and on lost it falls into a lost-luggage cart (drawn in CSS at the belt's right end; no art exists) and is gone.
  - It steps flying and lane bags with `physics.ts`, and calls `binned` 2 s after the glow starts.
  - It does not run while `chrome.paused`, and the 2 s glow timers are paused with it.
  - The physics `dt` is clamped by `step`.
- [ ] **Step 3:** Drag:
  - The pointer is captured on the first `pointerId` only. A second pointer is ignored while one bag is held.
  - The hit area is padded to `max(art, 80 / stageScale)` stage px.
  - Release goes through `laneAt`. A lane not in play, or no lane, sends the bag back to the belt with no record. Otherwise `drop(...)` runs with `isFull(queue, laneCapacity)`.
  - On `accepted` the bag flies in (the prototype's fly, enter and queue states).
  - On `full`, the lamps flash, the barrier shakes, the `bs.full` toast shows and the bag is tossed back.
  - On `wrong`, `lifeLost()` plays, a heart empties with a shake, the `bs.wrong` toast names the lane dropped on, and the bag is tossed back.
  - A release after `over` is ignored.
- [ ] **Step 4:** Header: the back arrow (`chrome.requestExit`), three hearts drawn in SVG, a progress strip with no numbers (`progress(state)`), the level label (`chrome.levelLabel`), and a sound toggle bound to `settings.soundEnabled` as TrainYard does.
- [ ] **Step 5:** Sound hooks, as in the prototype:
  - grab plays `pick`, a landing plays `thud`, a queue bump plays `thud(size, 0.2, false)`, and a bin landing plays `bin`.
  - The glow plays `chime(sortedCount)` after 250 ms.
  - The motor follows `beltSpeed` and stops on `over`.
  - A finish on `done` plays `fanfare` after 500 ms. A finish on `lives` plays `roundLost`.
- [ ] **Step 6:** On `over`:
  - The belt stops and `RoundEndCard` shows `bs.end.*` with Continue, or Replay on a fail.
  - The button calls `onLevelComplete` once (guarded by a ref, like TrainYard's `commit`) with `{ levelId, durationSeconds, completed: outcome !== 'fail', metrics: { outcome, ...roundMetrics(state), params } }`.
  - On unmount, cancel the rAF and every timer and stop the sound.
  - Reduced motion: no bounces, squash or tilt; bags move straight to their stops.
- [ ] **Step 7:** Run `npx tsc -p tsconfig.app.json --noEmit` (or the build's type check). Expected: no errors in the new files.

### Task 8: Wiring into the app

**Files:**
- Modify: `src/screens/GameRouter.tsx` (registry entry for `'baggage-sort'`, attention; ladder branch like `train-yard`'s)
- Modify: `src/lib/gameCatalog.ts` (`'baggage-sort': marquee('baggage-sort', 'attention', 'baggage')`; update the Garden Keeper comment)
- Modify: `src/components/GameShell.tsx` (`OWN_CHROME_GAMES` gains `'baggage-sort'`)
- Modify: `src/screens/GameTitleScreen.tsx`
  - Add `ART_ASPECT['baggage-sort'] = 941/1672`.
  - Add a `PLAY_RECT` placed on clear art of `splash-baggage.webp`: measure it off the file and note the clear band in a comment, as the others do.
- Modify: `src/lib/__tests__/gameCatalog.test.ts`, `src/lib/__tests__/boardFit.test.ts` and `src/lib/__tests__/portraitColumn.test.ts` (add the board)
- Modify: `src/lib/__tests__/gameSkills.test.ts`, if the intro list changes.

**Interfaces:**
- Consumes: `BaggageSort` (Task 7); `ladderParams` (Task 4).

- [ ] **Step 1:** Write the failing test changes:
  - `sessionGamesByCategory('attention').map(g => g.id)` equals `['spot-focus', 'baggage-sort']`.
  - The catalog's marquee list includes `baggage-sort`.
  - `boardFit` and `portraitColumn` include `{ name: 'BaggageSort', ... }` from `geometry.ts`.
- [ ] **Step 2:** Run `npx vitest run src/lib/__tests__`. Expected: FAIL on those.
- [ ] **Step 3:** Make the wiring changes. Off the ladder (Free Play), the board plays level 1, as Station Master does.
- [ ] **Step 4:** Run `npm test`. Expected: all pass except the 2 known `sessionLedger` failures.

### Task 9: Docs, verification and release

**Files:**
- Modify: `docs/redesign-v2/FINAL_SPEC.md`
  - Section 4: the naming table row.
  - Section 7.1: the Sustained attention wording becomes "Keeps sorting carefully for the whole round".
  - Sections 7.3 and 10.2.
- Modify: `docs/redesign-v2/DIFFICULTY_RULES.md` (Baggage Sort section: the knobs and the ladder as built)
- Modify: `docs/redesign-v2/README.md` (status)
- Modify: `CLAUDE.md` (the Attention row of the session flow and the games list; the shared `src/lib/audio/`)
- Modify: `package.json` (`"version": "1.44.0"`)
- Create: `scripts/baggage-smoke.mjs`

- [ ] **Step 1:** Update the docs as listed, with each change tagged to its source.
- [ ] **Step 2:** Write `scripts/baggage-smoke.mjs`, modelled on `scripts/screenshot-games.mjs` with its current localStorage seeding. It opens `/app/game/baggage-sort` at 390x844 and 820x1180 and screenshots both. It drags one bag to its right lane and one to a wrong lane, and checks that one heart empties. It sets `document.hidden` through `page.emulateMedia` or by hiding the tab, and checks that the bag positions do not change over 1 s. It starts a second pointer during a drag and expects no change. It exits through the back arrow and confirms, and expects no console errors and no `level_completed` after exit. It fails on any console error.
- [ ] **Step 3:** Run `npm run lint` (expected: 28 errors or fewer), `npm test` (expected: only the 2 known failures), `npm run build` (expected: success), then `npm run dev` with `node scripts/baggage-smoke.mjs` (expected: exit 0).
- [ ] **Step 4:** Manual pass in a real browser with sound on:
  - Play a round to the end and a round lost on lives.
  - Check Home's Attention panel and the title screen.
  - Check that session resume still works.
  - Report anything not checked.
- [ ] **Step 5:** Ask the user before committing. On their go-ahead, stage only this work's files: the spec, plan and prototype copy, `docs/baggage-sort/`, the assets, the code, the locales, the xlsx, the docs and `package.json`. Commit as `feat(v2): Baggage Sort - lives, thirds, ladder, sound (v1.44.0)`, with a body noting that the hi and kn copy needs a native reader. Do not push without asking.
