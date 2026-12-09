# Helper system (T3): design

**Date**: 2026-12-09
**Status**: Draft for owner approval
**Sources**: care-home answers D1 to D6 (`docs/2026-12-08_care-home-follow-up-questions.md`), launch readiness T3 (`docs/2026-12-01_launch-readiness-jan-1.md`), owner in conversation 2026-12-09.

## Why

A resident who is stuck needs someone (staff or family, D5) to help them through a level.
That help must not count as the resident's own play: not in their 10 minutes (D1), not in their scores (D2), not in their level (D3).
After the help, the resident gets a fresh puzzle at the same level to try alone (D4).

## What it does (owner, 2026-12-09)

- **Trigger:** 4 taps on the level plate during a round. A small **H** badge appears next to the plate.
- **How long:** help lasts until that level ends, however it ends (cleared, failed or left). The next round starts without the H.
- **Level:** a helped round never moves the level: no step up on a clear, and a helped fail does not count toward the two-fails-down rule. The next round is a fresh puzzle at the same level.

```
 ┌──────────────────────────────┐
 │  ✕          [ Level 7 ] (H)  │
 │          game board          │
 └──────────────────────────────┘
```

## Rules proposed by Claude and accepted with "go ahead" (2026-12-09)

- **10 minutes:** board time stops counting from the tap. Time played alone before the tap still counts.
- **Scores:** the whole helped round is left out of scores (a score cannot be split at the tap).
- **Analytics:** one event when help starts (game, level, seconds into the round); the round's record and its `round_ended` event carry `helped` and the second of the tap. The researcher sees how often help is used, including by a resident alone (D6: risk accepted).
- **No undo:** an accidental H ends with the round.
- **Everywhere:** the daily session and Free Play alike.

## Approaches

1. **The game frame owns help (chosen).** `GameShell` already runs the clock, moves the level and records the round for every game, so help lives there and no game changes. Station Master and Baggage Sort draw their own plate and pass the taps through, as they already pass the exit button.
2. **A new round bucket "helped" (rejected).** The bucket is set when a round starts and help comes mid-round; replacing `core`/`extra` would also lose whether the round was inside the 10 minutes.
3. **Help inside each game (rejected).** About 16 copies of one rule, which would drift.

## Design

- **Taps:** 4 taps on the plate within a short window (builder's call, about 2 s) turn help on. Further taps do nothing.
- **Plate:** today the plate's row ignores touches so it never takes a tap meant for the board. Only the plate itself becomes tappable; the rest of the row stays as it is.
- **Clock:** the ticker does not credit seconds while help is on, alongside the existing pauses (exit dialog, hidden tab, rotate screen, debug probe). The idle pause is unchanged.
- **Level:** the ladder move (`shouldMoveLadder`) and the old score move (`shouldAdjustDifficulty`) both skip a helped round, finished or left. `failStreak` is untouched.
- **Round record:** two new fields on the `roundLog` row and on `round_ended`: `helped` (true/false) and `helped_at_s` (round seconds at the tap). No Dexie index, so no schema version. `isScoredRound` leaves out helped rounds.
- **Event:** `help_started` (resident scope, sent) with game, level and seconds into the round. Added to `events.ts` and the tracking plan.
- **Category completion (Claude's call):** if the 10 minutes were reached before the tap, the helped round still completes the category when it ends: the resident reached the time alone. The round stays out of the score card.
- **Taps after the round (Claude's call, after the plan review):** taps stop counting once the round has ended. Four taps on a game's own result card before the round ends still mark it helped: accepted, because only Free Me reports its result early; `helped_at_s` near the round's end shows it in the data.
- **Helper taps are not the resident's (Claude's call):** taps on the plate do not add to `touches` or reset the idle clock.
- **`help_started` travels with the round (Claude's call):** it is queued with the mark, carries the round's own day and resident, and is held for level-jumper rounds like their round events.
- **Picture Postcard:** a gap. It draws its own level in Free Play only; no help there in this build.
- **Copy:** none needed beyond the H. The H has an accessible label "Help on" in en, hi, kn.

## Left to the builder

- The tap window and the H badge's look, within the app's tokens.
- Picture Postcard (Free Play only) shows its own level; it gets help only if its plate can take the taps cheaply, otherwise it is listed as a gap.
- Check each daily game for anything tappable under the plate.

## Out of scope

- A visible help button, an undo, a help counter for staff.
- Changes to scoring formulas or the ladder rules themselves.
