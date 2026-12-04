# Resident simulator report: baseline

**Date**: 2026-12-04
**Content Type**: Simulation report

- Variant: `baseline`: Today: up 1 per clear, down after 2 fails; start at level 1 each day; idle pause 30 s; session 10 min; stays in the chosen game.
- Run: seed 1, 5 days, 30 residents per profile, tiredness on. App 1.49.1, ladder 0.5.

> **These numbers are uncalibrated.** The residents are invented (spec section 6): every number that depends on them is a hypothesis for the pilot to test, not a balance decision. A flag marked **structural** comes from the rules and fixed timings: the perfect bot breaks it too.

## 1. Flags

| What | Where | Who | Value | Target | Kind |
|---|---|---|---|---|---|
| Clears or holds outside the target range | Shopping List | Typical | 94% | 0.7-0.85 | assumption |
| Rounds too short or too long | Shopping List | Typical | 27 s | 60-180 s | assumption |
| Clears or holds outside the target range | Spot Focus | Typical | 100% | 0.7-0.85 | assumption |
| Rounds too short or too long | Spot Focus | Typical | 21 s | 60-180 s | assumption |
| Rounds too short or too long | Free Me | Typical | 28 s | 60-180 s | assumption |
| Clears or holds outside the target range | Station Master | Typical | 98% | 0.7-0.85 | assumption |
| Rounds too short or too long | Station Master | Typical | 41 s | 60-180 s | assumption |
| Clears or holds outside the target range | Baggage Sort | Typical | 94% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Tiffin Time | Typical | 96% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Shopping List | MCI | 86% | 0.7-0.85 | assumption |
| Rounds too short or too long | Shopping List | MCI | 35 s | 60-180 s | assumption |
| Clears or holds outside the target range | Spot Focus | MCI | 99% | 0.7-0.85 | assumption |
| Rounds too short or too long | Spot Focus | MCI | 30 s | 60-180 s | assumption |
| Rounds too short or too long | Free Me | MCI | 48 s | 60-180 s | assumption |
| Clears or holds outside the target range | Station Master | MCI | 87% | 0.7-0.85 | assumption |
| Rounds too short or too long | Station Master | MCI | 50 s | 60-180 s | assumption |
| Clears or holds outside the target range | Tiffin Time | MCI | 90% | 0.7-0.85 | assumption |
| Most of the ladder is out of reach in a day | Station Master | Perfect bot | 88% | >= 0.9 | structural |
| Most of the ladder is out of reach in a day | Baggage Sort | Perfect bot | 29% | >= 0.9 | structural |
| Most of the ladder is out of reach in a day | Tiffin Time | Perfect bot | 67% | >= 0.9 | structural |

## 2. How a session feels

Per 10-minute category session. Ends on a clear: the last round before the score card. Drops: visible level drops.

| Category | Who | Sessions | Rounds | Overrun | First round clear | First clear at | Ends on a clear | Longest fail run | Drops | With a clear | Left a game | Stopped |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Attention | MCI | 148 | 17.0 | 36 s | 91% | 13 s | 68% | 0.0 | 0.1 | 100% | 0.01 | 0% |
| Attention | Perfect bot | 5 | 188.0 | 2 s | 100% | 3 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Attention | Typical | 150 | 22.0 | 39 s | 97% | 9 s | 93% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Attention | Weak bot | 5 | 5.0 | 28 s | 0% | 43 s | 0% | 0.0 | 0.6 | 20% | 0.00 | 0% |
| Planning | MCI | 148 | 8.0 | 71 s | 85% | 71 s | 57% | 1.0 | 0.0 | 100% | 0.00 | 0% |
| Planning | Perfect bot | 5 | 162.0 | 2 s | 100% | 4 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Planning | Typical | 150 | 10.0 | 40 s | 96% | 50 s | 91% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Planning | Weak bot | 5 | 7.0 | 124 s | 100% | 39 s | 20% | 1.0 | 0.0 | 100% | 0.00 | 0% |
| Memory | MCI | 150 | 15.0 | 31 s | 59% | 40 s | 27% | 1.0 | 0.2 | 100% | 0.04 | 1% |
| Memory | Perfect bot | 5 | 73.0 | 3 s | 100% | 4 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Memory | Typical | 150 | 21.0 | 30 s | 93% | 29 s | 40% | 1.0 | 0.1 | 100% | 0.00 | 0% |
| Memory | Weak bot | 5 | 9.0 | 96 s | 20% | 376 s | 20% | 1.0 | 0.0 | 40% | 0.00 | 0% |

Clear share by round position (1, 2, 3, 4, 5+):

| Category | Who | 1 | 2 | 3 | 4 | 5+ |
|---|---|---|---|---|---|---|
| Attention | MCI | 91% | 95% | 87% | 89% | 89% |
| Attention | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Attention | Typical | 97% | 97% | 99% | 97% | 98% |
| Attention | Weak bot | 0% | 20% | 0% | 20% | 22% |
| Planning | MCI | 85% | 93% | 87% | 86% | 81% |
| Planning | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Planning | Typical | 96% | 98% | 95% | 99% | 96% |
| Planning | Weak bot | 100% | 60% | 40% | 100% | 54% |
| Memory | MCI | 59% | 68% | 56% | 64% | 30% |
| Memory | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Memory | Typical | 93% | 85% | 86% | 87% | 50% |
| Memory | Weak bot | 20% | 0% | 0% | 0% | 5% |

## 3. Games

Felt success: Free Me counts a puzzle solved with a hint or restart; other games count clears and holds. Peak: median of each day's highest level.

| Game | Who | Rounds | Clear | Clear or hold | Felt success | Near miss | Gave up | Stopped at cap | Median round | p90 round | 3-fail runs /100 | Idle | Peak level | Ladder reached | New best days |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Baggage Sort | MCI | 415 | 68% | 79% | 79% | 8% | 0% | 0% | 103 s | 123 s | 0.5 | 2% | 5.0 | 29% | 40% |
| Baggage Sort | Perfect bot | 14 | 100% | 100% | 100% | 0% | 0% | 0% | 92 s | 93 s | 0.0 | 0% | 8.0 | 29% | 0% |
| Baggage Sort | Typical | 431 | 89% | 94% | 94% | 3% | 0% | 0% | 97 s | 101 s | 0.0 | 2% | 7.0 | 29% | 15% |
| Baggage Sort | Weak bot | 20 | 0% | 100% | 100% | 0% | 0% | 0% | 126 s | 132 s | 0.0 | 0% | 1.0 | 4% | 0% |
| Free Me | MCI | 613 | 92% | 92% | 99% | 6% | 1% | 0% | 48 s | 173 s | 0.0 | 7% | 10.0 | 53% | 34% |
| Free Me | Perfect bot | 648 | 100% | 100% | 100% | 0% | 0% | 0% | 4 s | 4 s | 0.0 | 0% | 30.0 | 100% | 0% |
| Free Me | Typical | 1089 | 99% | 99% | 100% | 1% | 0% | 0% | 28 s | 68 s | 0.0 | 3% | 20.0 | 90% | 40% |
| Free Me | Weak bot | 23 | 74% | 74% | 87% | 9% | 13% | 0% | 48 s | 210 s | 0.0 | 0% | 7.0 | 23% | 50% |
| Shopping List | MCI | 1459 | 30% | 86% | 86% | 27% | 0% | 0% | 35 s | 45 s | 0.1 | 1% | 5.0 | 55% | 23% |
| Shopping List | Perfect bot | 216 | 100% | 100% | 100% | 0% | 0% | 0% | 9 s | 9 s | 0.0 | 0% | 20.0 | 100% | 0% |
| Shopping List | Typical | 1873 | 42% | 94% | 94% | 38% | 0% | 0% | 27 s | 32 s | 0.1 | 0% | 10.0 | 85% | 44% |
| Shopping List | Weak bot | 24 | 8% | 92% | 92% | 83% | 0% | 0% | 87 s | 91 s | 0.0 | 0% | 2.0 | 10% | 0% |
| Tiffin Time | MCI | 602 | 76% | 90% | 90% | 14% | 0% | 0% | 95 s | 131 s | 0.0 | 4% | 6.0 | 30% | 36% |
| Tiffin Time | Perfect bot | 19 | 100% | 100% | 100% | 0% | 0% | 0% | 32 s | 38 s | 0.0 | 0% | 20.0 | 67% | - |
| Tiffin Time | Typical | 877 | 93% | 96% | 96% | 3% | 0% | 0% | 63 s | 93 s | 0.0 | 3% | 10.0 | 40% | 28% |
| Tiffin Time | Weak bot | 10 | 50% | 90% | 90% | 40% | 0% | 0% | 150 s | 169 s | 0.0 | 0% | 3.5 | 13% | 0% |
| Spot Focus | MCI | 1574 | 95% | 99% | 99% | 2% | 3% | 0% | 30 s | 69 s | 0.0 | 5% | 19.0 | 96% | 34% |
| Spot Focus | Perfect bot | 564 | 100% | 100% | 100% | 0% | 0% | 0% | 3 s | 3 s | 0.0 | 0% | 24.0 | 100% | 0% |
| Spot Focus | Typical | 2022 | 99% | 100% | 100% | 0% | 1% | 0% | 21 s | 58 s | 0.0 | 3% | 23.0 | 100% | 24% |
| Spot Focus | Weak bot | 18 | 33% | 56% | 56% | 6% | 0% | 0% | 33 s | 45 s | 5.6 | 0% | 4.0 | 17% | - |
| Station Master | MCI | 761 | 56% | 87% | 87% | 31% | 0% | 0% | 50 s | 79 s | 0.1 | 1% | 7.0 | 50% | 29% |
| Station Master | Perfect bot | 40 | 100% | 100% | 100% | 0% | 0% | 0% | 32 s | 40 s | 0.0 | 0% | 21.0 | 88% | 0% |
| Station Master | Typical | 973 | 88% | 98% | 98% | 9% | 0% | 0% | 41 s | 62 s | 0.0 | 0% | 14.0 | 71% | 38% |
| Station Master | Weak bot | 15 | 0% | 33% | 33% | 33% | 0% | 0% | 90 s | 102 s | 6.7 | 0% | 1.0 | 4% | 0% |

## 4. Clear / hold / fail by level

### Baggage Sort

| Level | MCI | Typical |
|---|---|---|
| 1 | 80% / 13% / 8% (79, 89 s) | 94% / 5% / 2% (65, 81 s) |
| 2 | 78% / 13% / 9% (79, 106 s) | 94% / 5% / 2% (65, 99 s) |
| 3 | 77% / 14% / 9% (78, 105 s) | 97% / 3% / 0% (63, 99 s) |
| 4 | 81% / 8% / 11% (74, 105 s) | 93% / 4% / 3% (67, 98 s) |
| 5 | 34% / 7% / 59% (83, 91 s) | 81% / 4% / 15% (74, 98 s) |
| 6 | 35% / 20% / 45% (20, 93 s) | 74% / 12% / 14% (69, 84 s) |
| 7 | 50% / 0% / 50% (2, 80 s) | 100% / 0% / 0% (28, 85 s) |

### Free Me

| Level | MCI | Typical |
|---|---|---|
| 1 | 95% / 0% / 5% (65, 17 s) | 100% / 0% / 0% (60, 10 s) |
| 2 | 100% / 0% / 0% (62, 33 s) | 100% / 0% / 0% (60, 14 s) |
| 3 | 98% / 0% / 2% (63, 25 s) | 100% / 0% / 0% (60, 13 s) |
| 4 | 95% / 0% / 5% (65, 50 s) | 100% / 0% / 0% (60, 19 s) |
| 5 | 97% / 0% / 3% (65, 42 s) | 100% / 0% / 0% (60, 18 s) |
| 6 | 90% / 0% / 10% (68, 69 s) | 100% / 0% / 0% (60, 19 s) |
| 7 | 90% / 0% / 10% (61, 63 s) | 100% / 0% / 0% (60, 22 s) |
| 8 | 91% / 0% / 9% (54, 85 s) | 100% / 0% / 0% (60, 23 s) |
| 9 | 81% / 0% / 19% (48, 99 s) | 100% / 0% / 0% (60, 32 s) |
| 10 | 82% / 0% / 18% (28, 116 s) | 98% / 0% / 2% (61, 30 s) |
| 11 | 72% / 0% / 28% (18, 85 s) | 98% / 0% / 2% (60, 28 s) |
| 12 | 78% / 0% / 22% (9, 143 s) | 98% / 0% / 2% (57, 34 s) |
| 13 | 75% / 0% / 25% (4, 121 s) | 96% / 0% / 4% (57, 34 s) |
| 14 | 100% / 0% / 0% (2, 52 s) | 96% / 0% / 4% (53, 43 s) |
| 15 | 100% / 0% / 0% (1, 98 s) | 100% / 0% / 0% (47, 41 s) |
| 16 | - | 100% / 0% / 0% (41, 43 s) |
| 17 | - | 98% / 0% / 3% (40, 45 s) |
| 18 | - | 100% / 0% / 0% (35, 41 s) |
| 19 | - | 100% / 0% / 0% (31, 47 s) |
| 20 | - | 100% / 0% / 0% (25, 47 s) |
| 21 | - | 100% / 0% / 0% (17, 44 s) |
| 22 | - | 100% / 0% / 0% (10, 44 s) |
| 23 | - | 100% / 0% / 0% (6, 37 s) |
| 24 | - | 100% / 0% / 0% (4, 52 s) |
| 25 | - | 100% / 0% / 0% (4, 41 s) |
| 26 | - | 100% / 0% / 0% (1, 38 s) |

### Shopping List

| Level | MCI | Typical |
|---|---|---|
| 1 | 68% / 31% / 1% (128, 31 s) | 92% / 8% / 0% (89, 22 s) |
| 2 | 76% / 24% / 0% (114, 32 s) | 85% / 15% / 0% (97, 22 s) |
| 3 | 64% / 36% / 0% (137, 38 s) | 83% / 17% / 0% (99, 26 s) |
| 4 | 55% / 45% / 0% (187, 38 s) | 80% / 20% / 0% (102, 27 s) |
| 5 | 7% / 69% / 24% (614, 36 s) | 34% / 62% / 3% (242, 26 s) |
| 6 | 9% / 69% / 21% (196, 35 s) | 26% / 68% / 6% (317, 25 s) |
| 7 | 14% / 69% / 17% (58, 32 s) | 26% / 68% / 6% (309, 26 s) |
| 8 | 5% / 68% / 26% (19, 35 s) | 29% / 59% / 12% (215, 30 s) |
| 9 | 50% / 50% / 0% (2, 28 s) | 37% / 50% / 13% (151, 30 s) |
| 10 | 25% / 50% / 25% (4, 29 s) | 37% / 53% / 10% (103, 29 s) |
| 11 | - | 39% / 51% / 10% (69, 30 s) |
| 12 | - | 28% / 56% / 16% (50, 31 s) |
| 13 | - | 35% / 55% / 10% (20, 30 s) |
| 14 | - | 43% / 57% / 0% (7, 29 s) |
| 15 | - | 50% / 50% / 0% (2, 26 s) |
| 16 | - | 100% / 0% / 0% (1, 28 s) |

### Tiffin Time

| Level | MCI | Typical |
|---|---|---|
| 1 | 78% / 15% / 7% (110, 92 s) | 94% / 6% / 0% (96, 58 s) |
| 2 | 91% / 7% / 2% (95, 86 s) | 97% / 2% / 1% (93, 57 s) |
| 3 | 72% / 19% / 10% (113, 103 s) | 92% / 6% / 2% (98, 64 s) |
| 4 | 80% / 13% / 7% (95, 103 s) | 97% / 2% / 1% (93, 65 s) |
| 5 | 73% / 13% / 14% (85, 92 s) | 96% / 0% / 4% (94, 52 s) |
| 6 | 70% / 12% / 18% (60, 89 s) | 92% / 3% / 5% (98, 55 s) |
| 7 | 71% / 14% / 14% (35, 100 s) | 89% / 1% / 10% (100, 60 s) |
| 8 | 25% / 38% / 38% (8, 124 s) | 91% / 3% / 5% (94, 85 s) |
| 9 | 0% / 0% / 100% (1, 113 s) | 93% / 1% / 6% (72, 80 s) |
| 10 | - | 77% / 6% / 17% (35, 79 s) |
| 11 | - | 100% / 0% / 0% (4, 81 s) |

### Spot Focus

| Level | MCI | Typical |
|---|---|---|
| 1 | 99% / 1% / 0% (87, 11 s) | 100% / 0% / 0% (89, 7 s) |
| 2 | 99% / 0% / 1% (87, 14 s) | 100% / 0% / 0% (89, 10 s) |
| 3 | 100% / 0% / 0% (86, 16 s) | 100% / 0% / 0% (89, 11 s) |
| 4 | 99% / 1% / 0% (87, 19 s) | 100% / 0% / 0% (89, 13 s) |
| 5 | 97% / 2% / 1% (89, 22 s) | 100% / 0% / 0% (89, 14 s) |
| 6 | 99% / 1% / 0% (87, 22 s) | 100% / 0% / 0% (89, 14 s) |
| 7 | 99% / 1% / 0% (87, 21 s) | 100% / 0% / 0% (89, 13 s) |
| 8 | 100% / 0% / 0% (85, 25 s) | 100% / 0% / 0% (89, 15 s) |
| 9 | 93% / 4% / 2% (91, 30 s) | 100% / 0% / 0% (89, 18 s) |
| 10 | 98% / 2% / 0% (87, 32 s) | 100% / 0% / 0% (89, 19 s) |
| 11 | 97% / 2% / 1% (88, 38 s) | 100% / 0% / 0% (89, 22 s) |
| 12 | 92% / 8% / 0% (91, 42 s) | 100% / 0% / 0% (89, 25 s) |
| 13 | 97% / 3% / 0% (87, 32 s) | 100% / 0% / 0% (89, 19 s) |
| 14 | 97% / 3% / 0% (87, 38 s) | 100% / 0% / 0% (89, 23 s) |
| 15 | 93% / 6% / 1% (87, 43 s) | 100% / 0% / 0% (89, 25 s) |
| 16 | 94% / 6% / 0% (82, 49 s) | 99% / 1% / 0% (90, 29 s) |
| 17 | 84% / 10% / 6% (81, 66 s) | 99% / 1% / 0% (90, 38 s) |
| 18 | 82% / 15% / 3% (60, 70 s) | 99% / 1% / 0% (90, 42 s) |
| 19 | 87% / 9% / 4% (23, 74 s) | 97% / 3% / 0% (92, 49 s) |
| 20 | 85% / 8% / 8% (13, 76 s) | 100% / 0% / 0% (88, 53 s) |
| 21 | 100% / 0% / 0% (1, 57 s) | 97% / 2% / 1% (90, 57 s) |
| 22 | 100% / 0% / 0% (1, 62 s) | 100% / 0% / 0% (76, 60 s) |
| 23 | - | 95% / 2% / 2% (42, 65 s) |
| 24 | - | 93% / 7% / 0% (29, 62 s) |

### Station Master

| Level | MCI | Typical |
|---|---|---|
| 1 | 50% / 35% / 14% (133, 44 s) | 93% / 7% / 0% (73, 32 s) |
| 2 | 47% / 35% / 18% (136, 45 s) | 89% / 9% / 1% (76, 32 s) |
| 3 | 54% / 34% / 12% (112, 43 s) | 88% / 12% / 0% (77, 32 s) |
| 4 | 58% / 33% / 9% (102, 41 s) | 84% / 15% / 1% (81, 32 s) |
| 5 | 68% / 17% / 14% (76, 63 s) | 97% / 3% / 0% (70, 40 s) |
| 6 | 60% / 32% / 8% (75, 63 s) | 94% / 6% / 0% (72, 40 s) |
| 7 | 57% / 29% / 14% (58, 62 s) | 100% / 0% / 0% (68, 40 s) |
| 8 | 75% / 19% / 6% (32, 57 s) | 96% / 4% / 0% (71, 40 s) |
| 9 | 85% / 5% / 10% (20, 54 s) | 92% / 5% / 3% (74, 40 s) |
| 10 | 14% / 50% / 36% (14, 102 s) | 77% / 20% / 3% (86, 50 s) |
| 11 | 100% / 0% / 0% (2, 69 s) | 88% / 7% / 4% (69, 51 s) |
| 12 | 0% / 0% / 100% (1, 101 s) | 84% / 11% / 5% (63, 51 s) |
| 13 | - | 79% / 13% / 8% (52, 49 s) |
| 14 | - | 56% / 31% / 13% (32, 71 s) |
| 15 | - | 71% / 29% / 0% (7, 57 s) |
| 16 | - | 100% / 0% / 0% (2, 50 s) |

## 5. Sample sessions

One resident per profile, each category session in order: C clear, H hold, F fail, T second trip, X stopped at the cap.

- **Typical** (typical-0):
  - day 1, session 1: `C C H C C H H H C F H H H C H H C C C H C C H T`
  - day 1, session 2: `C C C C C C C C C C C C C C C C C C C C C C C`
  - day 1, session 3: `C C C C C C C C C C C C C C C`
  - day 2, session 1: `C C C C C C C H C C C C H`
  - day 2, session 2: `C C C C C C C`
  - day 2, session 3: `C C C C C C C C C C C F C`
- **MCI** (mci-0):
  - day 1, session 1: `C H C C H H C F H H H H H F T`
  - day 1, session 2: `C C C C C C C C C C C C C C C H C`
  - day 1, session 3: `C C C C C C C C F`
  - day 2, session 1: `H F C C H C F C F C C`
  - day 2, session 2: `H C H C C C`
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
  - day 1, session 3: `C F C C F C C`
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

## Planning with and without tiredness

Planning (Tiffin Time, Free Me) comes last in the day. Same run with tiredness off: how much of its difficulty is the hour, not the game.

| Game | Who | Clear (tired) | Clear (rested) | Median round (tired) | Median round (rested) |
|---|---|---|---|---|---|
| clear-the-way | typical | 99% | 100% | 28 s | 25 s |
| serve-guests | typical | 93% | 93% | 63 s | 59 s |
| clear-the-way | mci | 92% | 95% | 48 s | 40 s |
| serve-guests | mci | 76% | 83% | 95 s | 81 s |

## Sensitivity

Each trait scaled by 0.7 and 1.3 (10 residents per profile). Flags that appear or clear rest on that assumption.

| Trait | Factor | Appears | Clears |
|---|---|---|---|
| motorMs | 0.7 | medianRoundS (serve-guests, typical) | - |
| motorMs | 1.3 | - | - |
| reactMs | 0.7 | medianRoundS (serve-guests, typical) | - |
| reactMs | 1.3 | - | clearOrHold (serve-guests, mci) |
| searchMs | 0.7 | - | - |
| searchMs | 1.3 | - | - |
| memorySpan | 0.7 | - | - |
| memorySpan | 1.3 | overrunMedian (executive, mci) | - |
| decayPerSecond | 0.7 | - | - |
| decayPerSecond | 1.3 | - | clearOrHold (train-yard, mci) |
| similarityConfusion | 0.7 | clearOrHold (baggage-sort, mci) | clearOrHold (train-yard, mci) |
| similarityConfusion | 1.3 | - | clearOrHold (market-memory, mci) |
| planningSkill | 0.7 | - | medianRoundS (clear-the-way, mci); clearOrHold (train-yard, mci) |
| planningSkill | 1.3 | - | - |
| persistenceS | 0.7 | - | - |
| persistenceS | 1.3 | - | - |
| studyMsPerItem | 0.7 | - | - |
| studyMsPerItem | 1.3 | - | - |
| idleChancePerMin | 0.7 | - | - |
| idleChancePerMin | 1.3 | - | - |
