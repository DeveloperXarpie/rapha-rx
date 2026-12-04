# Resident simulator report: two-up-warm-carry

**Date**: 2026-12-04
**Content Type**: Simulation report

- Variant: `two-up-warm-carry`: As above, with a daily warm-up; start at yesterday's level minus 2; idle pause 30 s; session 10 min; stays in the chosen game.
- Run: seed 1, 15 days, 20 residents per profile, tiredness on. App 1.48.0, ladder 0.5.

> **These numbers are uncalibrated.** The residents are invented (spec section 6): every number that depends on them is a hypothesis for the pilot to test, not a balance decision. A flag marked **structural** comes from the rules and fixed timings: the perfect bot breaks it too.

## 1. Flags

| What | Where | Who | Value | Target | Kind |
|---|---|---|---|---|---|
| Clears or holds outside the target range | Shopping List | Typical | 95% | 0.7-0.85 | assumption |
| Rounds too short or too long | Shopping List | Typical | 26 s | 60-180 s | assumption |
| Clears or holds outside the target range | Tiffin Time | Typical | 90% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Station Master | Typical | 95% | 0.7-0.85 | assumption |
| Rounds too short or too long | Station Master | Typical | 57 s | 60-180 s | assumption |
| Clears or holds outside the target range | Spot Focus | Typical | 99% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Shopping List | MCI | 94% | 0.7-0.85 | assumption |
| Rounds too short or too long | Shopping List | MCI | 36 s | 60-180 s | assumption |
| Clears or holds outside the target range | Station Master | MCI | 87% | 0.7-0.85 | assumption |
| Rounds too short or too long | Station Master | MCI | 49 s | 60-180 s | assumption |
| Clears or holds outside the target range | Spot Focus | MCI | 96% | 0.7-0.85 | assumption |

## 2. How a session feels

Per 10-minute category session. Ends on a clear: the last round before the score card. Drops: visible level drops.

| Category | Who | Sessions | Rounds | Overrun | First round clear | First clear at | Ends on a clear | Longest fail run | Drops | With a clear | Left a game | Stopped |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Attention | MCI | 299 | 7.0 | 52 s | 85% | 94 s | 68% | 0.0 | 0.6 | 99% | 0.01 | 1% |
| Attention | Perfect bot | 15 | 11.0 | 3 s | 100% | 75 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Attention | Typical | 300 | 8.0 | 43 s | 94% | 64 s | 89% | 0.0 | 0.5 | 100% | 0.01 | 0% |
| Attention | Weak bot | 15 | 6.0 | 25 s | 27% | 22 s | 7% | 1.0 | 1.2 | 47% | 0.00 | 0% |
| Planning | MCI | 297 | 7.0 | 62 s | 86% | 83 s | 56% | 1.0 | 1.1 | 98% | 0.01 | 0% |
| Planning | Perfect bot | 15 | 12.0 | 9 s | 100% | 32 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Planning | Typical | 300 | 8.0 | 45 s | 89% | 77 s | 76% | 0.0 | 0.6 | 100% | 0.00 | 0% |
| Planning | Weak bot | 15 | 5.0 | 78 s | 80% | 137 s | 27% | 1.0 | 1.1 | 100% | 0.00 | 0% |
| Memory | MCI | 300 | 15.0 | 32 s | 67% | 42 s | 38% | 1.0 | 1.2 | 100% | 0.01 | 0% |
| Memory | Perfect bot | 15 | 68.0 | 9 s | 100% | 9 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Memory | Typical | 300 | 20.5 | 27 s | 73% | 46 s | 44% | 1.0 | 0.8 | 100% | 0.00 | 0% |
| Memory | Weak bot | 15 | 8.0 | 61 s | 7% | 365 s | 13% | 3.0 | 0.1 | 47% | 0.00 | 0% |

Clear share by round position (1, 2, 3, 4, 5+):

| Category | Who | 1 | 2 | 3 | 4 | 5+ |
|---|---|---|---|---|---|---|
| Attention | MCI | 85% | 80% | 76% | 72% | 75% |
| Attention | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Attention | Typical | 94% | 95% | 88% | 93% | 91% |
| Attention | Weak bot | 27% | 7% | 20% | 7% | 42% |
| Planning | MCI | 86% | 81% | 82% | 76% | 71% |
| Planning | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Planning | Typical | 89% | 89% | 89% | 86% | 87% |
| Planning | Weak bot | 80% | 60% | 80% | 60% | 63% |
| Memory | MCI | 67% | 63% | 54% | 56% | 44% |
| Memory | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Memory | Typical | 73% | 65% | 55% | 55% | 45% |
| Memory | Weak bot | 7% | 7% | 7% | 7% | 9% |

## 3. Games

Felt success: Free Me counts a puzzle solved with a hint or restart; other games count clears and holds. Peak: median of each day's highest level.

| Game | Who | Rounds | Clear | Clear or hold | Felt success | Near miss | Gave up | Stopped at cap | Median round | p90 round | 3-fail runs /100 | Idle | Peak level | Ladder reached | New best days |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Baggage Sort | MCI | 776 | 72% | 83% | 83% | 6% | 0% | 0% | 103 s | 123 s | 0.5 | 2% | 5.0 | 36% | 31% |
| Baggage Sort | Perfect bot | 73 | 100% | 100% | 100% | 0% | 0% | 0% | 68 s | 92 s | 0.0 | 0% | 26.5 | 100% | 57% |
| Baggage Sort | Typical | 802 | 79% | 83% | 83% | 5% | 0% | 0% | 97 s | 101 s | 0.5 | 1% | 9.0 | 57% | 46% |
| Baggage Sort | Weak bot | 41 | 0% | 90% | 90% | 0% | 0% | 0% | 126 s | 133 s | 0.0 | 0% | 1.0 | 4% | 0% |
| Free Me | MCI | 887 | 84% | 84% | 95% | 11% | 5% | 0% | 93 s | 264 s | 0.1 | 8% | 11.0 | 93% | 41% |
| Free Me | Perfect bot | 810 | 100% | 100% | 100% | 0% | 0% | 0% | 4 s | 4 s | 0.0 | 0% | 30.0 | 100% | 0% |
| Free Me | Typical | 1184 | 95% | 95% | 99% | 4% | 1% | 0% | 64 s | 170 s | 0.0 | 3% | 27.0 | 100% | 42% |
| Free Me | Weak bot | 42 | 74% | 74% | 83% | 10% | 17% | 0% | 61 s | 235 s | 0.0 | 0% | 5.5 | 27% | 40% |
| Shopping List | MCI | 2771 | 42% | 94% | 94% | 31% | 0% | 0% | 36 s | 46 s | 0.0 | 1% | 5.0 | 30% | 7% |
| Shopping List | Perfect bot | 608 | 100% | 100% | 100% | 0% | 0% | 0% | 9 s | 9 s | 0.0 | 0% | 20.0 | 100% | 0% |
| Shopping List | Typical | 3685 | 41% | 95% | 95% | 38% | 0% | 0% | 26 s | 31 s | 0.0 | 0% | 7.0 | 80% | 26% |
| Shopping List | Weak bot | 58 | 10% | 76% | 76% | 66% | 0% | 0% | 71 s | 91 s | 1.7 | 0% | 1.0 | 10% | 17% |
| Tiffin Time | MCI | 1043 | 72% | 83% | 83% | 11% | 0% | 0% | 98 s | 131 s | 0.3 | 4% | 6.0 | 40% | 30% |
| Tiffin Time | Perfect bot | 129 | 100% | 100% | 100% | 0% | 0% | 0% | 50 s | 60 s | 0.0 | 0% | 30.0 | 100% | 11% |
| Tiffin Time | Typical | 1250 | 81% | 90% | 90% | 10% | 0% | 0% | 81 s | 101 s | 0.1 | 2% | 16.0 | 87% | 55% |
| Tiffin Time | Weak bot | 42 | 62% | 83% | 83% | 21% | 0% | 0% | 148 s | 163 s | 0.0 | 0% | 4.0 | 20% | 0% |
| Spot Focus | MCI | 1478 | 79% | 96% | 96% | 6% | 17% | 0% | 90 s | 137 s | 0.0 | 7% | 23.0 | 100% | 32% |
| Spot Focus | Perfect bot | 1316 | 100% | 100% | 100% | 0% | 0% | 0% | 3 s | 3 s | 0.0 | 0% | 24.0 | 100% | 0% |
| Spot Focus | Typical | 2013 | 97% | 99% | 99% | 1% | 3% | 0% | 65 s | 89 s | 0.0 | 3% | 24.0 | 100% | 6% |
| Spot Focus | Weak bot | 159 | 43% | 79% | 79% | 28% | 0% | 0% | 22 s | 33 s | 0.0 | 0% | 3.0 | 13% | 17% |
| Station Master | MCI | 1593 | 60% | 87% | 87% | 27% | 0% | 0% | 49 s | 81 s | 0.2 | 1% | 7.0 | 63% | 36% |
| Station Master | Perfect bot | 90 | 100% | 100% | 100% | 0% | 0% | 0% | 44 s | 44 s | 0.0 | 0% | 24.0 | 100% | 20% |
| Station Master | Typical | 1399 | 69% | 95% | 95% | 17% | 0% | 0% | 57 s | 97 s | 0.0 | 0% | 16.0 | 88% | 40% |
| Station Master | Weak bot | 60 | 5% | 30% | 30% | 25% | 0% | 0% | 84 s | 102 s | 11.7 | 0% | 1.0 | 8% | 14% |

## 4. Clear / hold / fail by level

### Baggage Sort

| Level | MCI | Typical |
|---|---|---|
| 1 | 76% / 15% / 8% (71, 92 s) | 87% / 7% / 7% (30, 81 s) |
| 2 | 84% / 12% / 4% (141, 105 s) | 100% / 0% / 0% (33, 99 s) |
| 3 | 86% / 7% / 7% (162, 105 s) | 93% / 7% / 0% (44, 99 s) |
| 4 | 77% / 15% / 8% (212, 104 s) | 93% / 7% / 0% (76, 98 s) |
| 5 | 45% / 7% / 48% (118, 100 s) | 78% / 5% / 17% (81, 98 s) |
| 6 | 49% / 2% / 49% (45, 86 s) | 80% / 6% / 15% (89, 84 s) |
| 7 | 30% / 5% / 65% (20, 80 s) | 81% / 1% / 18% (88, 84 s) |
| 8 | 60% / 0% / 40% (5, 95 s) | 84% / 2% / 14% (87, 84 s) |
| 9 | 50% / 0% / 50% (2, 74 s) | 79% / 3% / 18% (91, 99 s) |
| 10 | - | 68% / 4% / 28% (81, 99 s) |
| 11 | - | 56% / 4% / 40% (48, 98 s) |
| 12 | - | 65% / 4% / 30% (23, 98 s) |
| 13 | - | 59% / 12% / 29% (17, 98 s) |
| 14 | - | 50% / 0% / 50% (8, 58 s) |
| 15 | - | 40% / 20% / 40% (5, 80 s) |
| 16 | - | 0% / 0% / 100% (1, 90 s) |

### Free Me

| Level | MCI | Typical |
|---|---|---|
| 1 | 93% / 0% / 7% (27, 17 s) | 100% / 0% / 0% (20, 11 s) |
| 2 | 96% / 0% / 4% (27, 36 s) | 100% / 0% / 0% (20, 18 s) |
| 3 | 100% / 0% / 0% (38, 30 s) | 100% / 0% / 0% (20, 15 s) |
| 4 | 92% / 0% / 8% (53, 69 s) | 100% / 0% / 0% (20, 19 s) |
| 5 | 88% / 0% / 13% (48, 53 s) | 100% / 0% / 0% (21, 18 s) |
| 6 | 93% / 0% / 7% (68, 50 s) | 100% / 0% / 0% (21, 20 s) |
| 7 | 87% / 0% / 13% (94, 102 s) | 100% / 0% / 0% (23, 30 s) |
| 8 | 88% / 0% / 12% (101, 96 s) | 91% / 0% / 9% (22, 25 s) |
| 9 | 85% / 0% / 15% (113, 108 s) | 100% / 0% / 0% (23, 31 s) |
| 10 | 76% / 0% / 24% (102, 121 s) | 96% / 0% / 4% (26, 33 s) |
| 11 | 66% / 0% / 34% (73, 132 s) | 96% / 0% / 4% (27, 35 s) |
| 12 | 67% / 0% / 33% (52, 175 s) | 96% / 0% / 4% (27, 45 s) |
| 13 | 68% / 0% / 32% (31, 204 s) | 100% / 0% / 0% (30, 41 s) |
| 14 | 82% / 0% / 18% (17, 177 s) | 94% / 0% / 6% (32, 61 s) |
| 15 | 88% / 0% / 13% (8, 93 s) | 94% / 0% / 6% (34, 47 s) |
| 16 | 83% / 0% / 17% (6, 160 s) | 91% / 0% / 9% (34, 62 s) |
| 17 | 100% / 0% / 0% (4, 67 s) | 100% / 0% / 0% (31, 56 s) |
| 18 | 100% / 0% / 0% (4, 46 s) | 97% / 0% / 3% (29, 52 s) |
| 19 | 50% / 0% / 50% (4, 205 s) | 97% / 0% / 3% (31, 76 s) |
| 20 | 100% / 0% / 0% (4, 140 s) | 88% / 0% / 12% (34, 73 s) |
| 21 | 67% / 0% / 33% (3, 130 s) | 93% / 0% / 7% (28, 53 s) |
| 22 | 100% / 0% / 0% (1, 37 s) | 97% / 0% / 3% (36, 89 s) |
| 23 | 100% / 0% / 0% (1, 50 s) | 84% / 0% / 16% (43, 126 s) |
| 24 | 100% / 0% / 0% (2, 138 s) | 100% / 0% / 0% (41, 92 s) |
| 25 | 67% / 0% / 33% (3, 254 s) | 83% / 0% / 17% (36, 107 s) |
| 26 | 50% / 0% / 50% (2, 173 s) | 81% / 0% / 19% (31, 105 s) |
| 27 | 100% / 0% / 0% (1, 344 s) | 94% / 0% / 6% (31, 114 s) |
| 28 | - | 93% / 0% / 7% (74, 87 s) |
| 29 | - | 95% / 0% / 5% (64, 90 s) |
| 30 | - | 99% / 0% / 1% (275, 78 s) |

### Shopping List

| Level | MCI | Typical |
|---|---|---|
| 1 | 66% / 34% / 0% (61, 35 s) | 92% / 8% / 0% (24, 26 s) |
| 2 | 71% / 27% / 2% (188, 33 s) | 94% / 6% / 0% (32, 23 s) |
| 3 | 58% / 42% / 0% (498, 38 s) | 86% / 14% / 0% (81, 27 s) |
| 4 | 56% / 44% / 0% (1099, 37 s) | 88% / 12% / 0% (260, 27 s) |
| 5 | 8% / 73% / 19% (902, 33 s) | 31% / 64% / 6% (1128, 26 s) |
| 6 | 4% / 83% / 13% (23, 29 s) | 34% / 62% / 4% (762, 26 s) |
| 7 | - | 36% / 61% / 3% (534, 25 s) |
| 8 | - | 39% / 51% / 10% (250, 30 s) |
| 9 | - | 44% / 49% / 8% (181, 29 s) |
| 10 | - | 45% / 46% / 8% (106, 29 s) |
| 11 | - | 43% / 54% / 3% (147, 30 s) |
| 12 | - | 44% / 48% / 8% (85, 29 s) |
| 13 | - | 42% / 54% / 3% (59, 30 s) |
| 14 | - | 33% / 57% / 10% (30, 29 s) |
| 15 | - | 100% / 0% / 0% (4, 32 s) |
| 16 | - | 50% / 0% / 50% (2, 29 s) |

### Tiffin Time

| Level | MCI | Typical |
|---|---|---|
| 1 | 90% / 8% / 2% (59, 96 s) | 96% / 4% / 0% (23, 64 s) |
| 2 | 82% / 13% / 5% (99, 92 s) | 96% / 4% / 0% (24, 60 s) |
| 3 | 83% / 12% / 5% (126, 98 s) | 100% / 0% / 0% (24, 68 s) |
| 4 | 83% / 11% / 6% (196, 102 s) | 93% / 3% / 3% (30, 68 s) |
| 5 | 67% / 10% / 23% (169, 94 s) | 95% / 3% / 3% (37, 55 s) |
| 6 | 73% / 12% / 16% (147, 87 s) | 89% / 0% / 11% (27, 55 s) |
| 7 | 70% / 7% / 23% (141, 94 s) | 100% / 0% / 0% (32, 61 s) |
| 8 | 29% / 13% / 58% (79, 123 s) | 92% / 4% / 4% (49, 90 s) |
| 9 | 15% / 30% / 55% (20, 122 s) | 93% / 2% / 5% (57, 86 s) |
| 10 | 67% / 0% / 33% (3, 109 s) | 91% / 0% / 9% (68, 84 s) |
| 11 | 67% / 0% / 33% (3, 117 s) | 90% / 1% / 9% (81, 86 s) |
| 12 | 0% / 0% / 100% (1, 116 s) | 77% / 10% / 13% (86, 83 s) |
| 13 | - | 77% / 12% / 12% (77, 80 s) |
| 14 | - | 84% / 9% / 7% (82, 80 s) |
| 15 | - | 73% / 19% / 8% (88, 79 s) |
| 16 | - | 72% / 19% / 9% (86, 78 s) |
| 17 | - | 75% / 10% / 15% (73, 83 s) |
| 18 | - | 81% / 10% / 10% (83, 83 s) |
| 19 | - | 63% / 15% / 22% (68, 85 s) |
| 20 | - | 75% / 16% / 10% (51, 80 s) |
| 21 | - | 62% / 24% / 15% (55, 90 s) |
| 22 | - | 70% / 10% / 20% (30, 83 s) |
| 23 | - | 38% / 15% / 46% (13, 106 s) |
| 24 | - | 50% / 50% / 0% (4, 102 s) |
| 25 | - | 100% / 0% / 0% (1, 96 s) |
| 26 | - | 0% / 100% / 0% (1, 95 s) |

### Spot Focus

| Level | MCI | Typical |
|---|---|---|
| 1 | 95% / 5% / 0% (22, 12 s) | 100% / 0% / 0% (20, 9 s) |
| 2 | 100% / 0% / 0% (21, 15 s) | 100% / 0% / 0% (20, 10 s) |
| 3 | 100% / 0% / 0% (21, 16 s) | 100% / 0% / 0% (20, 11 s) |
| 4 | 100% / 0% / 0% (21, 20 s) | 100% / 0% / 0% (20, 13 s) |
| 5 | 100% / 0% / 0% (21, 22 s) | 100% / 0% / 0% (20, 14 s) |
| 6 | 100% / 0% / 0% (21, 22 s) | 100% / 0% / 0% (20, 14 s) |
| 7 | 100% / 0% / 0% (21, 22 s) | 100% / 0% / 0% (20, 14 s) |
| 8 | 100% / 0% / 0% (21, 26 s) | 100% / 0% / 0% (20, 16 s) |
| 9 | 100% / 0% / 0% (22, 33 s) | 100% / 0% / 0% (20, 17 s) |
| 10 | 96% / 4% / 0% (26, 35 s) | 100% / 0% / 0% (20, 21 s) |
| 11 | 92% / 4% / 4% (26, 39 s) | 100% / 0% / 0% (20, 22 s) |
| 12 | 94% / 6% / 0% (31, 49 s) | 100% / 0% / 0% (20, 25 s) |
| 13 | 96% / 0% / 4% (26, 37 s) | 100% / 0% / 0% (20, 19 s) |
| 14 | 100% / 0% / 0% (24, 36 s) | 100% / 0% / 0% (20, 22 s) |
| 15 | 98% / 2% / 0% (44, 51 s) | 100% / 0% / 0% (20, 26 s) |
| 16 | 86% / 9% / 5% (65, 64 s) | 100% / 0% / 0% (20, 30 s) |
| 17 | 67% / 30% / 2% (92, 89 s) | 100% / 0% / 0% (20, 39 s) |
| 18 | 70% / 25% / 5% (104, 88 s) | 100% / 0% / 0% (20, 42 s) |
| 19 | 62% / 29% / 9% (100, 92 s) | 100% / 0% / 0% (21, 48 s) |
| 20 | 70% / 30% / 0% (111, 92 s) | 97% / 3% / 0% (30, 52 s) |
| 21 | 71% / 29% / 1% (119, 96 s) | 100% / 0% / 0% (37, 55 s) |
| 22 | 81% / 15% / 4% (156, 98 s) | 97% / 3% / 0% (202, 57 s) |
| 23 | 76% / 16% / 8% (160, 121 s) | 98% / 1% / 1% (218, 66 s) |
| 24 | 71% / 19% / 10% (203, 118 s) | 96% / 3% / 1% (1145, 72 s) |

### Station Master

| Level | MCI | Typical |
|---|---|---|
| 1 | 56% / 28% / 17% (266, 43 s) | 88% / 8% / 4% (26, 33 s) |
| 2 | 58% / 30% / 12% (240, 40 s) | 90% / 10% / 0% (29, 32 s) |
| 3 | 56% / 32% / 13% (212, 42 s) | 93% / 7% / 0% (28, 32 s) |
| 4 | 57% / 27% / 16% (126, 40 s) | 91% / 9% / 0% (32, 32 s) |
| 5 | 74% / 13% / 12% (82, 55 s) | 100% / 0% / 0% (29, 42 s) |
| 6 | 67% / 29% / 4% (146, 58 s) | 100% / 0% / 0% (33, 42 s) |
| 7 | 68% / 21% / 11% (145, 59 s) | 97% / 3% / 0% (35, 40 s) |
| 8 | 63% / 28% / 9% (117, 56 s) | 86% / 14% / 0% (36, 41 s) |
| 9 | 68% / 25% / 8% (117, 56 s) | 98% / 3% / 0% (40, 40 s) |
| 10 | 43% / 27% / 30% (81, 79 s) | 84% / 10% / 6% (49, 49 s) |
| 11 | 53% / 22% / 25% (36, 68 s) | 81% / 16% / 4% (57, 52 s) |
| 12 | 33% / 17% / 50% (12, 81 s) | 86% / 7% / 7% (70, 53 s) |
| 13 | 44% / 33% / 22% (9, 84 s) | 88% / 9% / 4% (112, 51 s) |
| 14 | 33% / 0% / 67% (3, 165 s) | 54% / 40% / 6% (180, 69 s) |
| 15 | 0% / 100% / 0% (1, 135 s) | 60% / 37% / 3% (150, 68 s) |
| 16 | - | 62% / 33% / 5% (151, 67 s) |
| 17 | - | 55% / 40% / 5% (139, 70 s) |
| 18 | - | 58% / 36% / 6% (107, 69 s) |
| 19 | - | 42% / 36% / 22% (69, 88 s) |
| 20 | - | 29% / 54% / 17% (24, 89 s) |
| 21 | - | 0% / 67% / 33% (3, 103 s) |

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
