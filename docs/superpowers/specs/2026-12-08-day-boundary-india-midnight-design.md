# T1: the day changes at midnight India time

**Date**: 2026-12-08
**Content Type**: Design (short)
**Source**: care-home answers Q14, B4, B8, B9 (`docs/2026-12-08_care-home-follow-up-questions.md`); owner, 2026-12-08.
**List**: T1 in `docs/2026-12-01_launch-readiness-jan-1.md` section 3.

## Intent

The app's day decides when the 10 minutes per category, the unlocks and the ladders' level 1 start again.
Today it is the UTC date, so it changes at 05:30 IST and early-morning play lands on the previous day (B14).
The care homes want the day to change at midnight, always India time, whatever time zone a phone is set to.

## Decided (owner)

- The day changes at 00:00 India time (Asia/Kolkata), not the phone's own time zone.
- A round belongs to the day it started. If midnight passes during a round, **all its seconds count in the previous day's record**, and the round's row keeps that day.
- Option A (owner, 2026-12-08, after review): the whole game visit keeps its day. The visit's next rounds, its score card and its summary count for the day the visit started; the new day begins back on Home or Free Play.
- A week runs Monday to Sunday; every day may count.

## Goals, non-goals

- Goal: one source for "today" in the whole app, in India time.
- Goal: a round never splits across two days.
- Non-goal: weeks in the app. Nothing in the app uses a week yet; Monday to Sunday is recorded in the tracking plan for the Amplitude exports, and for reminders (T5) later.
- Non-goal: correcting a phone whose clock is wrong. That would need server time.
- Anti-goal: a resident's progress for today vanishing or resetting at the release.

## Approaches

| Approach | Trade-off | Chosen |
|---|---|---|
| Fixed +5:30 offset on the current time, then take the date | Exact for India (no daylight saving), no dependence on the browser's time-zone data, trivially testable | **Yes** (my call) |
| `Intl.DateTimeFormat` with `timeZone: 'Asia/Kolkata'` | Self-describing, but relies on time-zone data that older Android WebViews may lack, and is slower in the per-second path | No |
| The phone's local midnight | Simplest, but the owner chose India time for everyone (B8) | No |

## Design

1. **One helper.** `appDate(nowMs = Date.now())` in `src/lib/dates.ts` returns the India-time date as `YYYY-MM-DD`.
   `todayISO()` and `isoDaysAgo()` use it.
   The private copies go: `dynamicDifficulty.ts:10`, `db.ts:319` and `:333`, `lastLevel.ts:12`.
   `daysBetweenISO` works on date strings and stays.
2. **Hold the day for a game visit** (revised after review, option A). `GameRouter` calls `holdDay()` when a game opens, before it reads the level: a stale day is caught up first, then held.
   While held, `ensureToday()` does nothing, whoever calls it: the per-second `creditSecond`, `SessionManager`'s 60 s check and tab return.
   Home and Free Play call `releaseDay()`, which ends the hold and starts a new day if one began meanwhile.
   The hold is a flag, never persisted; a reload drops it and the persist merge starts the current day.
   Why not per round (the first build): the next round got the new day's 10 minutes with the old day's level, the score card and summary read the new empty day, and Shopping List's second trip lost the old day's completion.
3. **Everything in a visit reads the visit's day.** `getTodayLevel`, `getTodayDifficulty`, `advanceLadder` and `adjustDifficulty` take the ledger's date (`currentSession.date`), not the clock, so a clear after midnight moves the old day's level and the visit's next round continues from it.
4. **Display.** `HistoryMetrics` formats date strings with `timeZone: 'UTC'`, which is right for a bare date string; no change.
5. **Docs.** Comments that say UTC or 05:30 (`dates.ts`, `db.ts:194,201`, `telemetry/events.ts:118`, `HistoryMetrics.tsx:11`), the `ledger_date` line and a Monday-to-Sunday week note in `docs/2026-12-03_tracking-plan.md`, and `CLAUDE.md` (session flow, ladders, round data).
6. **Release.** No data migration.
   From 05:30 to midnight IST the UTC date and the India date are the same, so stored rows keep matching.
   Someone playing between midnight and 05:30 just after the release starts the new day a few hours earlier than before, which is now correct.

## Tests

- `appDate` at 23:59:59 and 00:00:00 IST, and at 05:29 / 05:31 IST (no change at the old boundary).
- A phone in another time zone gets India's date (the helper ignores the phone's zone).
- `ensureToday` does nothing while a visit holds the day; `releaseDay` starts the new day; a visit started after midnight starts on the new day; holding twice is one hold (`src/store/__tests__/dayHold.test.ts`).
- A round open across midnight credits every second to the start day; the visit's level reads and moves use the visit's day (`ladders/__tests__/store.test.ts`).
- Existing ledger and ladder tests keep passing.

## Accepted edge

A round left open with the tab hidden and resumed the next morning still counts for the day it started: the rule is applied as written.
The idle clock (30 s without a touch) stops a board left on a table from piling up seconds overnight.
A visit's core play lasts at most the rest of that category's 10 minutes, so that is the most play after midnight that counts for the old day; extra play after the 10 minutes credits nothing either way.

## Left to the builder

Nothing open: the hold is a flag in the store (`dayHeld`), set in `GameRouter`, cleared on Home and Free Play.
