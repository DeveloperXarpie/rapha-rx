# Helper system (T3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 4 taps on a round's level plate turn on help for the rest of that round: an H badge shows, board time stops counting, the level does not move, the round is left out of scores and is marked helped in the round log and analytics.

**Architecture:** `GameShell` owns a per-round `helped` flag and shares it, with the tap handler, through a new React context (`HelpMode`), the same way it already shares `BoardPaused` and `StudyPhase`. A small `HelpPlate` component wraps every level plate (the shell's own and the two own-chrome headers). Pure rules (tap counting, clock, level moves, scoring filter, round record) live in `src/lib` and are unit-tested; the components are verified by hand.

**Tech Stack:** React 18 + TypeScript, Zustand, Dexie (fake-indexeddb in tests), vitest (node, no DOM), i18next.

**Spec:** `docs/superpowers/specs/2026-12-09-helper-system-design.md`

## Global Constraints

- Trigger: 4 taps on the level plate, each within 2000 ms of the first (`HELP_TAPS = 4`, `HELP_TAP_WINDOW_MS = 2000`). Further taps after help is on do nothing. No undo.
- Help lasts until the round ends: finished, left or interrupted. GameShell remounts each round, so the next round starts unhelped.
- Board time (`creditSecond`) is not credited while help is on. Time before the tap still counts.
- A helped round never moves the level: neither `advanceLadder` (finish or leave) nor `adjustDifficulty`. `failStreak` untouched.
- A helped round is left out of scores: `isScoredRound` returns false for `helped === true`.
- Category completion is unchanged: if the 10 minutes were reached before the tap, the helped round still completes the category when it ends.
- New fields: `RoundRecord.helped?: boolean`, `RoundRecord.helpedAtS?: number`; on `round_ended`: `helped: boolean`, `helped_at_s?: number`. No Dexie index, so no new schema version.
- New event `help_started` (scope `resident`, `send: true`), props `{ round_id: string; game_id: string; ladder_level?: number; score_level?: number; round_seconds: number }`. It is queued by `markRoundHelped` in the same Dexie transaction as the mark, with the round's own context (`roundCtx`) and held when the round's bucket is `test` (level jumper), like the round events. It is never sent through `track()`.
- Taps stop counting once the round has ended (`completedRef`). Four taps on a game's own result card before it ends still mark the round helped: accepted (Claude's call, recorded in the spec); `helped_at_s` near the round's end shows it.
- Helper taps on the plate are not the resident's: they do not add to `touches` or reset the idle clock (`onTouch` skips targets inside `[data-help-plate]`).
- Copy: the H badge's accessible label, key `help.on`: en "Help on", hi "सहायता चालू", kn "ಸಹಾಯ ಆನ್". The badge text is the letter "H" in every language.
- Picture Postcard draws its own level and gets no plate from GameShell: it is out of scope (Free Play only) and listed as a gap in the spec.
- Version: minor bump to `1.52.0`. Do not commit: the owner batches commits (memory: commit only when told). Never commit `src/lib/sessionLedger.ts`'s local 30 s timer.
- No em dashes in copy or docs.

## Review Focus

1. **Taps on the plate must not reach the board.** The plate's row has `pointerEvents: 'none'`; only the `HelpPlate` element becomes tappable. It stops propagation of `pointerdown` and `click` (a `pointerup` may still bubble; Baggage Sort's `letGo` ignores a pointer it did not grab). Until now the plate let taps through, so a plate over a tappable spot is new: smoke-test all six daily games, Free Me's top row and exit arrow in particular.
2. **Slow taps by a resident must not turn help on.** Four taps spread over more than 2 s do nothing (Task 1 test `ignores taps outside the window`).
3. **A round left with the X while helped must not move the ladder** (Free Me's leave-as-fail): `shouldMoveLadder` gets `helped` in `confirmExit` too (Task 2 test).
4. **A helped round interrupted by a page death must stay helped** when recovered at the next start: the mark is written to the open row at tap time (Task 3 test `recovered helped round stays helped`).
5. **The helped mark must not be lost when the round ends right after the tap**: `end()` waits for the mark's write, and `closeRound` takes `helped` from the end as well as the row (Task 3 test `close carries helped from the end`).

---

### Task 1: Tap counter and clock rule

**Files:**
- Create: `src/lib/helpTap.ts`
- Modify: `src/lib/idleClock.ts` (add `boardClockRuns`)
- Test: `src/lib/__tests__/helpTap.test.ts`, `src/lib/__tests__/idleClock.test.ts`

**Interfaces:**
- Produces: `HELP_TAPS = 4`, `HELP_TAP_WINDOW_MS = 2000`, `registerHelpTap(taps: readonly number[], now: number): { taps: number[]; fire: boolean }` (keeps only taps within the window of `now`, appends `now`, fires and returns `[]` when the count reaches 4).
- Produces: `boardClockRuns(a: { debug: boolean; paused: boolean; helped: boolean }): boolean` (true only when all three are false).

- [ ] **Step 1: Write the failing tests**

```ts
// helpTap.test.ts
it('fires on the fourth tap inside the window', () => {
  let s = { taps: [] as number[], fire: false };
  for (const t of [0, 300, 600]) { s = registerHelpTap(s.taps, t); expect(s.fire).toBe(false); }
  s = registerHelpTap(s.taps, 900);
  expect(s).toEqual({ taps: [], fire: true });
});
it('ignores taps outside the window', () => {
  let s = { taps: [] as number[], fire: false };
  for (const t of [0, 700, 1400, 2100]) s = registerHelpTap(s.taps, t);
  expect(s.fire).toBe(false);
  expect(s.taps).toEqual([700, 1400, 2100]);
});
it('counts a fresh burst after a slow start', () => {
  let s = { taps: [] as number[], fire: false };
  for (const t of [0, 5000, 5200, 5400, 5600]) s = registerHelpTap(s.taps, t);
  expect(s.fire).toBe(true);
});
// idleClock.test.ts
it('runs the board clock only when not debug, paused or helped', () => {
  expect(boardClockRuns({ debug: false, paused: false, helped: false })).toBe(true);
  expect(boardClockRuns({ debug: false, paused: false, helped: true })).toBe(false);
  expect(boardClockRuns({ debug: true, paused: false, helped: false })).toBe(false);
  expect(boardClockRuns({ debug: false, paused: true, helped: false })).toBe(false);
});
```

- [ ] **Step 2: Run** `npx vitest run src/lib/__tests__/helpTap.test.ts src/lib/__tests__/idleClock.test.ts`. Expected: FAIL (not defined).
- [ ] **Step 3: Implement** both functions. "Within the window" means `now - t < HELP_TAP_WINDOW_MS`.
- [ ] **Step 4: Run** the same command. Expected: PASS.

### Task 2: Level moves skip a helped round

**Files:**
- Modify: `src/lib/ladders/movement.ts:29`, `src/lib/roundOutcome.ts:100`
- Test: the existing tests of each (`grep -rln shouldMoveLadder src/lib` and `src/lib/__tests__/roundOutcome.test.ts`)

**Interfaces:**
- Produces: `shouldMoveLadder(args: { debug: boolean; secondTrip: boolean; helped: boolean }): boolean`, `shouldAdjustDifficulty(args: { gameId; completed; outcome; secondTrip; helped: boolean }): boolean`. `helped` is required, so every caller is forced to pass it.

- [ ] **Step 1: Write the failing tests**: `shouldMoveLadder({ debug: false, secondTrip: false, helped: true })` is `false`; the same with `helped: false` is `true`. `shouldAdjustDifficulty({ gameId: 'garden-keeper', completed: true, outcome: 'clear', secondTrip: false, helped: true })` is `false`. Add `helped: false` to every existing call in the tests.
- [ ] **Step 2: Run** `npx vitest run src/lib`. Expected: the new cases FAIL.
- [ ] **Step 3: Implement**: both return `false` first when `helped`.
- [ ] **Step 4: Run** `npx vitest run src/lib`. Expected: PASS. (GameShell callers are fixed in Task 4; `npm run build` fails until then.)

### Task 3: Round record, scoring filter and events

**Files:**
- Modify: `src/lib/db.ts` (`RoundRecord`), `src/lib/telemetry/rounds.ts`, `src/lib/telemetry/events.ts`, `src/lib/scoring/scored.ts`, `docs/2026-12-03_tracking-plan.md`
- Test: `src/lib/telemetry/__tests__/rounds.test.ts`, `src/lib/scoring` tests for `isScoredRound` (find with `grep -rln isScoredRound src/lib`)

**Interfaces:**
- Produces: `RoundRecord.helped?: boolean`, `RoundRecord.helpedAtS?: number`.
- Produces: `RoundEnd.helped?: boolean`, `RoundEnd.helpedAtS?: number`; `closeRound` writes `helped: end.helped ?? row.helped ?? false` and `helpedAtS: end.helpedAtS ?? row.helpedAtS` to the row, and `helped`, `helped_at_s` to `round_ended`.
- Produces: `markRoundHelped(roundId: string, atS: number, ctx: TelemetryContext): Promise<boolean>`: in one transaction over `roundLog` and `outbox`, if the row is open and not yet helped, sets `helped: true, helpedAtS: atS` and enqueues `help_started` (props from the row: `round_id, game_id, ladder_level, score_level, round_seconds: atS`; common props from `roundCtx(row, ctx)`; `{ hold: row.bucket === 'test' }`). Returns whether it marked.
- Produces: `RoundEndedProps.helped: boolean`, `RoundEndedProps.helped_at_s?: number`; event `help_started` as in Global Constraints.

- [ ] **Step 1: Write the failing tests** in `rounds.test.ts`:
  - `close carries helped from the end`: open, close with `end({ helped: true, helpedAtS: 12 })`; the row has `helped: true, helpedAtS: 12`; the `round_ended` outbox props have `helped: true, helped_at_s: 12`.
  - `an unhelped round is sent with helped false`: props `helped === false`, no `helped_at_s`.
  - `recovered helped round stays helped`: open, `markRoundHelped('r1', 7)`, `recoverOpenRounds(ctx)`; the row has `helped: true, helpedAtS: 7` and the props `helped: true`.
  - `markRoundHelped leaves a closed round alone`: close, then mark; returns `false`, `helped` stays `false`, no `help_started` queued.
  - `help_started is queued with the round's own context`: open with `date: '2026-12-03'`, mark with `ctx.ledgerDate = '2026-12-04'`; the outbox has one `help_started` with `round_seconds: 7`, `ledger_date: '2026-12-03'`, `ladder_level: 3`.
  - `a level-jumper round's help_started is held`: open with `bucket: 'test'`, mark; the outbox row for `help_started` is held (same check the existing test-bucket tests use).
  - `isScoredRound` is false for a finished core round with `helped: true`.
- [ ] **Step 2: Run** `npx vitest run src/lib/telemetry src/lib/scoring`. Expected: FAIL.
- [ ] **Step 3: Implement** the interfaces above. Add `help_started` to `EventProps` and `EVENT_CATALOG`; add a `help_started` row to the tracking plan's Events table ("A helper taps the level plate 4 times; the rest of the round is helped", props `round_id, game_id, ladder_level or score_level, round_seconds`, resident, yes); add `helped` and `helped_at_s` rows to Round fields ("The round was helped (4 taps on the level plate). Helped rounds are not scored and earn no board time after the tap" / "Board seconds into the round at the tap"); add to Rules for analysis: "Leave out `helped = true` rounds when judging a resident's own play."
- [ ] **Step 4: Run** `npx vitest run src/lib/telemetry src/lib/scoring`. Expected: PASS, including `events.test.ts`'s tracking-plan check.

### Task 4: GameShell, HelpPlate and the two own-chrome headers

**Files:**
- Create: `src/components/HelpPlate.tsx`
- Modify: `src/components/GameShell.tsx`, `src/components/useRoundRecord.ts`, `src/games/memory/TrainYard/Header.tsx`, `src/games/attention/BaggageSort/Header.tsx`, `public/locales/{en,hi,kn}/common.json`, `package.json` + `package-lock.json` (1.52.0), `CLAUDE.md` (one paragraph under Game system), `docs/2026-12-01_launch-readiness-jan-1.md` (T3 status)

**Interfaces:**
- Consumes: Task 1 `registerHelpTap`, `boardClockRuns`; Task 2's `helped` args; Task 3's `markRoundHelped`, `RoundEnd.helped/helpedAtS`, `help_started`.
- Produces: `HelpMode = createContext<{ helped: boolean; tap: () => void }>({ helped: false, tap: () => {} })` and `HelpPlate({ children }: { children: ReactNode })` in `HelpPlate.tsx`. `HelpPlate` renders its children in an element with `pointerEvents: 'auto'` and `data-help-plate`, calls `tap` on `onPointerDown`, stops propagation of `pointerdown` and `click`, and when `helped` renders a small round "H" badge after the children with `aria-label={t('help.on', 'Help on')}`.
- Produces: `useRoundRecord(...)` returns `markHelped(): void` besides `countTouch, finish, leave`. It records `counters.board` in a ref once (`helpedRef = { atS }`), then chains `markRoundHelped(roundId, atS, getTelemetryContext())` on `opened.current` (so four taps before the row exists still mark it) and keeps that promise; `end()` awaits it and passes `helped`/`helpedAtS` from the ref (never from a closure) in every `end()`. No `track()` call.

- [ ] **Step 1: Implement `HelpPlate.tsx`** and the `HelpMode` context.
- [ ] **Step 2: GameShell**: `const [helped, setHelped] = useState(false)`, a `helpedRef` and a `tapsRef`. `onPlateTap` returns at once if `helpedRef.current` or `completedRef.current`; otherwise it runs `registerHelpTap(tapsRef.current, Date.now())` and on `fire` sets `helpedRef.current = true`, `setHelped(true)` and calls `round.markHelped()` (all in the handler, never in a state updater). The ticker effect returns early unless `boardClockRuns({ debug, paused, helped })` (add `helped` to its dependencies). Pass `helped: helpedRef.current` to all three `shouldMoveLadder`/`shouldAdjustDifficulty` calls (lines ~266, ~275, ~376). Put `<HelpMode.Provider value={{ helped, tap: onPlateTap }}>` around the **whole play-box content, the overlay plate included** (the shell's plate at ~451-476 sits outside the board children's providers), and wrap the shell's `<span className="shell-tag-plate">` in `<HelpPlate>`. `onTouch` returns early when the event target is inside `[data-help-plate]` (it runs in the capture phase, before `HelpPlate` can stop the event); `HelpPlate`'s element carries `data-help-plate`.
- [ ] **Step 3: Headers**: in `TrainYard/Header.tsx` and `BaggageSort/Header.tsx` wrap the level `<span>` in `<HelpPlate>`. The surrounding row keeps `pointerEvents: 'none'`.
- [ ] **Step 4: Copy and docs**: add `"help.on"` to the three locale files with the Global Constraints text; bump the version to 1.52.0; add a "Helper system (since v1.52.0)" paragraph to CLAUDE.md under Game system; mark T3 "Built in v1.52.0" in the launch-readiness table.
- [ ] **Step 5: Verify**: `npm test` (expect only the three 30 s timer failures if the local timer is still 30; with 600 all pass), `npm run lint` (no new errors beyond 27 + 1 warning), `npm run build` (passes).
- [ ] **Step 6: Smoke test on localhost** (`npm run dev`, a computer, test profile): in all six daily games (Shopping List, Station Master, Spot Focus, Baggage Sort, Tiffin Time, Free Me) and one Free Play game: 4 quick taps on the plate show the H; 4 slow taps do not; a tap on the plate does not act on the board; after the tap the round still plays to its end; the next round has no H and the same level; the round log row in DevTools (IndexedDB `roundLog`) has `helped: true`; the outbox has `help_started`; the category seconds stop rising after the tap. No console errors.
