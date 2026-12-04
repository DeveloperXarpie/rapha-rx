# Resident simulator report: two-up-warm-carry

**Date**: 2026-12-04
**Content Type**: Simulation report

- Variant: `two-up-warm-carry`: As above, with a daily warm-up; start at yesterday's level minus 2; idle pause 30 s; session 10 min; stays in the chosen game.
- Run: seed 1, 5 days, 30 residents per profile, tiredness on. App 1.49.1, ladder 0.5.

> **These numbers are uncalibrated.** The residents are invented (spec section 6): every number that depends on them is a hypothesis for the pilot to test, not a balance decision. A flag marked **structural** comes from the rules and fixed timings: the perfect bot breaks it too.

## 1. Flags

| What | Where | Who | Value | Target | Kind |
|---|---|---|---|---|---|
| Clears or holds outside the target range | Shopping List | Typical | 96% | 0.7-0.85 | assumption |
| Rounds too short or too long | Shopping List | Typical | 26 s | 60-180 s | assumption |
| Clears or holds outside the target range | Spot Focus | Typical | 100% | 0.7-0.85 | assumption |
| Rounds too short or too long | Spot Focus | Typical | 51 s | 60-180 s | assumption |
| Rounds too short or too long | Free Me | Typical | 40 s | 60-180 s | assumption |
| Clears or holds outside the target range | Station Master | Typical | 96% | 0.7-0.85 | assumption |
| Rounds too short or too long | Station Master | Typical | 48 s | 60-180 s | assumption |
| Clears or holds outside the target range | Baggage Sort | Typical | 90% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Tiffin Time | Typical | 93% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Shopping List | MCI | 94% | 0.7-0.85 | assumption |
| Rounds too short or too long | Shopping List | MCI | 36 s | 60-180 s | assumption |
| Clears or holds outside the target range | Spot Focus | MCI | 98% | 0.7-0.85 | assumption |
| Rounds too short or too long | Spot Focus | MCI | 48 s | 60-180 s | assumption |
| Clears or holds outside the target range | Station Master | MCI | 89% | 0.7-0.85 | assumption |
| Rounds too short or too long | Station Master | MCI | 45 s | 60-180 s | assumption |
| Clears or holds outside the target range | Baggage Sort | MCI | 86% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Tiffin Time | MCI | 87% | 0.7-0.85 | assumption |
| Most of the ladder is out of reach in a day | Baggage Sort | Perfect bot | 46% | >= 0.9 | structural |
| Most of the ladder is out of reach in a day | Tiffin Time | Perfect bot | 67% | >= 0.9 | structural |

## 2. How a session feels

Per 10-minute category session. Ends on a clear: the last round before the score card. Drops: visible level drops.

| Category | Who | Sessions | Rounds | Overrun | First round clear | First clear at | Ends on a clear | Longest fail run | Drops | With a clear | Left a game | Stopped |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Attention | MCI | 150 | 7.0 | 42 s | 89% | 83 s | 75% | 0.0 | 0.5 | 100% | 0.00 | 0% |
| Attention | Perfect bot | 5 | 188.0 | 2 s | 100% | 3 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Attention | Typical | 150 | 8.0 | 41 s | 95% | 63 s | 91% | 0.0 | 0.3 | 100% | 0.00 | 0% |
| Attention | Weak bot | 5 | 5.0 | 32 s | 0% | 43 s | 0% | 0.0 | 0.6 | 20% | 0.00 | 0% |
| Planning | MCI | 150 | 7.0 | 62 s | 80% | 81 s | 63% | 1.0 | 0.8 | 99% | 0.01 | 1% |
| Planning | Perfect bot | 5 | 162.0 | 2 s | 100% | 4 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Planning | Typical | 150 | 9.0 | 40 s | 91% | 59 s | 86% | 0.0 | 0.5 | 100% | 0.00 | 0% |
| Planning | Weak bot | 5 | 5.0 | 130 s | 100% | 66 s | 20% | 1.0 | 1.0 | 100% | 0.00 | 0% |
| Memory | MCI | 150 | 16.0 | 34 s | 56% | 43 s | 35% | 1.0 | 1.0 | 100% | 0.01 | 0% |
| Memory | Perfect bot | 5 | 68.0 | 9 s | 100% | 9 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Memory | Typical | 150 | 21.0 | 25 s | 84% | 33 s | 43% | 0.0 | 0.7 | 100% | 0.00 | 0% |
| Memory | Weak bot | 5 | 9.0 | 96 s | 20% | 376 s | 20% | 1.0 | 0.0 | 40% | 0.00 | 0% |

Clear share by round position (1, 2, 3, 4, 5+):

| Category | Who | 1 | 2 | 3 | 4 | 5+ |
|---|---|---|---|---|---|---|
| Attention | MCI | 89% | 89% | 77% | 75% | 85% |
| Attention | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Attention | Typical | 95% | 94% | 95% | 90% | 95% |
| Attention | Weak bot | 0% | 20% | 20% | 20% | 36% |
| Planning | MCI | 80% | 87% | 83% | 81% | 81% |
| Planning | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Planning | Typical | 91% | 95% | 89% | 92% | 94% |
| Planning | Weak bot | 100% | 60% | 60% | 100% | 67% |
| Memory | MCI | 56% | 63% | 52% | 57% | 46% |
| Memory | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Memory | Typical | 84% | 73% | 68% | 70% | 47% |
| Memory | Weak bot | 20% | 0% | 0% | 0% | 5% |

## 3. Games

Felt success: Free Me counts a puzzle solved with a hint or restart; other games count clears and holds. Peak: median of each day's highest level.

| Game | Who | Rounds | Clear | Clear or hold | Felt success | Near miss | Gave up | Stopped at cap | Median round | p90 round | 3-fail runs /100 | Idle | Peak level | Ladder reached | New best days |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Baggage Sort | MCI | 419 | 73% | 86% | 86% | 6% | 0% | 0% | 104 s | 124 s | 0.2 | 2% | 5.0 | 25% | 29% |
| Baggage Sort | Perfect bot | 14 | 100% | 100% | 100% | 0% | 0% | 0% | 92 s | 93 s | 0.0 | 0% | 10.5 | 46% | 100% |
| Baggage Sort | Typical | 439 | 84% | 90% | 90% | 3% | 0% | 0% | 97 s | 101 s | 0.2 | 2% | 8.0 | 54% | 64% |
| Baggage Sort | Weak bot | 20 | 0% | 100% | 100% | 0% | 0% | 0% | 126 s | 132 s | 0.0 | 0% | 1.0 | 4% | 0% |
| Free Me | MCI | 506 | 90% | 90% | 97% | 7% | 3% | 0% | 66 s | 208 s | 0.0 | 7% | 11.0 | 83% | 65% |
| Free Me | Perfect bot | 648 | 100% | 100% | 100% | 0% | 0% | 0% | 4 s | 4 s | 0.0 | 0% | 30.0 | 100% | 0% |
| Free Me | Typical | 805 | 98% | 98% | 100% | 2% | 0% | 0% | 40 s | 104 s | 0.0 | 2% | 22.0 | 100% | 79% |
| Free Me | Weak bot | 25 | 84% | 84% | 92% | 4% | 8% | 0% | 57 s | 255 s | 0.0 | 0% | 10.0 | 37% | 100% |
| Shopping List | MCI | 1516 | 44% | 94% | 94% | 29% | 0% | 0% | 36 s | 46 s | 0.0 | 1% | 5.0 | 30% | 8% |
| Shopping List | Perfect bot | 206 | 100% | 100% | 100% | 0% | 0% | 0% | 9 s | 9 s | 0.0 | 0% | 20.0 | 100% | 0% |
| Shopping List | Typical | 1907 | 42% | 96% | 96% | 36% | 0% | 0% | 26 s | 30 s | 0.0 | 0% | 6.0 | 70% | 45% |
| Shopping List | Weak bot | 24 | 8% | 92% | 92% | 83% | 0% | 0% | 87 s | 91 s | 0.0 | 0% | 1.0 | 10% | 50% |
| Tiffin Time | MCI | 596 | 75% | 87% | 87% | 12% | 0% | 0% | 97 s | 134 s | 0.3 | 5% | 6.0 | 30% | 49% |
| Tiffin Time | Perfect bot | 19 | 100% | 100% | 100% | 0% | 0% | 0% | 32 s | 38 s | 0.0 | 0% | 20.0 | 67% | - |
| Tiffin Time | Typical | 766 | 87% | 93% | 93% | 6% | 0% | 0% | 72 s | 101 s | 0.0 | 2% | 11.0 | 63% | 82% |
| Tiffin Time | Weak bot | 10 | 50% | 90% | 90% | 40% | 0% | 0% | 150 s | 169 s | 0.0 | 0% | 2.5 | 10% | 0% |
| Spot Focus | MCI | 1010 | 89% | 98% | 98% | 5% | 9% | 0% | 48 s | 109 s | 0.0 | 6% | 20.0 | 100% | 71% |
| Spot Focus | Perfect bot | 564 | 100% | 100% | 100% | 0% | 0% | 0% | 3 s | 3 s | 0.0 | 0% | 24.0 | 100% | 0% |
| Spot Focus | Typical | 1195 | 98% | 100% | 100% | 1% | 2% | 0% | 51 s | 87 s | 0.0 | 4% | 24.0 | 100% | 29% |
| Spot Focus | Weak bot | 22 | 50% | 77% | 77% | 23% | 0% | 0% | 33 s | 33 s | 0.0 | 0% | 3.0 | 13% | - |
| Station Master | MCI | 779 | 58% | 89% | 89% | 31% | 0% | 0% | 45 s | 70 s | 0.1 | 1% | 4.0 | 50% | 44% |
| Station Master | Perfect bot | 34 | 100% | 100% | 100% | 0% | 0% | 0% | 38 s | 44 s | 0.0 | 0% | 22.5 | 100% | 100% |
| Station Master | Typical | 826 | 80% | 96% | 96% | 14% | 0% | 0% | 48 s | 81 s | 0.0 | 0% | 14.0 | 92% | 63% |
| Station Master | Weak bot | 15 | 0% | 33% | 33% | 33% | 0% | 0% | 90 s | 102 s | 6.7 | 0% | 1.0 | 4% | 0% |

## 4. Clear / hold / fail by level

### Baggage Sort

| Level | MCI | Typical |
|---|---|---|
| 1 | 77% / 13% / 10% (69, 92 s) | 92% / 5% / 3% (39, 82 s) |
| 2 | 87% / 11% / 3% (76, 107 s) | 90% / 5% / 5% (42, 99 s) |
| 3 | 85% / 10% / 5% (82, 106 s) | 95% / 5% / 0% (43, 99 s) |
| 4 | 80% / 15% / 5% (115, 105 s) | 91% / 9% / 0% (56, 99 s) |
| 5 | 39% / 9% / 53% (57, 101 s) | 72% / 7% / 21% (43, 98 s) |
| 6 | 15% / 30% / 55% (20, 92 s) | 83% / 8% / 8% (60, 85 s) |
| 7 | - | 83% / 5% / 12% (58, 84 s) |
| 8 | - | 86% / 0% / 14% (28, 84 s) |
| 9 | - | 77% / 0% / 23% (30, 99 s) |
| 10 | - | 61% / 11% / 28% (18, 99 s) |
| 11 | - | 75% / 0% / 25% (8, 99 s) |
| 12 | - | 67% / 0% / 33% (6, 99 s) |
| 13 | - | 100% / 0% / 0% (3, 99 s) |
| 14 | - | 75% / 0% / 25% (4, 82 s) |
| 15 | - | 0% / 0% / 100% (1, 69 s) |

### Free Me

| Level | MCI | Typical |
|---|---|---|
| 1 | 92% / 0% / 8% (36, 18 s) | 100% / 0% / 0% (29, 11 s) |
| 2 | 100% / 0% / 0% (37, 28 s) | 100% / 0% / 0% (29, 16 s) |
| 3 | 98% / 0% / 2% (46, 28 s) | 100% / 0% / 0% (29, 14 s) |
| 4 | 94% / 0% / 6% (49, 67 s) | 100% / 0% / 0% (29, 20 s) |
| 5 | 96% / 0% / 4% (48, 45 s) | 100% / 0% / 0% (29, 18 s) |
| 6 | 93% / 0% / 7% (43, 72 s) | 100% / 0% / 0% (29, 19 s) |
| 7 | 93% / 0% / 7% (45, 78 s) | 100% / 0% / 0% (30, 24 s) |
| 8 | 88% / 0% / 12% (43, 85 s) | 100% / 0% / 0% (31, 25 s) |
| 9 | 81% / 0% / 19% (37, 98 s) | 100% / 0% / 0% (32, 34 s) |
| 10 | 94% / 0% / 6% (35, 84 s) | 97% / 0% / 3% (32, 30 s) |
| 11 | 77% / 0% / 23% (39, 136 s) | 97% / 0% / 3% (31, 31 s) |
| 12 | 64% / 0% / 36% (22, 161 s) | 100% / 0% / 0% (29, 43 s) |
| 13 | 67% / 0% / 33% (9, 148 s) | 100% / 0% / 0% (34, 39 s) |
| 14 | 67% / 0% / 33% (3, 191 s) | 91% / 0% / 9% (34, 52 s) |
| 15 | 100% / 0% / 0% (1, 109 s) | 97% / 0% / 3% (35, 44 s) |
| 16 | 100% / 0% / 0% (1, 95 s) | 94% / 0% / 6% (33, 47 s) |
| 17 | 100% / 0% / 0% (1, 45 s) | 100% / 0% / 0% (30, 50 s) |
| 18 | 100% / 0% / 0% (2, 89 s) | 100% / 0% / 0% (34, 56 s) |
| 19 | 100% / 0% / 0% (2, 209 s) | 97% / 0% / 3% (29, 49 s) |
| 20 | 100% / 0% / 0% (2, 140 s) | 100% / 0% / 0% (25, 45 s) |
| 21 | 100% / 0% / 0% (2, 183 s) | 100% / 0% / 0% (24, 49 s) |
| 22 | 100% / 0% / 0% (1, 174 s) | 100% / 0% / 0% (21, 54 s) |
| 23 | 100% / 0% / 0% (1, 162 s) | 95% / 0% / 5% (20, 66 s) |
| 24 | 100% / 0% / 0% (1, 123 s) | 100% / 0% / 0% (23, 66 s) |
| 25 | - | 95% / 0% / 5% (19, 67 s) |
| 26 | - | 100% / 0% / 0% (20, 73 s) |
| 27 | - | 89% / 0% / 11% (18, 68 s) |
| 28 | - | 92% / 0% / 8% (12, 79 s) |
| 29 | - | 89% / 0% / 11% (9, 75 s) |
| 30 | - | 96% / 0% / 4% (26, 75 s) |

### Shopping List

| Level | MCI | Typical |
|---|---|---|
| 1 | 73% / 27% / 0% (71, 33 s) | 100% / 0% / 0% (30, 24 s) |
| 2 | 70% / 29% / 1% (143, 32 s) | 82% / 18% / 0% (51, 23 s) |
| 3 | 54% / 46% / 0% (321, 39 s) | 82% / 18% / 0% (84, 27 s) |
| 4 | 58% / 42% / 0% (544, 37 s) | 81% / 19% / 0% (222, 27 s) |
| 5 | 7% / 73% / 19% (436, 34 s) | 32% / 63% / 5% (795, 26 s) |
| 6 | 0% / 0% / 100% (1, 40 s) | 27% / 68% / 5% (459, 25 s) |
| 7 | - | 35% / 60% / 5% (174, 26 s) |
| 8 | - | 34% / 57% / 9% (56, 29 s) |
| 9 | - | 50% / 50% / 0% (4, 30 s) |
| 10 | - | 50% / 50% / 0% (12, 29 s) |
| 11 | - | 100% / 0% / 0% (3, 27 s) |
| 12 | - | 67% / 33% / 0% (3, 31 s) |
| 13 | - | 30% / 70% / 0% (10, 32 s) |
| 14 | - | 0% / 100% / 0% (4, 32 s) |

### Tiffin Time

| Level | MCI | Typical |
|---|---|---|
| 1 | 78% / 16% / 6% (83, 101 s) | 92% / 8% / 0% (36, 64 s) |
| 2 | 82% / 13% / 5% (98, 89 s) | 96% / 4% / 0% (45, 58 s) |
| 3 | 80% / 12% / 8% (95, 101 s) | 89% / 6% / 6% (53, 66 s) |
| 4 | 81% / 11% / 7% (97, 101 s) | 91% / 7% / 2% (57, 66 s) |
| 5 | 74% / 9% / 17% (93, 93 s) | 100% / 0% / 0% (53, 53 s) |
| 6 | 77% / 2% / 21% (61, 93 s) | 92% / 5% / 3% (60, 53 s) |
| 7 | 64% / 15% / 21% (47, 100 s) | 94% / 0% / 6% (62, 58 s) |
| 8 | 14% / 27% / 59% (22, 133 s) | 90% / 3% / 7% (68, 84 s) |
| 9 | - | 89% / 2% / 10% (62, 83 s) |
| 10 | - | 93% / 4% / 4% (55, 83 s) |
| 11 | - | 82% / 9% / 9% (65, 87 s) |
| 12 | - | 70% / 11% / 19% (47, 83 s) |
| 13 | - | 76% / 15% / 9% (33, 80 s) |
| 14 | - | 72% / 7% / 21% (29, 78 s) |
| 15 | - | 73% / 13% / 13% (15, 73 s) |
| 16 | - | 83% / 8% / 8% (12, 78 s) |
| 17 | - | 55% / 27% / 18% (11, 93 s) |
| 18 | - | 100% / 0% / 0% (3, 73 s) |

### Spot Focus

| Level | MCI | Typical |
|---|---|---|
| 1 | 97% / 3% / 0% (32, 12 s) | 100% / 0% / 0% (30, 9 s) |
| 2 | 100% / 0% / 0% (31, 15 s) | 100% / 0% / 0% (30, 10 s) |
| 3 | 100% / 0% / 0% (31, 17 s) | 100% / 0% / 0% (30, 12 s) |
| 4 | 100% / 0% / 0% (31, 21 s) | 100% / 0% / 0% (30, 13 s) |
| 5 | 97% / 3% / 0% (35, 24 s) | 100% / 0% / 0% (30, 15 s) |
| 6 | 97% / 0% / 3% (34, 24 s) | 100% / 0% / 0% (30, 15 s) |
| 7 | 100% / 0% / 0% (33, 23 s) | 100% / 0% / 0% (30, 13 s) |
| 8 | 97% / 3% / 0% (35, 28 s) | 100% / 0% / 0% (30, 15 s) |
| 9 | 95% / 5% / 0% (39, 32 s) | 100% / 0% / 0% (30, 19 s) |
| 10 | 98% / 0% / 2% (44, 37 s) | 100% / 0% / 0% (30, 20 s) |
| 11 | 90% / 8% / 2% (48, 46 s) | 100% / 0% / 0% (30, 24 s) |
| 12 | 84% / 16% / 0% (43, 50 s) | 100% / 0% / 0% (30, 26 s) |
| 13 | 97% / 3% / 0% (37, 33 s) | 100% / 0% / 0% (30, 20 s) |
| 14 | 100% / 0% / 0% (38, 38 s) | 100% / 0% / 0% (30, 24 s) |
| 15 | 91% / 9% / 0% (47, 46 s) | 100% / 0% / 0% (30, 25 s) |
| 16 | 93% / 6% / 2% (54, 52 s) | 100% / 0% / 0% (30, 30 s) |
| 17 | 89% / 11% / 0% (64, 65 s) | 100% / 0% / 0% (30, 40 s) |
| 18 | 70% / 26% / 4% (76, 78 s) | 100% / 0% / 0% (30, 44 s) |
| 19 | 78% / 13% / 9% (45, 81 s) | 100% / 0% / 0% (30, 51 s) |
| 20 | 84% / 13% / 2% (45, 87 s) | 97% / 3% / 0% (37, 54 s) |
| 21 | 80% / 20% / 0% (50, 88 s) | 100% / 0% / 0% (48, 57 s) |
| 22 | 80% / 15% / 5% (41, 94 s) | 99% / 1% / 0% (86, 59 s) |
| 23 | 71% / 24% / 5% (42, 109 s) | 97% / 1% / 1% (76, 70 s) |
| 24 | 74% / 14% / 11% (35, 117 s) | 95% / 4% / 1% (378, 75 s) |

### Station Master

| Level | MCI | Typical |
|---|---|---|
| 1 | 54% / 34% / 12% (275, 43 s) | 92% / 8% / 0% (36, 33 s) |
| 2 | 52% / 37% / 11% (207, 43 s) | 86% / 12% / 2% (42, 32 s) |
| 3 | 62% / 24% / 14% (95, 40 s) | 84% / 16% / 0% (45, 33 s) |
| 4 | 55% / 33% / 12% (60, 40 s) | 91% / 9% / 0% (43, 32 s) |
| 5 | 81% / 16% / 3% (37, 55 s) | 96% / 4% / 0% (46, 42 s) |
| 6 | 80% / 8% / 12% (25, 58 s) | 91% / 9% / 0% (53, 41 s) |
| 7 | 70% / 25% / 5% (20, 56 s) | 100% / 0% / 0% (41, 40 s) |
| 8 | 78% / 22% / 0% (18, 58 s) | 95% / 5% / 0% (43, 41 s) |
| 9 | 63% / 26% / 11% (19, 58 s) | 86% / 12% / 2% (43, 41 s) |
| 10 | 56% / 25% / 19% (16, 76 s) | 79% / 17% / 3% (58, 52 s) |
| 11 | 80% / 0% / 20% (5, 73 s) | 85% / 9% / 6% (53, 51 s) |
| 12 | 0% / 0% / 100% (2, 103 s) | 94% / 2% / 4% (47, 52 s) |
| 13 | - | 87% / 8% / 5% (61, 50 s) |
| 14 | - | 53% / 39% / 8% (87, 72 s) |
| 15 | - | 53% / 40% / 8% (53, 70 s) |
| 16 | - | 42% / 48% / 10% (31, 72 s) |
| 17 | - | 65% / 35% / 0% (17, 67 s) |
| 18 | - | 63% / 13% / 25% (8, 65 s) |
| 19 | - | 75% / 25% / 0% (8, 61 s) |
| 20 | - | 57% / 29% / 14% (7, 80 s) |
| 21 | - | 67% / 33% / 0% (3, 80 s) |
| 22 | - | 0% / 100% / 0% (1, 93 s) |

## 5. Sample sessions

One resident per profile, each category session in order: C clear, H hold, F fail, T second trip, X stopped at the cap.

- **Typical** (typical-0):
  - day 1, session 1: `C C H C C C H C C F C C H C H H C C H C H H F T`
  - day 1, session 2: `C C C C C C C C C C C C C C C C C C C C C C C`
  - day 1, session 3: `C C C C C C C C C C C C C C C`
  - day 2, session 1: `C C C C C C C H C C C C H H`
  - day 2, session 2: `C C C C C C F`
  - day 2, session 3: `F C C C C C C C`
- **MCI** (mci-0):
  - day 1, session 1: `C H C C H H C C H H H C C F T`
  - day 1, session 2: `C C C C C C C C C C C C C C C H C`
  - day 1, session 3: `C C C C C C C C F`
  - day 2, session 1: `H F C C H C F C C H C C`
  - day 2, session 2: `F C C C C C`
  - day 2, session 3: `C C H H C C`
- **Perfect bot** (perfectBot-0):
  - day 1, session 1: `C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C T`
  - day 1, session 2: `C C C C C C C`
  - day 1, session 3: `C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C`
  - day 2, session 1: `C C C C C C C C C C C C C C C C C C C C`
  - day 2, session 2: `C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C`
  - day 2, session 3: `C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C`
- **Weak bot** (weakBot-0):
  - day 1, session 1: `F H F H H H H C T`
  - day 1, session 2: `H H H H H`
  - day 1, session 3: `C F C C C C F C C C C`
  - day 2, session 1: `F H F H H F F`
  - day 2, session 2: `H H H H H`
  - day 2, session 3: `C C H C H`

## 6. Compared with `baseline`

**Cleared** (2): Rounds too short or too long, Free Me, MCI; Most of the ladder is out of reach in a day, Station Master, Perfect bot.

**New** (1): Clears or holds outside the target range, Baggage Sort, MCI.

| Category | Who | Ends on a clear | First clear at | Longest fail run | Rounds |
|---|---|---|---|---|---|
| Attention | MCI | 68% -> 75% | 13 s -> 83 s | 0.0 -> 0.0 | 17.0 -> 7.0 |
| Attention | Perfect bot | 100% -> 100% | 3 s -> 3 s | 0.0 -> 0.0 | 188.0 -> 188.0 |
| Attention | Typical | 93% -> 91% | 9 s -> 63 s | 0.0 -> 0.0 | 22.0 -> 8.0 |
| Attention | Weak bot | 0% -> 0% | 43 s -> 43 s | 0.0 -> 0.0 | 5.0 -> 5.0 |
| Planning | MCI | 57% -> 63% | 71 s -> 81 s | 1.0 -> 1.0 | 8.0 -> 7.0 |
| Planning | Perfect bot | 100% -> 100% | 4 s -> 4 s | 0.0 -> 0.0 | 162.0 -> 162.0 |
| Planning | Typical | 91% -> 86% | 50 s -> 59 s | 0.0 -> 0.0 | 10.0 -> 9.0 |
| Planning | Weak bot | 20% -> 20% | 39 s -> 66 s | 1.0 -> 1.0 | 7.0 -> 5.0 |
| Memory | MCI | 27% -> 35% | 40 s -> 43 s | 1.0 -> 1.0 | 15.0 -> 16.0 |
| Memory | Perfect bot | 100% -> 100% | 4 s -> 9 s | 0.0 -> 0.0 | 73.0 -> 68.0 |
| Memory | Typical | 40% -> 43% | 29 s -> 33 s | 1.0 -> 0.0 | 21.0 -> 21.0 |
| Memory | Weak bot | 20% -> 20% | 376 s -> 376 s | 1.0 -> 1.0 | 9.0 -> 9.0 |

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
