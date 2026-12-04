# Resident simulator report: two-up-warm-carry

**Date**: 2026-12-04
**Content Type**: Simulation report

- Variant: `two-up-warm-carry`: As above, with a daily warm-up; start at yesterday's level minus 2; idle pause 30 s; session 10 min; stays in the chosen game.
- Run: seed 1, 5 days, 30 residents per profile, tiredness on. App 1.48.0, ladder 0.5.

> **These numbers are uncalibrated.** The residents are invented (spec section 6): every number that depends on them is a hypothesis for the pilot to test, not a balance decision. A flag marked **structural** comes from the rules and fixed timings: the perfect bot breaks it too.

## 1. Flags

| What | Where | Who | Value | Target | Kind |
|---|---|---|---|---|---|
| Clears or holds outside the target range | Shopping List | Typical | 96% | 0.7-0.85 | assumption |
| Rounds too short or too long | Shopping List | Typical | 26 s | 60-180 s | assumption |
| Clears or holds outside the target range | Baggage Sort | Typical | 90% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Tiffin Time | Typical | 93% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Station Master | Typical | 96% | 0.7-0.85 | assumption |
| Rounds too short or too long | Station Master | Typical | 47 s | 60-180 s | assumption |
| Clears or holds outside the target range | Spot Focus | Typical | 99% | 0.7-0.85 | assumption |
| Rounds too short or too long | Spot Focus | Typical | 52 s | 60-180 s | assumption |
| Rounds too short or too long | Free Me | Typical | 42 s | 60-180 s | assumption |
| Clears or holds outside the target range | Shopping List | MCI | 93% | 0.7-0.85 | assumption |
| Rounds too short or too long | Shopping List | MCI | 37 s | 60-180 s | assumption |
| Clears or holds outside the target range | Baggage Sort | MCI | 85% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Tiffin Time | MCI | 89% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Station Master | MCI | 88% | 0.7-0.85 | assumption |
| Rounds too short or too long | Station Master | MCI | 47 s | 60-180 s | assumption |
| Clears or holds outside the target range | Spot Focus | MCI | 97% | 0.7-0.85 | assumption |
| Rounds too short or too long | Spot Focus | MCI | 52 s | 60-180 s | assumption |
| Most of the ladder is out of reach in a day | Baggage Sort | Perfect bot | 68% | >= 0.9 | structural |

## 2. How a session feels

Per 10-minute category session. Ends on a clear: the last round before the score card. Drops: visible level drops.

| Category | Who | Sessions | Rounds | Overrun | First round clear | First clear at | Ends on a clear | Longest fail run | Drops | With a clear | Left a game | Stopped |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Attention | MCI | 149 | 7.0 | 48 s | 86% | 83 s | 72% | 0.0 | 0.5 | 99% | 0.01 | 1% |
| Attention | Perfect bot | 5 | 8.0 | 3 s | 100% | 75 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Attention | Typical | 150 | 8.0 | 47 s | 95% | 65 s | 92% | 0.0 | 0.3 | 100% | 0.00 | 0% |
| Attention | Weak bot | 5 | 6.0 | 30 s | 0% | 54 s | 0% | 1.0 | 1.4 | 40% | 0.00 | 0% |
| Planning | MCI | 147 | 7.0 | 61 s | 86% | 79 s | 56% | 1.0 | 0.9 | 100% | 0.00 | 0% |
| Planning | Perfect bot | 5 | 162.0 | 2 s | 100% | 4 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Planning | Typical | 150 | 9.0 | 34 s | 94% | 63 s | 89% | 0.0 | 0.5 | 100% | 0.00 | 0% |
| Planning | Weak bot | 5 | 5.0 | 37 s | 80% | 126 s | 40% | 1.0 | 1.0 | 100% | 0.00 | 0% |
| Memory | MCI | 150 | 15.0 | 29 s | 72% | 38 s | 41% | 1.0 | 1.1 | 100% | 0.01 | 1% |
| Memory | Perfect bot | 5 | 68.0 | 9 s | 100% | 9 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Memory | Typical | 150 | 21.5 | 26 s | 82% | 34 s | 45% | 1.0 | 0.7 | 100% | 0.00 | 0% |
| Memory | Weak bot | 5 | 8.0 | 30 s | 0% | 457 s | 20% | 3.0 | 0.0 | 40% | 0.00 | 0% |

Clear share by round position (1, 2, 3, 4, 5+):

| Category | Who | 1 | 2 | 3 | 4 | 5+ |
|---|---|---|---|---|---|---|
| Attention | MCI | 86% | 83% | 87% | 82% | 84% |
| Attention | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Attention | Typical | 95% | 95% | 95% | 93% | 95% |
| Attention | Weak bot | 0% | 20% | 20% | 0% | 48% |
| Planning | MCI | 86% | 87% | 86% | 78% | 76% |
| Planning | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Planning | Typical | 94% | 95% | 94% | 91% | 94% |
| Planning | Weak bot | 80% | 60% | 100% | 60% | 82% |
| Memory | MCI | 72% | 67% | 55% | 57% | 48% |
| Memory | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Memory | Typical | 82% | 75% | 65% | 63% | 50% |
| Memory | Weak bot | 0% | 0% | 0% | 20% | 6% |

## 3. Games

Felt success: Free Me counts a puzzle solved with a hint or restart; other games count clears and holds. Peak: median of each day's highest level.

| Game | Who | Rounds | Clear | Clear or hold | Felt success | Near miss | Gave up | Stopped at cap | Median round | p90 round | 3-fail runs /100 | Idle | Peak level | Ladder reached | New best days |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Baggage Sort | MCI | 379 | 74% | 85% | 85% | 6% | 0% | 0% | 104 s | 125 s | 0.3 | 2% | 4.0 | 32% | 48% |
| Baggage Sort | Perfect bot | 22 | 100% | 100% | 100% | 0% | 0% | 0% | 90 s | 93 s | 0.0 | 0% | 14.0 | 68% | 100% |
| Baggage Sort | Typical | 426 | 86% | 90% | 90% | 4% | 0% | 0% | 98 s | 101 s | 0.0 | 1% | 8.0 | 46% | 65% |
| Baggage Sort | Weak bot | 16 | 0% | 88% | 88% | 0% | 0% | 0% | 125 s | 135 s | 0.0 | 0% | 1.0 | 4% | 0% |
| Free Me | MCI | 546 | 87% | 87% | 97% | 8% | 3% | 0% | 63 s | 227 s | 0.0 | 8% | 10.0 | 57% | 74% |
| Free Me | Perfect bot | 486 | 100% | 100% | 100% | 0% | 0% | 0% | 4 s | 4 s | 0.0 | 0% | 30.0 | 100% | 0% |
| Free Me | Typical | 840 | 98% | 98% | 100% | 2% | 0% | 0% | 42 s | 107 s | 0.0 | 3% | 23.0 | 100% | 77% |
| Free Me | Weak bot | 17 | 82% | 82% | 94% | 12% | 6% | 0% | 48 s | 219 s | 0.0 | 0% | 6.0 | 23% | 100% |
| Shopping List | MCI | 1380 | 45% | 93% | 93% | 29% | 0% | 0% | 37 s | 46 s | 0.0 | 1% | 5.0 | 30% | 26% |
| Shopping List | Perfect bot | 206 | 100% | 100% | 100% | 0% | 0% | 0% | 9 s | 9 s | 0.0 | 0% | 20.0 | 100% | 0% |
| Shopping List | Typical | 1872 | 42% | 96% | 96% | 36% | 0% | 0% | 26 s | 30 s | 0.0 | 1% | 6.0 | 70% | 47% |
| Shopping List | Weak bot | 16 | 13% | 56% | 56% | 44% | 0% | 0% | 79 s | 109 s | 6.3 | 0% | 1.0 | 5% | 0% |
| Tiffin Time | MCI | 522 | 73% | 89% | 89% | 16% | 0% | 0% | 99 s | 133 s | 0.2 | 4% | 5.0 | 30% | 48% |
| Tiffin Time | Perfect bot | 35 | 100% | 100% | 100% | 0% | 0% | 0% | 32 s | 50 s | 0.0 | 0% | 25.5 | 100% | 100% |
| Tiffin Time | Typical | 707 | 89% | 93% | 93% | 4% | 0% | 0% | 72 s | 98 s | 0.1 | 2% | 12.0 | 70% | 76% |
| Tiffin Time | Weak bot | 14 | 71% | 86% | 86% | 14% | 0% | 0% | 146 s | 164 s | 0.0 | 0% | 4.0 | 20% | 0% |
| Spot Focus | MCI | 1039 | 88% | 97% | 97% | 5% | 10% | 0% | 52 s | 113 s | 0.0 | 7% | 20.0 | 100% | 68% |
| Spot Focus | Perfect bot | 376 | 100% | 100% | 100% | 0% | 0% | 0% | 3 s | 3 s | 0.0 | 0% | 24.0 | 100% | 0% |
| Spot Focus | Typical | 1232 | 98% | 99% | 99% | 1% | 2% | 0% | 52 s | 83 s | 0.0 | 4% | 24.0 | 100% | 28% |
| Spot Focus | Weak bot | 48 | 48% | 73% | 73% | 23% | 0% | 0% | 22 s | 33 s | 0.0 | 0% | 2.5 | 13% | 100% |
| Station Master | MCI | 821 | 63% | 88% | 88% | 25% | 0% | 0% | 47 s | 73 s | 0.1 | 1% | 7.0 | 50% | 68% |
| Station Master | Perfect bot | 34 | 100% | 100% | 100% | 0% | 0% | 0% | 38 s | 44 s | 0.0 | 0% | 22.5 | 100% | 100% |
| Station Master | Typical | 847 | 82% | 96% | 96% | 11% | 0% | 0% | 47 s | 80 s | 0.0 | 0% | 14.0 | 88% | 66% |
| Station Master | Weak bot | 22 | 0% | 32% | 32% | 32% | 0% | 0% | 84 s | 102 s | 13.6 | 0% | 1.0 | 4% | 0% |

## 4. Clear / hold / fail by level

### Baggage Sort

| Level | MCI | Typical |
|---|---|---|
| 1 | 76% / 17% / 7% (72, 92 s) | 88% / 8% / 5% (40, 81 s) |
| 2 | 83% / 12% / 5% (94, 105 s) | 100% / 0% / 0% (39, 99 s) |
| 3 | 85% / 8% / 7% (85, 106 s) | 96% / 4% / 0% (46, 99 s) |
| 4 | 73% / 15% / 12% (78, 106 s) | 90% / 10% / 0% (69, 99 s) |
| 5 | 32% / 5% / 62% (37, 94 s) | 80% / 5% / 15% (59, 98 s) |
| 6 | 44% / 0% / 56% (9, 61 s) | 79% / 7% / 14% (57, 84 s) |
| 7 | 50% / 0% / 50% (2, 86 s) | 88% / 0% / 12% (42, 85 s) |
| 8 | 100% / 0% / 0% (1, 99 s) | 81% / 0% / 19% (26, 84 s) |
| 9 | 0% / 0% / 100% (1, 39 s) | 71% / 0% / 29% (14, 98 s) |
| 10 | - | 100% / 0% / 0% (13, 99 s) |
| 11 | - | 58% / 0% / 42% (12, 98 s) |
| 12 | - | 71% / 14% / 14% (7, 98 s) |
| 13 | - | 0% / 0% / 100% (2, 88 s) |

### Free Me

| Level | MCI | Typical |
|---|---|---|
| 1 | 95% / 0% / 5% (37, 17 s) | 100% / 0% / 0% (30, 11 s) |
| 2 | 97% / 0% / 3% (38, 36 s) | 100% / 0% / 0% (30, 17 s) |
| 3 | 100% / 0% / 0% (48, 28 s) | 100% / 0% / 0% (30, 16 s) |
| 4 | 93% / 0% / 7% (55, 60 s) | 100% / 0% / 0% (30, 20 s) |
| 5 | 92% / 0% / 8% (52, 57 s) | 100% / 0% / 0% (30, 17 s) |
| 6 | 89% / 0% / 11% (57, 50 s) | 100% / 0% / 0% (32, 20 s) |
| 7 | 85% / 0% / 15% (55, 104 s) | 97% / 0% / 3% (34, 33 s) |
| 8 | 84% / 0% / 16% (51, 87 s) | 94% / 0% / 6% (32, 23 s) |
| 9 | 81% / 0% / 19% (47, 97 s) | 100% / 0% / 0% (29, 31 s) |
| 10 | 79% / 0% / 21% (38, 129 s) | 100% / 0% / 0% (28, 27 s) |
| 11 | 64% / 0% / 36% (25, 123 s) | 100% / 0% / 0% (30, 30 s) |
| 12 | 81% / 0% / 19% (16, 121 s) | 100% / 0% / 0% (30, 44 s) |
| 13 | 73% / 0% / 27% (11, 144 s) | 100% / 0% / 0% (33, 38 s) |
| 14 | 71% / 0% / 29% (7, 143 s) | 95% / 0% / 5% (37, 50 s) |
| 15 | 100% / 0% / 0% (4, 96 s) | 97% / 0% / 3% (36, 47 s) |
| 16 | 67% / 0% / 33% (3, 241 s) | 94% / 0% / 6% (33, 53 s) |
| 17 | 0% / 0% / 100% (2, 337 s) | 100% / 0% / 0% (30, 52 s) |
| 18 | - | 97% / 0% / 3% (31, 46 s) |
| 19 | - | 100% / 0% / 0% (25, 54 s) |
| 20 | - | 100% / 0% / 0% (23, 50 s) |
| 21 | - | 100% / 0% / 0% (24, 53 s) |
| 22 | - | 100% / 0% / 0% (25, 59 s) |
| 23 | - | 88% / 0% / 12% (25, 75 s) |
| 24 | - | 96% / 0% / 4% (23, 65 s) |
| 25 | - | 94% / 0% / 6% (18, 63 s) |
| 26 | - | 100% / 0% / 0% (17, 77 s) |
| 27 | - | 93% / 0% / 7% (14, 78 s) |
| 28 | - | 100% / 0% / 0% (15, 64 s) |
| 29 | - | 100% / 0% / 0% (14, 73 s) |
| 30 | - | 100% / 0% / 0% (52, 84 s) |

### Shopping List

| Level | MCI | Typical |
|---|---|---|
| 1 | 69% / 31% / 0% (72, 33 s) | 89% / 11% / 0% (37, 24 s) |
| 2 | 73% / 26% / 2% (128, 35 s) | 89% / 11% / 0% (45, 23 s) |
| 3 | 60% / 40% / 0% (239, 38 s) | 86% / 14% / 0% (72, 26 s) |
| 4 | 57% / 43% / 0% (530, 39 s) | 88% / 12% / 0% (175, 27 s) |
| 5 | 8% / 70% / 23% (386, 34 s) | 27% / 68% / 5% (689, 26 s) |
| 6 | 8% / 76% / 16% (25, 34 s) | 31% / 66% / 3% (416, 26 s) |
| 7 | - | 34% / 62% / 4% (203, 25 s) |
| 8 | - | 42% / 46% / 12% (81, 28 s) |
| 9 | - | 43% / 43% / 14% (49, 27 s) |
| 10 | - | 52% / 45% / 3% (31, 28 s) |
| 11 | - | 41% / 53% / 6% (32, 29 s) |
| 12 | - | 78% / 22% / 0% (9, 28 s) |
| 13 | - | 53% / 47% / 0% (15, 29 s) |
| 14 | - | 33% / 61% / 6% (18, 29 s) |

### Tiffin Time

| Level | MCI | Typical |
|---|---|---|
| 1 | 86% / 11% / 3% (70, 98 s) | 97% / 3% / 0% (33, 64 s) |
| 2 | 77% / 19% / 4% (111, 95 s) | 97% / 3% / 0% (35, 58 s) |
| 3 | 75% / 16% / 9% (91, 103 s) | 97% / 3% / 0% (38, 68 s) |
| 4 | 80% / 14% / 5% (91, 103 s) | 96% / 2% / 2% (47, 68 s) |
| 5 | 62% / 12% / 27% (60, 94 s) | 91% / 2% / 8% (53, 55 s) |
| 6 | 71% / 12% / 17% (42, 89 s) | 90% / 0% / 10% (41, 52 s) |
| 7 | 66% / 14% / 20% (35, 98 s) | 96% / 2% / 2% (48, 60 s) |
| 8 | 21% / 32% / 47% (19, 126 s) | 90% / 5% / 5% (62, 87 s) |
| 9 | 0% / 67% / 33% (3, 115 s) | 92% / 2% / 6% (62, 83 s) |
| 10 | - | 92% / 0% / 8% (53, 84 s) |
| 11 | - | 90% / 2% / 8% (50, 83 s) |
| 12 | - | 76% / 10% / 14% (50, 76 s) |
| 13 | - | 68% / 18% / 13% (38, 79 s) |
| 14 | - | 81% / 7% / 11% (27, 74 s) |
| 15 | - | 71% / 10% / 19% (21, 77 s) |
| 16 | - | 95% / 0% / 5% (19, 68 s) |
| 17 | - | 73% / 0% / 27% (15, 78 s) |
| 18 | - | 83% / 0% / 17% (6, 78 s) |
| 19 | - | 67% / 17% / 17% (6, 74 s) |
| 20 | - | 50% / 0% / 50% (2, 100 s) |
| 21 | - | 0% / 0% / 100% (1, 118 s) |

### Spot Focus

| Level | MCI | Typical |
|---|---|---|
| 1 | 97% / 3% / 0% (32, 12 s) | 100% / 0% / 0% (30, 9 s) |
| 2 | 100% / 0% / 0% (31, 14 s) | 100% / 0% / 0% (30, 10 s) |
| 3 | 100% / 0% / 0% (31, 16 s) | 100% / 0% / 0% (30, 11 s) |
| 4 | 100% / 0% / 0% (31, 19 s) | 100% / 0% / 0% (30, 13 s) |
| 5 | 100% / 0% / 0% (31, 20 s) | 100% / 0% / 0% (30, 14 s) |
| 6 | 100% / 0% / 0% (31, 22 s) | 100% / 0% / 0% (30, 14 s) |
| 7 | 97% / 3% / 0% (33, 21 s) | 100% / 0% / 0% (30, 14 s) |
| 8 | 100% / 0% / 0% (32, 24 s) | 100% / 0% / 0% (30, 16 s) |
| 9 | 100% / 0% / 0% (33, 29 s) | 100% / 0% / 0% (30, 18 s) |
| 10 | 97% / 3% / 0% (37, 31 s) | 100% / 0% / 0% (30, 20 s) |
| 11 | 95% / 3% / 3% (37, 39 s) | 100% / 0% / 0% (30, 23 s) |
| 12 | 94% / 6% / 0% (48, 42 s) | 100% / 0% / 0% (30, 25 s) |
| 13 | 91% / 4% / 4% (47, 36 s) | 100% / 0% / 0% (30, 19 s) |
| 14 | 98% / 3% / 0% (40, 36 s) | 100% / 0% / 0% (30, 22 s) |
| 15 | 98% / 2% / 0% (47, 45 s) | 100% / 0% / 0% (30, 26 s) |
| 16 | 86% / 12% / 2% (59, 61 s) | 97% / 3% / 0% (32, 30 s) |
| 17 | 74% / 25% / 1% (77, 83 s) | 100% / 0% / 0% (32, 38 s) |
| 18 | 78% / 16% / 6% (82, 78 s) | 100% / 0% / 0% (32, 42 s) |
| 19 | 80% / 11% / 9% (66, 84 s) | 100% / 0% / 0% (31, 50 s) |
| 20 | 72% / 28% / 0% (71, 91 s) | 97% / 3% / 0% (39, 53 s) |
| 21 | 80% / 20% / 0% (45, 91 s) | 100% / 0% / 0% (46, 58 s) |
| 22 | 67% / 24% / 10% (42, 98 s) | 96% / 4% / 0% (95, 59 s) |
| 23 | 76% / 12% / 12% (25, 126 s) | 97% / 1% / 2% (92, 69 s) |
| 24 | 77% / 13% / 10% (31, 124 s) | 95% / 4% / 1% (383, 73 s) |

### Station Master

| Level | MCI | Typical |
|---|---|---|
| 1 | 57% / 30% / 13% (193, 43 s) | 91% / 6% / 3% (35, 33 s) |
| 2 | 56% / 31% / 13% (155, 40 s) | 90% / 10% / 0% (40, 32 s) |
| 3 | 64% / 22% / 14% (106, 39 s) | 88% / 12% / 0% (43, 32 s) |
| 4 | 67% / 21% / 12% (76, 38 s) | 90% / 10% / 0% (48, 32 s) |
| 5 | 90% / 4% / 6% (49, 52 s) | 98% / 2% / 0% (45, 42 s) |
| 6 | 69% / 28% / 2% (81, 57 s) | 98% / 2% / 0% (50, 41 s) |
| 7 | 71% / 13% / 15% (52, 59 s) | 98% / 2% / 0% (52, 40 s) |
| 8 | 71% / 24% / 5% (38, 58 s) | 89% / 11% / 0% (56, 42 s) |
| 9 | 72% / 18% / 10% (39, 56 s) | 96% / 2% / 2% (46, 40 s) |
| 10 | 28% / 38% / 34% (29, 92 s) | 90% / 8% / 2% (51, 49 s) |
| 11 | 67% / 0% / 33% (3, 68 s) | 83% / 13% / 4% (52, 50 s) |
| 12 | - | 85% / 7% / 9% (46, 53 s) |
| 13 | - | 86% / 11% / 3% (74, 50 s) |
| 14 | - | 54% / 31% / 14% (70, 73 s) |
| 15 | - | 58% / 42% / 0% (52, 68 s) |
| 16 | - | 62% / 27% / 11% (37, 61 s) |
| 17 | - | 67% / 25% / 8% (24, 63 s) |
| 18 | - | 53% / 47% / 0% (15, 64 s) |
| 19 | - | 43% / 14% / 43% (7, 106 s) |
| 20 | - | 50% / 0% / 50% (2, 94 s) |
| 21 | - | 0% / 50% / 50% (2, 107 s) |

## 5. Sample sessions

One resident per profile, each category session in order: C clear, H hold, F fail, T second trip, X stopped at the cap.

- **Typical** (typical-0):
  - day 1, session 1: `C C C C C C C C H F H H H H H H C F H H C H T`
  - day 1, session 2: `C C C C F C H`
  - day 1, session 3: `C C C C C C C C C`
  - day 2, session 1: `F C C C C C C C H C C C C C C C C`
  - day 2, session 2: `C C C C C F C C`
  - day 2, session 3: `C F C H C C C`
- **MCI** (mci-0):
  - day 1, session 1: `C C C C H C H H H H H H H T`
  - day 1, session 2: `C C C C C C C C C C C C C C C H`
  - day 1, session 3: `C C C C H C`
  - day 2, session 1: `F F C H F H H C C H H`
  - day 2, session 2: `C C C C C H C C C`
  - day 2, session 3: `H F C C C C`
- **Perfect bot** (perfectBot-0):
  - day 1, session 1: `C C C C C C C C C C C C C C C C C C C C`
  - day 1, session 2: `C C C C C C C C`
  - day 1, session 3: `C C C C C C C C C C C C C C C C C C C C`
  - day 2, session 1: `C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C T`
  - day 2, session 2: `C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C`
  - day 2, session 3: `C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C`
- **Weak bot** (weakBot-0):
  - day 1, session 1: `F H H C H H F H T`
  - day 1, session 2: `H H H F H H`
  - day 1, session 3: `C C C C C`
  - day 2, session 1: `H H F F F F H`
  - day 2, session 2: `H C H F F C F C C F C F C C H C F C C F H C F C C F`
  - day 2, session 3: `H H C F`

## 6. Compared with `baseline`

**Cleared** (3): Rounds too short or too long, Free Me, MCI; Most of the ladder is out of reach in a day, Tiffin Time, Perfect bot; Most of the ladder is out of reach in a day, Station Master, Perfect bot.

**New** (1): Clears or holds outside the target range, Baggage Sort, MCI.

| Category | Who | Ends on a clear | First clear at | Longest fail run | Rounds |
|---|---|---|---|---|---|
| Attention | MCI | 73% -> 72% | 13 s -> 83 s | 0.0 -> 0.0 | 17.0 -> 7.0 |
| Attention | Perfect bot | 100% -> 100% | 3 s -> 75 s | 0.0 -> 0.0 | 188.0 -> 8.0 |
| Attention | Typical | 89% -> 92% | 9 s -> 65 s | 0.0 -> 0.0 | 22.0 -> 8.0 |
| Attention | Weak bot | 0% -> 0% | 22 s -> 54 s | 0.0 -> 1.0 | 5.0 -> 6.0 |
| Planning | MCI | 56% -> 56% | 68 s -> 79 s | 1.0 -> 1.0 | 8.0 -> 7.0 |
| Planning | Perfect bot | 100% -> 100% | 26 s -> 4 s | 0.0 -> 0.0 | 20.0 -> 162.0 |
| Planning | Typical | 90% -> 89% | 52 s -> 63 s | 0.0 -> 0.0 | 11.0 -> 9.0 |
| Planning | Weak bot | 60% -> 40% | 30 s -> 126 s | 1.0 -> 1.0 | 6.0 -> 5.0 |
| Memory | MCI | 33% -> 41% | 37 s -> 38 s | 1.0 -> 1.0 | 14.0 -> 15.0 |
| Memory | Perfect bot | 100% -> 100% | 4 s -> 9 s | 0.0 -> 0.0 | 73.0 -> 68.0 |
| Memory | Typical | 51% -> 45% | 30 s -> 34 s | 0.0 -> 1.0 | 18.0 -> 21.5 |
| Memory | Weak bot | 20% -> 20% | 457 s -> 457 s | 3.0 -> 3.0 | 8.0 -> 8.0 |

## Assumptions

Resident profiles (medians; every value an assumption, `src/lib/sim/profiles.ts`). Targets are proposals for the owner (`src/lib/sim/targets.ts`).

| Trait | Typical | MCI |
|---|---|---|
| Tap | 1200 ms | 1700 ms |
| Notice | 1500 ms | 2500 ms |
| Memory span | 5 | 4 |
| Look-alike confusion | 12% | 25% |
| Planning skill | 70% | 45% |
| Give-up patience | 90 s | 75 s |
| Pauses per minute | 0.1 | 0.2 |
| Share of cohort | 55% | 45% |

Targets: clears or holds 0.7-0.85; Free Me solved >= 0.8; 3-fail runs per 100 <= 5 (Baggage Sort 2); sessions with a clear >= 0.95; rounds per session >= 3; median round 60-180 s; overrun <= 90 s.
