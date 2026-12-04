# Resident simulator report: two-up-warm-carry

**Date**: 2026-12-04
**Content Type**: Simulation report

- Variant: `two-up-warm-carry`: As above, with a daily warm-up; start at yesterday's level minus 2; idle pause 30 s; session 10 min; stays in the chosen game.
- Run: seed 1, 15 days, 20 residents per profile, tiredness on. App 1.49.1, ladder 0.5.

> **These numbers are uncalibrated.** The residents are invented (spec section 6): every number that depends on them is a hypothesis for the pilot to test, not a balance decision. A flag marked **structural** comes from the rules and fixed timings: the perfect bot breaks it too.

## 1. Flags

| What | Where | Who | Value | Target | Kind |
|---|---|---|---|---|---|
| Clears or holds outside the target range | Shopping List | Typical | 96% | 0.7-0.85 | assumption |
| Rounds too short or too long | Shopping List | Typical | 26 s | 60-180 s | assumption |
| Clears or holds outside the target range | Spot Focus | Typical | 99% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Station Master | Typical | 94% | 0.7-0.85 | assumption |
| Rounds too short or too long | Station Master | Typical | 59 s | 60-180 s | assumption |
| Clears or holds outside the target range | Tiffin Time | Typical | 89% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Shopping List | MCI | 93% | 0.7-0.85 | assumption |
| Rounds too short or too long | Shopping List | MCI | 36 s | 60-180 s | assumption |
| Clears or holds outside the target range | Spot Focus | MCI | 95% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Station Master | MCI | 87% | 0.7-0.85 | assumption |
| Rounds too short or too long | Station Master | MCI | 47 s | 60-180 s | assumption |

## 2. How a session feels

Per 10-minute category session. Ends on a clear: the last round before the score card. Drops: visible level drops.

| Category | Who | Sessions | Rounds | Overrun | First round clear | First clear at | Ends on a clear | Longest fail run | Drops | With a clear | Left a game | Stopped |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Attention | MCI | 300 | 7.0 | 52 s | 84% | 94 s | 70% | 0.0 | 0.6 | 100% | 0.02 | 1% |
| Attention | Perfect bot | 15 | 188.0 | 2 s | 100% | 3 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Attention | Typical | 299 | 8.0 | 40 s | 91% | 67 s | 89% | 0.0 | 0.5 | 100% | 0.00 | 0% |
| Attention | Weak bot | 15 | 5.0 | 31 s | 27% | 22 s | 27% | 0.0 | 1.2 | 40% | 0.00 | 0% |
| Planning | MCI | 296 | 6.5 | 64 s | 81% | 87 s | 55% | 1.0 | 1.0 | 99% | 0.01 | 1% |
| Planning | Perfect bot | 15 | 19.0 | 5 s | 100% | 31 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Planning | Typical | 299 | 8.0 | 45 s | 89% | 77 s | 80% | 0.0 | 0.6 | 100% | 0.01 | 0% |
| Planning | Weak bot | 15 | 5.0 | 101 s | 80% | 132 s | 40% | 1.0 | 1.0 | 100% | 0.00 | 0% |
| Memory | MCI | 300 | 15.5 | 33 s | 66% | 41 s | 43% | 1.0 | 1.2 | 100% | 0.00 | 0% |
| Memory | Perfect bot | 15 | 20.0 | 9 s | 100% | 22 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Memory | Typical | 300 | 21.0 | 26 s | 72% | 44 s | 40% | 1.0 | 0.8 | 100% | 0.00 | 0% |
| Memory | Weak bot | 15 | 9.0 | 59 s | 13% | 245 s | 13% | 2.0 | 0.1 | 60% | 0.00 | 0% |

Clear share by round position (1, 2, 3, 4, 5+):

| Category | Who | 1 | 2 | 3 | 4 | 5+ |
|---|---|---|---|---|---|---|
| Attention | MCI | 84% | 83% | 71% | 70% | 76% |
| Attention | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Attention | Typical | 91% | 91% | 92% | 89% | 91% |
| Attention | Weak bot | 27% | 20% | 13% | 33% | 39% |
| Planning | MCI | 81% | 83% | 77% | 71% | 75% |
| Planning | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Planning | Typical | 89% | 88% | 88% | 86% | 86% |
| Planning | Weak bot | 80% | 40% | 67% | 93% | 72% |
| Memory | MCI | 66% | 62% | 51% | 54% | 44% |
| Memory | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Memory | Typical | 72% | 61% | 56% | 58% | 43% |
| Memory | Weak bot | 13% | 0% | 27% | 0% | 7% |

## 3. Games

Felt success: Free Me counts a puzzle solved with a hint or restart; other games count clears and holds. Peak: median of each day's highest level.

| Game | Who | Rounds | Clear | Clear or hold | Felt success | Near miss | Gave up | Stopped at cap | Median round | p90 round | 3-fail runs /100 | Idle | Peak level | Ladder reached | New best days |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Baggage Sort | MCI | 813 | 72% | 84% | 84% | 6% | 0% | 0% | 103 s | 123 s | 0.2 | 2% | 5.0 | 29% | 25% |
| Baggage Sort | Perfect bot | 50 | 100% | 100% | 100% | 0% | 0% | 0% | 77 s | 93 s | 0.0 | 0% | 21.0 | 100% | 80% |
| Baggage Sort | Typical | 878 | 79% | 84% | 84% | 4% | 0% | 0% | 98 s | 101 s | 0.2 | 1% | 9.0 | 54% | 43% |
| Baggage Sort | Weak bot | 45 | 0% | 98% | 98% | 0% | 0% | 0% | 127 s | 135 s | 0.0 | 0% | 1.0 | 4% | 0% |
| Free Me | MCI | 809 | 84% | 84% | 94% | 10% | 6% | 0% | 96 s | 283 s | 0.0 | 8% | 12.0 | 83% | 41% |
| Free Me | Perfect bot | 1134 | 100% | 100% | 100% | 0% | 0% | 0% | 4 s | 4 s | 0.0 | 0% | 30.0 | 100% | 0% |
| Free Me | Typical | 1114 | 96% | 96% | 100% | 3% | 0% | 0% | 64 s | 173 s | 0.0 | 3% | 28.0 | 100% | 42% |
| Free Me | Weak bot | 51 | 78% | 78% | 90% | 6% | 10% | 0% | 66 s | 246 s | 0.0 | 0% | 5.0 | 37% | 33% |
| Shopping List | MCI | 3010 | 42% | 93% | 93% | 30% | 0% | 0% | 36 s | 46 s | 0.0 | 1% | 5.0 | 30% | 5% |
| Shopping List | Perfect bot | 474 | 100% | 100% | 100% | 0% | 0% | 0% | 9 s | 9 s | 0.0 | 0% | 20.0 | 100% | 0% |
| Shopping List | Typical | 3847 | 40% | 96% | 96% | 39% | 0% | 0% | 26 s | 30 s | 0.0 | 0% | 7.0 | 85% | 26% |
| Shopping List | Weak bot | 66 | 12% | 80% | 80% | 68% | 0% | 0% | 79 s | 90 s | 0.0 | 0% | 1.0 | 10% | 14% |
| Tiffin Time | MCI | 1088 | 72% | 84% | 84% | 12% | 0% | 0% | 97 s | 133 s | 0.2 | 5% | 6.0 | 40% | 29% |
| Tiffin Time | Perfect bot | 107 | 100% | 100% | 100% | 0% | 0% | 0% | 50 s | 60 s | 0.0 | 0% | 30.0 | 100% | 14% |
| Tiffin Time | Typical | 1325 | 79% | 89% | 89% | 10% | 0% | 0% | 80 s | 102 s | 0.2 | 2% | 15.0 | 97% | 53% |
| Tiffin Time | Weak bot | 40 | 60% | 85% | 85% | 25% | 0% | 0% | 136 s | 163 s | 0.0 | 0% | 2.5 | 10% | 0% |
| Spot Focus | MCI | 1486 | 79% | 95% | 95% | 7% | 16% | 0% | 87 s | 130 s | 0.0 | 7% | 23.0 | 100% | 29% |
| Spot Focus | Perfect bot | 1692 | 100% | 100% | 100% | 0% | 0% | 0% | 3 s | 3 s | 0.0 | 0% | 24.0 | 100% | 0% |
| Spot Focus | Typical | 1878 | 97% | 99% | 99% | 1% | 3% | 0% | 65 s | 92 s | 0.0 | 4% | 24.0 | 100% | 8% |
| Spot Focus | Weak bot | 134 | 46% | 74% | 74% | 22% | 0% | 0% | 22 s | 33 s | 1.5 | 0% | 3.0 | 13% | 0% |
| Station Master | MCI | 1511 | 59% | 87% | 87% | 28% | 0% | 0% | 47 s | 74 s | 0.4 | 1% | 5.0 | 58% | 39% |
| Station Master | Perfect bot | 118 | 100% | 100% | 100% | 0% | 0% | 0% | 44 s | 44 s | 0.0 | 0% | 24.0 | 100% | 14% |
| Station Master | Typical | 1346 | 68% | 94% | 94% | 18% | 0% | 0% | 59 s | 100 s | 0.0 | 0% | 16.0 | 96% | 41% |
| Station Master | Weak bot | 51 | 4% | 33% | 33% | 29% | 0% | 0% | 90 s | 102 s | 9.8 | 0% | 1.0 | 4% | 0% |

## 4. Clear / hold / fail by level

### Baggage Sort

| Level | MCI | Typical |
|---|---|---|
| 1 | 79% / 15% / 7% (89, 91 s) | 93% / 7% / 0% (29, 82 s) |
| 2 | 86% / 9% / 5% (131, 105 s) | 92% / 3% / 6% (36, 99 s) |
| 3 | 83% / 10% / 6% (155, 105 s) | 96% / 4% / 0% (50, 98 s) |
| 4 | 82% / 13% / 5% (234, 105 s) | 92% / 7% / 1% (95, 98 s) |
| 5 | 41% / 12% / 46% (140, 100 s) | 73% / 7% / 20% (95, 98 s) |
| 6 | 42% / 13% / 44% (45, 88 s) | 80% / 6% / 14% (85, 84 s) |
| 7 | 53% / 0% / 47% (15, 87 s) | 85% / 4% / 11% (91, 84 s) |
| 8 | 0% / 25% / 75% (4, 71 s) | 83% / 1% / 16% (88, 84 s) |
| 9 | - | 82% / 2% / 16% (96, 99 s) |
| 10 | - | 75% / 5% / 20% (99, 99 s) |
| 11 | - | 49% / 5% / 46% (61, 98 s) |
| 12 | - | 58% / 0% / 42% (31, 98 s) |
| 13 | - | 53% / 13% / 33% (15, 99 s) |
| 14 | - | 50% / 0% / 50% (6, 73 s) |
| 15 | - | 0% / 0% / 100% (1, 69 s) |

### Free Me

| Level | MCI | Typical |
|---|---|---|
| 1 | 92% / 0% / 8% (24, 19 s) | 100% / 0% / 0% (20, 11 s) |
| 2 | 100% / 0% / 0% (26, 27 s) | 100% / 0% / 0% (20, 18 s) |
| 3 | 97% / 0% / 3% (35, 28 s) | 100% / 0% / 0% (20, 14 s) |
| 4 | 92% / 0% / 8% (38, 71 s) | 100% / 0% / 0% (20, 20 s) |
| 5 | 94% / 0% / 6% (34, 49 s) | 100% / 0% / 0% (20, 19 s) |
| 6 | 97% / 0% / 3% (39, 45 s) | 100% / 0% / 0% (20, 20 s) |
| 7 | 96% / 0% / 4% (52, 71 s) | 100% / 0% / 0% (21, 24 s) |
| 8 | 95% / 0% / 5% (79, 75 s) | 100% / 0% / 0% (22, 28 s) |
| 9 | 84% / 0% / 16% (104, 123 s) | 100% / 0% / 0% (23, 38 s) |
| 10 | 80% / 0% / 20% (92, 111 s) | 96% / 0% / 4% (24, 33 s) |
| 11 | 75% / 0% / 25% (99, 142 s) | 96% / 0% / 4% (24, 31 s) |
| 12 | 65% / 0% / 35% (75, 184 s) | 100% / 0% / 0% (24, 50 s) |
| 13 | 80% / 0% / 20% (40, 158 s) | 100% / 0% / 0% (33, 49 s) |
| 14 | 62% / 0% / 38% (26, 211 s) | 89% / 0% / 11% (38, 86 s) |
| 15 | 53% / 0% / 47% (17, 175 s) | 92% / 0% / 8% (38, 55 s) |
| 16 | 75% / 0% / 25% (8, 138 s) | 90% / 0% / 10% (31, 52 s) |
| 17 | 100% / 0% / 0% (5, 99 s) | 97% / 0% / 3% (29, 59 s) |
| 18 | 80% / 0% / 20% (5, 128 s) | 97% / 0% / 3% (32, 65 s) |
| 19 | 100% / 0% / 0% (2, 149 s) | 97% / 0% / 3% (31, 64 s) |
| 20 | 100% / 0% / 0% (1, 227 s) | 97% / 0% / 3% (33, 80 s) |
| 21 | 100% / 0% / 0% (2, 136 s) | 86% / 0% / 14% (28, 89 s) |
| 22 | 100% / 0% / 0% (3, 155 s) | 93% / 0% / 7% (28, 101 s) |
| 23 | 100% / 0% / 0% (2, 483 s) | 90% / 0% / 10% (29, 119 s) |
| 24 | 100% / 0% / 0% (1, 313 s) | 100% / 0% / 0% (34, 99 s) |
| 25 | - | 94% / 0% / 6% (35, 100 s) |
| 26 | - | 94% / 0% / 6% (31, 100 s) |
| 27 | - | 89% / 0% / 11% (36, 110 s) |
| 28 | - | 96% / 0% / 4% (68, 86 s) |
| 29 | - | 98% / 0% / 2% (62, 91 s) |
| 30 | - | 97% / 0% / 3% (240, 83 s) |

### Shopping List

| Level | MCI | Typical |
|---|---|---|
| 1 | 70% / 28% / 1% (71, 32 s) | 100% / 0% / 0% (20, 24 s) |
| 2 | 72% / 28% / 0% (215, 32 s) | 84% / 16% / 0% (32, 23 s) |
| 3 | 50% / 50% / 0% (620, 39 s) | 83% / 17% / 0% (95, 27 s) |
| 4 | 59% / 41% / 0% (1128, 37 s) | 83% / 17% / 0% (332, 26 s) |
| 5 | 9% / 70% / 21% (946, 33 s) | 32% / 64% / 5% (1362, 26 s) |
| 6 | 7% / 77% / 17% (30, 30 s) | 32% / 63% / 4% (911, 25 s) |
| 7 | - | 34% / 63% / 4% (528, 25 s) |
| 8 | - | 42% / 50% / 8% (234, 29 s) |
| 9 | - | 35% / 54% / 11% (126, 29 s) |
| 10 | - | 47% / 41% / 12% (58, 29 s) |
| 11 | - | 40% / 56% / 4% (48, 29 s) |
| 12 | - | 42% / 46% / 13% (24, 29 s) |
| 13 | - | 46% / 50% / 4% (28, 28 s) |
| 14 | - | 46% / 50% / 4% (28, 28 s) |
| 15 | - | 27% / 60% / 13% (15, 31 s) |
| 16 | - | 67% / 33% / 0% (3, 28 s) |
| 17 | - | 33% / 67% / 0% (3, 29 s) |

### Tiffin Time

| Level | MCI | Typical |
|---|---|---|
| 1 | 83% / 12% / 5% (76, 94 s) | 92% / 8% / 0% (24, 63 s) |
| 2 | 85% / 10% / 5% (117, 89 s) | 96% / 4% / 0% (27, 58 s) |
| 3 | 77% / 13% / 10% (143, 102 s) | 88% / 9% / 3% (32, 66 s) |
| 4 | 80% / 14% / 7% (181, 102 s) | 97% / 3% / 0% (32, 66 s) |
| 5 | 71% / 11% / 18% (182, 93 s) | 100% / 0% / 0% (35, 53 s) |
| 6 | 75% / 5% / 20% (140, 88 s) | 93% / 5% / 3% (40, 54 s) |
| 7 | 70% / 12% / 19% (128, 96 s) | 94% / 0% / 6% (52, 60 s) |
| 8 | 31% / 19% / 50% (78, 125 s) | 89% / 3% / 8% (71, 84 s) |
| 9 | 42% / 31% / 27% (26, 117 s) | 86% / 4% / 10% (79, 84 s) |
| 10 | 60% / 20% / 20% (10, 115 s) | 89% / 3% / 8% (75, 83 s) |
| 11 | 17% / 50% / 33% (6, 124 s) | 86% / 7% / 7% (98, 86 s) |
| 12 | 0% / 0% / 100% (1, 107 s) | 67% / 15% / 18% (99, 83 s) |
| 13 | - | 78% / 6% / 16% (67, 78 s) |
| 14 | - | 80% / 13% / 8% (104, 78 s) |
| 15 | - | 69% / 14% / 17% (99, 80 s) |
| 16 | - | 77% / 15% / 8% (87, 76 s) |
| 17 | - | 68% / 22% / 11% (74, 86 s) |
| 18 | - | 73% / 13% / 15% (40, 87 s) |
| 19 | - | 74% / 9% / 18% (34, 87 s) |
| 20 | - | 70% / 18% / 13% (40, 85 s) |
| 21 | - | 70% / 18% / 11% (44, 89 s) |
| 22 | - | 69% / 11% / 19% (36, 89 s) |
| 23 | - | 41% / 18% / 41% (17, 110 s) |
| 24 | - | 67% / 0% / 33% (6, 95 s) |
| 25 | - | 50% / 25% / 25% (4, 103 s) |
| 26 | - | 100% / 0% / 0% (2, 104 s) |
| 27 | - | 25% / 50% / 25% (4, 90 s) |
| 28 | - | 100% / 0% / 0% (1, 79 s) |
| 29 | - | 0% / 50% / 50% (2, 103 s) |

### Spot Focus

| Level | MCI | Typical |
|---|---|---|
| 1 | 95% / 5% / 0% (22, 12 s) | 100% / 0% / 0% (20, 9 s) |
| 2 | 100% / 0% / 0% (21, 16 s) | 100% / 0% / 0% (20, 10 s) |
| 3 | 100% / 0% / 0% (21, 17 s) | 100% / 0% / 0% (20, 12 s) |
| 4 | 100% / 0% / 0% (21, 21 s) | 100% / 0% / 0% (20, 14 s) |
| 5 | 96% / 4% / 0% (25, 25 s) | 100% / 0% / 0% (20, 15 s) |
| 6 | 96% / 0% / 4% (24, 24 s) | 100% / 0% / 0% (20, 15 s) |
| 7 | 100% / 0% / 0% (23, 23 s) | 100% / 0% / 0% (20, 13 s) |
| 8 | 96% / 4% / 0% (25, 28 s) | 100% / 0% / 0% (20, 15 s) |
| 9 | 100% / 0% / 0% (26, 32 s) | 100% / 0% / 0% (20, 18 s) |
| 10 | 97% / 0% / 3% (32, 37 s) | 100% / 0% / 0% (20, 20 s) |
| 11 | 89% / 9% / 3% (35, 47 s) | 100% / 0% / 0% (20, 23 s) |
| 12 | 79% / 21% / 0% (34, 51 s) | 100% / 0% / 0% (20, 26 s) |
| 13 | 97% / 3% / 0% (29, 36 s) | 100% / 0% / 0% (20, 19 s) |
| 14 | 100% / 0% / 0% (31, 40 s) | 100% / 0% / 0% (20, 23 s) |
| 15 | 93% / 7% / 0% (42, 46 s) | 100% / 0% / 0% (20, 25 s) |
| 16 | 89% / 7% / 4% (54, 60 s) | 100% / 0% / 0% (20, 30 s) |
| 17 | 72% / 24% / 3% (98, 85 s) | 100% / 0% / 0% (20, 37 s) |
| 18 | 73% / 21% / 5% (113, 90 s) | 100% / 0% / 0% (20, 43 s) |
| 19 | 59% / 30% / 11% (92, 91 s) | 100% / 0% / 0% (20, 51 s) |
| 20 | 69% / 29% / 2% (98, 95 s) | 96% / 4% / 0% (27, 54 s) |
| 21 | 71% / 24% / 4% (119, 95 s) | 100% / 0% / 0% (35, 56 s) |
| 22 | 80% / 14% / 6% (152, 98 s) | 97% / 3% / 0% (187, 58 s) |
| 23 | 74% / 18% / 8% (159, 110 s) | 96% / 3% / 0% (202, 68 s) |
| 24 | 72% / 19% / 8% (190, 115 s) | 95% / 4% / 1% (1047, 72 s) |

### Station Master

| Level | MCI | Typical |
|---|---|---|
| 1 | 56% / 32% / 11% (403, 42 s) | 88% / 12% / 0% (26, 34 s) |
| 2 | 52% / 32% / 16% (288, 43 s) | 89% / 11% / 0% (28, 32 s) |
| 3 | 58% / 33% / 10% (200, 41 s) | 80% / 20% / 0% (35, 34 s) |
| 4 | 53% / 31% / 17% (120, 42 s) | 91% / 9% / 0% (32, 33 s) |
| 5 | 76% / 13% / 11% (62, 55 s) | 97% / 3% / 0% (32, 42 s) |
| 6 | 75% / 11% / 13% (53, 61 s) | 92% / 8% / 0% (37, 41 s) |
| 7 | 71% / 25% / 4% (69, 55 s) | 100% / 0% / 0% (30, 40 s) |
| 8 | 79% / 18% / 4% (85, 55 s) | 94% / 6% / 0% (36, 41 s) |
| 9 | 73% / 17% / 10% (90, 55 s) | 94% / 3% / 3% (31, 40 s) |
| 10 | 45% / 29% / 26% (73, 75 s) | 77% / 21% / 2% (52, 55 s) |
| 11 | 50% / 22% / 28% (32, 77 s) | 85% / 9% / 6% (54, 51 s) |
| 12 | 50% / 20% / 30% (20, 73 s) | 85% / 13% / 2% (86, 52 s) |
| 13 | 55% / 27% / 18% (11, 72 s) | 82% / 8% / 10% (112, 52 s) |
| 14 | 20% / 40% / 40% (5, 110 s) | 52% / 39% / 9% (159, 74 s) |
| 15 | - | 55% / 39% / 6% (141, 72 s) |
| 16 | - | 59% / 31% / 11% (95, 70 s) |
| 17 | - | 61% / 36% / 3% (101, 66 s) |
| 18 | - | 62% / 30% / 8% (101, 64 s) |
| 19 | - | 39% / 48% / 13% (87, 82 s) |
| 20 | - | 53% / 42% / 6% (36, 75 s) |
| 21 | - | 38% / 54% / 8% (26, 80 s) |
| 22 | - | 25% / 38% / 38% (8, 91 s) |
| 23 | - | 0% / 0% / 100% (1, 205 s) |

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
