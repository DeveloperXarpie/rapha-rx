# T1: Day Changes at Midnight India Time - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The app's day changes at 00:00 India time for every phone, and a round's seconds and level moves all belong to the day it started.

**Architecture:** One pure helper, `appDate()`, gives the India-time date (fixed +5:30 offset) and replaces every private copy of "today".
A pure rule in `sessionLedger.ts` decides whether the ledger may roll over; the store holds the rollover while a game board is open, and `GameShell` opens and releases that hold.
Level writes at the end of a round take the round's start date instead of reading "today" again.

**Tech Stack:** TypeScript, React 18, Zustand, Dexie, vitest (node, `fake-indexeddb/auto` for Dexie tests).

**Spec:** `docs/superpowers/specs/2026-12-08-day-boundary-india-midnight-design.md`

**Revised after the final review (owner, option A):** Task 2's per-board hold was replaced by a per-visit hold (spec Design 2 and 3). The tasks below are the original record.

## Global Constraints

- The day is India time (Asia/Kolkata, UTC+05:30, no daylight saving), whatever the phone's time zone.
- If midnight passes during a round, all its seconds count in the previous day's record (owner, 2026-12-08).
- A round's row keeps the day it started (already true: `RoundStart.date`).
- No data migration; no Dexie schema change.
- Dates stay `YYYY-MM-DD` strings.
- Do not commit per task. The owner commits when told (memory: commit-when-told); never include the local 30 s timer in `src/lib/sessionLedger.ts` line 17 (`CATEGORY_SESSION_SECONDS = 30`), which must stay uncommitted as it is. Its 2 expected test failures are known.
- Never use the em dash in code comments or docs.

## Review Focus

1. A phone set to a non-India time zone (for example UTC or America/New_York): `appDate()` must still give India's date. Pinned in Task 1 by building times from UTC epochs, independent of the test machine's zone.
2. A round ending after midnight that clears: the level move must land on the start day's `difficultyState` row, not give the new day a head start above level 1. Pinned in Task 3.
3. Two boards open briefly at once (React StrictMode double mount in dev, or a remount race between rounds): the hold must count, not toggle. Pinned in Task 2 by the counter test.
4. The new day after the hold is released: the next round must start with an empty 10 minutes and a fresh ladder level. Pinned in Task 2 (rollover runs on release).
5. 05:29 and 05:31 IST: no day change at the old boundary. Pinned in Task 1.

---

### Task 1: `appDate()` and one source for "today"

**Files:**
- Modify: `src/lib/dates.ts`
- Modify: `src/lib/dynamicDifficulty.ts:10-12` (delete the private `todayISO`, import from `dates.ts`)
- Modify: `src/lib/db.ts:316-321` (`getYesterdayDifficultyState`: use `isoDaysAgo(1)`), `src/lib/db.ts:333` (`getLastCompletedSession`: use `todayISO()`), comments at `db.ts:194,201` ("ISO date (India time)")
- Modify: `src/lib/lastLevel.ts:12` (use `todayISO()`)
- Test: `src/lib/picturePostcard/__tests__/dates.test.ts` (existing; its first case asserts UTC and must change)

**Interfaces:**
- Produces: `appDate(nowMs?: number): string` (India-time `YYYY-MM-DD`; default `Date.now()`), `todayISO(): string` (= `appDate()`), `isoDaysAgo(days: number): string` (= `appDate(Date.now() - days * 86_400_000)`), `daysBetweenISO` unchanged.

- [ ] **Step 1: Write the failing tests** in `dates.test.ts`; replace the UTC case:

```ts
const IST = (y: number, mo: number, d: number, h: number, mi: number, s = 0) =>
  Date.UTC(y, mo - 1, d, h, mi, s) - (5 * 60 + 30) * 60_000;

it('appDate is the India-time date', () => {
  expect(appDate(IST(2026, 12, 8, 23, 59, 59))).toBe('2026-12-08');
  expect(appDate(IST(2026, 12, 9, 0, 0, 0))).toBe('2026-12-09');
});
it('appDate does not change at the old 05:30 IST boundary', () => {
  expect(appDate(IST(2026, 12, 9, 5, 29))).toBe('2026-12-09');
  expect(appDate(IST(2026, 12, 9, 5, 31))).toBe('2026-12-09');
});
it('appDate crosses months and years', () => {
  expect(appDate(IST(2027, 1, 1, 0, 0))).toBe('2027-01-01');
  expect(appDate(IST(2026, 12, 31, 23, 59))).toBe('2026-12-31');
});
it('todayISO is appDate of now', () => {
  expect(todayISO()).toBe(appDate(Date.now()));
});
```

Keep the existing `daysBetweenISO` and `isoDaysAgo` cases.

- [ ] **Step 2: Run** `npx vitest run src/lib/picturePostcard/__tests__/dates.test.ts`. Expected: FAIL, `appDate` is not exported.

- [ ] **Step 3: Implement `appDate(nowMs = Date.now()): string`** in `dates.ts`: add 330 minutes to `nowMs` and take the UTC date part. A file comment says why a fixed offset (India has no daylight saving; no reliance on browser time-zone data) and that this is the app's only definition of "today". Rewrite `todayISO` and `isoDaysAgo` on top of it. Then make the four replacements listed under Files.

- [ ] **Step 4: Run** `npx vitest run src/lib/picturePostcard src/lib/__tests__/lastLevel.test.ts src/lib/__tests__/sessionLedger.test.ts`. Expected: PASS (sessionLedger: only the 2 known 30 s timer failures).

- [ ] **Step 5: Check no copy is left.** Run `grep -rn "toISOString().split('T')\|toISOString().slice(0, 10)" src --include=*.ts --include=*.tsx | grep -v __tests__ | grep -v src/lib/sim/`. Expected: no output.

### Task 2: Hold the day while a board is open

**Files:**
- Modify: `src/lib/sessionLedger.ts` (add `rolloverDue`)
- Modify: `src/store/index.ts:33-36,134-143` (counter, `holdDay`, `ensureToday` through `rolloverDue`, drop the "credit the new day" comment in `creditSecond`)
- Modify: `src/components/GameShell.tsx` (hold for the shell's lifetime)
- Modify: `src/session/SessionManager.tsx:39-41` comment (the minute check now waits for an open board)
- Test: `src/lib/__tests__/sessionLedger.test.ts`

**Interfaces:**
- Consumes: `todayISO()` from Task 1.
- Produces: `rolloverDue(sessionDate: string, today: string, boardsOpen: number): boolean` in `sessionLedger.ts`; store action `holdDay(): () => void` (returns the release function); store field `boardsOpen: number`, never persisted (leave `partialize` as it is).

- [ ] **Step 1: Write the failing tests** in `sessionLedger.test.ts`:

```ts
describe('rolloverDue', () => {
  it('rolls over on a new day with no board open', () => {
    expect(rolloverDue('2026-12-08', '2026-12-09', 0)).toBe(true);
  });
  it('holds the old day while a board is open', () => {
    expect(rolloverDue('2026-12-08', '2026-12-09', 1)).toBe(false);
    expect(rolloverDue('2026-12-08', '2026-12-09', 2)).toBe(false);
  });
  it('never rolls over on the same day', () => {
    expect(rolloverDue('2026-12-09', '2026-12-09', 0)).toBe(false);
  });
});
```

- [ ] **Step 2: Run** `npx vitest run src/lib/__tests__/sessionLedger.test.ts -t rolloverDue`. Expected: FAIL, not exported.

- [ ] **Step 3: Implement `rolloverDue`** (true only when the dates differ and `boardsOpen === 0`), with a comment citing the owner rule.

- [ ] **Step 4: Run** the same command. Expected: PASS.

- [ ] **Step 5: Wire the store.** `ensureToday` rolls over only when `rolloverDue(prev.date, todayISO(), get().boardsOpen)`.
`holdDay` increments `boardsOpen` and returns a release that decrements it once (a second call does nothing) and then calls `ensureToday()`.
`creditSecond` keeps its `ensureToday()` call; replace its comment with: the day is held while the board is open, so every second of a round credits the day the round started.

- [ ] **Step 6: Wire `GameShell`.** `useEffect(() => useAppStore.getState().holdDay(), [])` near the category clock, with a comment: the shell remounts every round, so the hold spans exactly one round, and its release lets the next round start on the new day.

- [ ] **Step 7: Run** `npm test` and `npx tsc -b`. Expected: tests pass apart from the 2 known 30 s timer failures; no type errors.

### Task 3: Level moves belong to the round's day

**Files:**
- Modify: `src/lib/ladders/store.ts` (`advanceLadder` takes the date)
- Modify: `src/lib/dynamicDifficulty.ts` (`adjustDifficulty` and `getTodayDifficulty` take an optional date)
- Modify: `src/components/GameShell.tsx:262-292` (pass the round's date)
- Create: `src/lib/ladders/__tests__/store.test.ts`
- Modify: `src/lib/dates.ts` (`dayBefore`), `src/lib/db.ts` (`getYesterdayDifficultyState` takes the date)
- Test: `src/lib/picturePostcard/__tests__/dates.test.ts`

**Interfaces:**
- Consumes: `todayISO()` from Task 1; the hold from Task 2 (keeps `currentSession.date` on the start day while the board is open).
- Produces: `advanceLadder(userId: string, gameId: string, outcome: RoundOutcome, maxLevel: number, date: string): Promise<number>`; `adjustDifficulty(userId: string, gameId: string, performance: RoundPerformance, date?: string): Promise<DifficultyState>`; `getTodayDifficulty(userId: string, gameId: string, date?: string)`. `date` defaults to `todayISO()` where optional. `getTodayLevel` is unchanged (a round starts on the current day).

- [ ] **Step 1: Write the failing test** `store.test.ts` (start with `import 'fake-indexeddb/auto';`, clear `appDb.difficultyState` in `beforeEach`):

```ts
it('a clear after midnight moves the start day, not the new day', async () => {
  await advanceLadder('u1', 'spot-focus', 'clear', 24, '2026-12-08');
  expect((await getDifficultyState('u1', 'spot-focus', '2026-12-08'))?.level).toBe(2);
  expect(await getDifficultyState('u1', 'spot-focus', '2026-12-09')).toBeUndefined();
});
```

- [ ] **Step 2: Run** `npx vitest run src/lib/ladders/__tests__/store.test.ts`. Expected: FAIL (type error or the move lands on today's row).

Add to `src/lib/picturePostcard/__tests__/dates.test.ts`:

```ts
it('dayBefore steps back one calendar day', () => {
  expect(dayBefore('2027-01-01')).toBe('2026-12-31');
  expect(dayBefore('2026-03-01')).toBe('2026-02-28');
});
```

- [ ] **Step 3: Implement.**
  - `dates.ts`: `dayBefore(date: string): string`, pure string-date arithmetic (parse as a UTC date, subtract one day, format), independent of the clock and the time zone.
  - `ladders/store.ts`: `todayRow` becomes `dayRow(userId, gameId, date)`; `getTodayLevel` calls it with `todayISO()`, `advanceLadder` with its `date`.
  - `db.ts`: `getYesterdayDifficultyState(userId, gameId, date: string)` reads the row for `dayBefore(date)` (this replaces Task 1's `isoDaysAgo(1)` there).
  - `dynamicDifficulty.ts`: `adjustDifficulty` passes its `date` to `getTodayDifficulty`, which uses it for the row and passes it to `getYesterdayDifficultyState`.

- [ ] **Step 4: Wire `GameShell`.** Capture the round's day once at mount: `const roundDate = useRef(useAppStore.getState().currentSession.date)`. Pass `roundDate.current` to `advanceLadder` and `adjustDifficulty`.

- [ ] **Step 5: Run** `npm test`. Expected: PASS apart from the 2 known timer failures.

### Task 4: Docs, lint, build, smoke

**Files:**
- Modify: comments in `src/lib/telemetry/events.ts:118` ("The app's day: India time, changes at midnight IST"), `src/components/chrome/HistoryMetrics.tsx:11` ("Session dates are India-time days; formatted as bare dates")
- Modify: `docs/2026-12-03_tracking-plan.md` (`ledger_date`: India-time day from v1.50.0, 05:30 IST before; weeks for reporting run Monday to Sunday, India time)
- Modify: `CLAUDE.md` (Difficulty ladders: "the UTC date, so 05:30 IST" becomes India-time midnight; Session flow step 3: the day is held while a board is open; Events: nothing else)
- Modify: `docs/2026-12-01_launch-readiness-jan-1.md` (B14 and T1: done in v1.50.0)
- Modify: `package.json` / `package-lock.json` version 1.50.0 (minor: behaviour change) at commit time

- [ ] **Step 1: Make the doc and comment edits above.**

- [ ] **Step 2: Lint.** Run `npm run lint` and compare the error count with the count before Task 1 (record it before starting). Expected: no new errors.

- [ ] **Step 3: Build.** Run `npm run build`. Expected: completes with no TypeScript or Vite errors.

- [ ] **Step 4: Smoke on localhost** (`npm run dev`): play one round of a ladder game and one of Shopping List; refresh mid-session and confirm progress stays; no console errors. Midnight itself is covered by the unit tests.

- [ ] **Step 5: Hand over.** Report test, lint and build results to the owner and wait for "commit". Then bump to 1.50.0 and commit everything except the 30 s timer line.
