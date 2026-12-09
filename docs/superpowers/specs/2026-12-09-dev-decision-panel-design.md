# Dev decision panel: design

**Date**: 2026-12-09
**Status**: Draft for owner approval

## Why

The owner validates the app's rules on a desktop while playing: the 10-minute clock, round judging, level moves, category completion, the day change, help and scoring.
Today these decisions leave only their results behind (round log, store), never the reasoning, so checking a rule means guessing or asking.

## What it is (owner, 2026-12-09)

- A dev-mode panel for **desktop validation**, **slightly transparent** so the screen stays visible under it.

## Proposed by Claude, accepted with "go ahead" (2026-12-09)

```
┌──────────── DECISIONS ─────────────┐
│ Memory  412 / 600 s   ● counting   │   live state
│ Shopping List · Level 4 · fails 1/2│
│ ──────────────────────────────────│
│ 10:42:07 Round judged FAIL:        │   decision log, newest first
│   recalled 3/8 = 0.38 < 0.50       │
│ 10:42:07 Level stays 4, fails 1/2  │
│ 10:41:30 Clock paused: idle 30 s   │
└────────────────────────────────────┘
```

- **Place:** fixed to the right edge of the window, over the empty space beside the app's portrait column; dark, semi-transparent (about 75% opaque), monospace, small. On a narrow window it overlaps the column.
- **Live state (top):** the open category and its credited seconds out of `CATEGORY_SESSION_SECONDS`; whether the clock is counting or paused and why (exit dialog, hidden tab, rotate screen, idle 30 s, study phase is noted as "studying", helped, level-jumper round, category not open); the current game, its level (ladder level or score band) and the fail streak.
- **Decision log (below), newest first,** one line per decision with the numbers behind it:
  - clock started, paused (with the reason) and resumed; never one line per second;
  - round judged clear / hold / fail, spelled out from the game's metrics and `THRESHOLDS`;
  - ladder: level before and after, fail streak before and after, and the rule that applied (clear: up one; hold: stays; fail: streak n of 2; second fail: down one); or why it did not move (helped, level jumper, second trip);
  - old difficulty score: before, step (`+0.05 x (0.5 + ratio)` or `-0.08`), after;
  - category: crossed 600 s at round end, completed, next unlocked;
  - help turned on (board second);
  - day: rolled over to a new date, or held by a game visit past midnight;
  - summary scores per skill, with the rounds counted and those left out (helped, not finished, extra, level jumper). The fraction behind each score (for example `12/20 = 60`) is not shown: owner, 2026-12-09, "no need".
- **Who sees it:** the existing dev gate, `debugAllowed` (`npm run dev`, or a test profile in any build). Residents never see it, and nothing is logged when the gate is shut.
- **Open and close:** a small DEV tab on the right edge and Alt+Shift+D toggle it (Claude's call after the plan review: Ctrl+Shift+D is the browsers' "bookmark all tabs"); collapsed, only the tab shows, so it never covers the board. Clear and Copy buttons (Copy puts the log on the clipboard as text).
- **The game's own result is the truth (after the plan review):** the panel prints the outcome the game reported and the numbers behind it; a Shopping List second trip is "not graded"; if the rule would have judged differently it says MISMATCH.
- **Score steps** appear only for games without a ladder (Garden Keeper and the Free Play games); the six daily games move on their ladder instead.
- **Memory:** the last 200 entries, kept in `sessionStorage`, so the trail survives page changes and a refresh.

## Approaches

1. **Decision log written by the rule-making code (chosen).** A small dev-only log module; the places that decide write a line with their numbers. No game changes: games already hand GameShell their metrics, and the outcome thresholds live in `roundOutcome.ts`. The live strip reads the app store.
2. **Work it out afterwards from the round log and store (rejected).** No hooks, but it cannot show the why (idle pauses, thresholds, which rule kept a level).
3. **Watch the store for changes (used only for the live strip).** Blind to judging and level moves.

## Constraints

- The log never changes a decision: writing is fire and forget and swallows its own errors.
- Off the dev gate, the log functions return at once; the panel is not mounted.
- No new Dexie table, no analytics event.
- `advanceLadder` and `adjustDifficulty` report their before and after values; their signatures and return values stay as they are.

## Left to the builder

- Wording of each line, within the examples above.
- Metric names per game for the judging line (read from each game's `onLevelComplete` metrics); a game with no outcome rule gets "no clear/hold/fail rule; score path".
- Panel width (about 340 px) and text size.

## Out of scope

- Phone layout, editing values from the panel, exporting beyond Copy.
