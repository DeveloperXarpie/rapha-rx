# Baggage Sort: Final Progress Statement

**Date**: 2026-11-30
**Content Type**: Progress report
**Version**: v1.44.0, branch `feat/app-flow-redesign`
**Design**: `docs/superpowers/specs/2026-11-27-baggage-sort-design.md`
**Plan**: `docs/superpowers/plans/2026-11-27-baggage-sort.md`

Baggage Sort is built, reviewed and fixed.
It takes Garden Keeper's place in the daily session's Attention category.
A fresh-context review of the whole change found no critical problems and five important ones.
Those are fixed, plus a sixth it had rated minor (the lost touch).

## 1. What the review caught, now fixed

| Problem | What a resident or researcher would have seen | Fix |
|---|---|---|
| Board art not saved for offline use | No Tiny/Small/Medium/Large signs when wifi drops | Board is now webp; it loads offline in the production build |
| Sound unlocked on the wrong touch event | Possibly silent on iPads | Retries when the finger lifts; confirmed in Chromium only |
| Game ran behind the "turn your device upright" screen | Bags missed while the board is hidden | The board now pauses; the same fix applies to Station Master |
| A round could go on forever | Tapping or holding a bag kept the round from ending | See decision 1 in section 3 |
| Round duration missing from the log | No duration for researchers | Logs board time, without pauses or loading |
| A lost touch left a bag stuck in the hand | No other bag could be picked up | The bag drops back to the belt |

## 2. Final checks

| Check | Result |
|---|---|
| Unit tests | 826 of 828 pass; the other 2 fail only because of the local 30 s test timer, which is not committed |
| Lint | 28 errors, unchanged |
| Production build | Passes |
| Browser smoke test (`scripts/baggage-smoke.mjs`), phone and tablet | 44 of 44 |
| Simulated rounds | All 560 ended, across every level and five play styles |
| Deliberately broken rules, before the review fixes | 6 of 6 caught by the tests |
| Daily flow, before the review fixes: intro, title, Home, full round, resume after refresh, scorecard | Works |

The smoke test ignores Amplitude errors, because the local analytics key is a placeholder.

### Not checked

- Sound by ear: tests cover starting, stopping, muting and pausing only.
- Real devices, iPad especially: everything ran in emulated Chromium.
- Hindi and Kannada copy: drafts that need a native reader.

## 3. Decisions

| # | Decision | For | Status |
|---|---|---|---|
| 1 | A change to the approved prototype, so that rounds always end: a tossed bag no longer lands further back than it had got on the belt, and a bag held for 10 s slips back. | User | Open |
| 2 | Self-control: retrying a full lane counts as a right drop each time, so high levels flatter the score. In one perfect simulated run at level 28, 24 bags produced 53 right drops; three mistakes would then score 95 instead of 89. | Owner | Open |
| 3 | D27: lives replace "don't tap" items, which changes a measure the owner had fixed. | Owner | Open |
| 4 | A drop on a full lane costs no life and counts as right. | Owner | Open |
| 5 | A round clears at 0.8 first-time accuracy. | Owner | Open |
| 6 | 2 to 4 bag sizes are in play, rising with the level. | Owner | Open |
| 7 | The 28-level ladder is a placeholder, to be set in `DIFFICULTY_LADDERS.xlsx`. | Owner | Open |
| 8 | Sustained attention is scored only from rounds played to the end. | Owner | Open |
| 9 | Commit. | User | Approved 2026-11-30. Not pushed. |

## 4. Rulings Claude made during the build

| Ruling | Cost if wrong |
|---|---|
| Worked in the main folder, no worktree | Shared with other local edits |
| No commits during tasks | Review covered the working tree |
| Left the flaky Tiffin test alone | An occasional red run |
| Lane stacking depends on bag size (the plan's test was off by one) | None |
| Added outcome times to the round state | None |
| 50 ms frame limit, not the prototype's 33 ms | Coarser motion on slow tablets |
| Missed bags wait until they fit between scheduled ones | Late second laps at high levels |
| Outcome time is empty for a bag never reached | Researchers must expect blanks |
| Physics follows the prototype where the plan differed | None |
| Catalog entry stayed in Task 8 | One red test between tasks |
| Sheet import refuses a bad `sizes` value | None |
| Sound takes test hooks and restarts cleanly | None |
| Round loop in its own tested module (`sim.ts`) | One extra file |
| A pause or system cancel returns a held bag, with no record | A drop in progress is lost |
| On its second lap a bag leaves about 60-150 px sooner, over the cart | Less time on that lap |
| Exit check reads the analytics requests | Tied to the analytics format |

## 5. Deferred minors

- A tossed bag can overlap another on the belt, as in the prototype.
- "All sorted!" shows from 80%, even if some bags were lost.
- An idle round says "Well done! 0 of 12", which could read as mockery. Change this copy first.
- The lost-luggage cart overlaps the Large lamps and is cropped on narrow phones.
- The smoke script has no real-touch or audio check. The audio one was run separately.

### Art still needed

- The Home tile and the Self-control icon are placeholders cut from the supplied art.
- The lost-luggage cart and the hearts are drawn in code.

## 6. Separate issues, not touched

- Other games' `.jpg` art, including Station Master's background, isn't saved for offline use either.
- The 10-minute clock keeps counting behind the rotate screen.
- "Level n" is not translated in any game that uses a ladder.
- One Tiffin Time test ("keeps every order between the minimum and maximum") can time out when the whole suite runs. It passes on its own.
- The shared ladder rule (up on one clear, down after two fails in a row) settles near a 29% clear rate, not the 70% assumed. It affects every ladder game; to raise with the owner.
