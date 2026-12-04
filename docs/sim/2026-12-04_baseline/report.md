# Resident simulator report: baseline

**Date**: 2026-12-04
**Content Type**: Simulation report

- Variant: `baseline`: Today: up 1 per clear, down after 2 fails; start at level 1 each day; idle pause 30 s; session 10 min; stays in the chosen game.
- Run: seed 1, 5 days, 30 residents per profile, tiredness on. App 1.48.0, ladder 0.5.

> **These numbers are uncalibrated.** The residents are invented (spec section 6): every number that depends on them is a hypothesis for the pilot to test, not a balance decision. A flag marked **structural** comes from the rules and fixed timings: the perfect bot breaks it too.

## 1. Flags

| What | Where | Who | Value | Target | Kind |
|---|---|---|---|---|---|
| Clears or holds outside the target range | Shopping List | Typical | 95% | 0.7-0.85 | assumption |
| Rounds too short or too long | Shopping List | Typical | 27 s | 60-180 s | assumption |
| Clears or holds outside the target range | Spot Focus | Typical | 100% | 0.7-0.85 | assumption |
| Rounds too short or too long | Spot Focus | Typical | 21 s | 60-180 s | assumption |
| Clears or holds outside the target range | Tiffin Time | Typical | 97% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Station Master | Typical | 99% | 0.7-0.85 | assumption |
| Rounds too short or too long | Station Master | Typical | 41 s | 60-180 s | assumption |
| Rounds too short or too long | Free Me | Typical | 29 s | 60-180 s | assumption |
| Clears or holds outside the target range | Baggage Sort | Typical | 91% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Shopping List | MCI | 87% | 0.7-0.85 | assumption |
| Rounds too short or too long | Shopping List | MCI | 36 s | 60-180 s | assumption |
| Clears or holds outside the target range | Spot Focus | MCI | 99% | 0.7-0.85 | assumption |
| Rounds too short or too long | Spot Focus | MCI | 30 s | 60-180 s | assumption |
| Clears or holds outside the target range | Tiffin Time | MCI | 91% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Station Master | MCI | 88% | 0.7-0.85 | assumption |
| Rounds too short or too long | Station Master | MCI | 48 s | 60-180 s | assumption |
| Rounds too short or too long | Free Me | MCI | 50 s | 60-180 s | assumption |
| Most of the ladder is out of reach in a day | Tiffin Time | Perfect bot | 70% | >= 0.9 | structural |
| Most of the ladder is out of reach in a day | Station Master | Perfect bot | 88% | >= 0.9 | structural |
| Most of the ladder is out of reach in a day | Baggage Sort | Perfect bot | 32% | >= 0.9 | structural |

## 2. How a session feels

Per 10-minute category session. Ends on a clear: the last round before the score card. Drops: visible level drops.

| Category | Who | Sessions | Rounds | Overrun | First round clear | First clear at | Ends on a clear | Longest fail run | Drops | With a clear | Left a game | Stopped |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Attention | MCI | 149 | 17.0 | 43 s | 94% | 13 s | 73% | 0.0 | 0.1 | 100% | 0.01 | 0% |
| Attention | Perfect bot | 5 | 188.0 | 2 s | 100% | 3 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Attention | Typical | 150 | 22.0 | 40 s | 99% | 9 s | 89% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Attention | Weak bot | 5 | 5.0 | 33 s | 40% | 22 s | 0% | 0.0 | 1.2 | 40% | 0.00 | 0% |
| Planning | MCI | 149 | 8.0 | 59 s | 88% | 68 s | 56% | 1.0 | 0.0 | 100% | 0.00 | 0% |
| Planning | Perfect bot | 5 | 20.0 | 6 s | 100% | 26 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Planning | Typical | 150 | 11.0 | 38 s | 97% | 52 s | 90% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Planning | Weak bot | 5 | 6.0 | 62 s | 60% | 30 s | 60% | 1.0 | 0.2 | 100% | 0.00 | 0% |
| Memory | MCI | 150 | 14.0 | 31 s | 68% | 37 s | 33% | 1.0 | 0.3 | 100% | 0.03 | 1% |
| Memory | Perfect bot | 5 | 73.0 | 3 s | 100% | 4 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Memory | Typical | 150 | 18.0 | 28 s | 88% | 30 s | 51% | 0.0 | 0.1 | 100% | 0.00 | 0% |
| Memory | Weak bot | 5 | 8.0 | 30 s | 0% | 457 s | 20% | 3.0 | 0.0 | 40% | 0.00 | 0% |

Clear share by round position (1, 2, 3, 4, 5+):

| Category | Who | 1 | 2 | 3 | 4 | 5+ |
|---|---|---|---|---|---|---|
| Attention | MCI | 94% | 93% | 94% | 93% | 90% |
| Attention | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Attention | Typical | 99% | 98% | 97% | 99% | 97% |
| Attention | Weak bot | 40% | 40% | 0% | 0% | 15% |
| Planning | MCI | 88% | 87% | 88% | 93% | 81% |
| Planning | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Planning | Typical | 97% | 97% | 97% | 94% | 97% |
| Planning | Weak bot | 60% | 60% | 80% | 60% | 58% |
| Memory | MCI | 68% | 63% | 61% | 60% | 34% |
| Memory | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Memory | Typical | 88% | 92% | 87% | 81% | 55% |
| Memory | Weak bot | 0% | 0% | 0% | 20% | 6% |

## 3. Games

Felt success: Free Me counts a puzzle solved with a hint or restart; other games count clears and holds. Peak: median of each day's highest level.

| Game | Who | Rounds | Clear | Clear or hold | Felt success | Near miss | Gave up | Stopped at cap | Median round | p90 round | 3-fail runs /100 | Idle | Peak level | Ladder reached | New best days |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Baggage Sort | MCI | 378 | 72% | 82% | 82% | 5% | 0% | 0% | 103 s | 120 s | 0.5 | 2% | 6.0 | 29% | 33% |
| Baggage Sort | Perfect bot | 15 | 100% | 100% | 100% | 0% | 0% | 0% | 92 s | 93 s | 0.0 | 0% | 8.5 | 32% | 0% |
| Baggage Sort | Typical | 451 | 87% | 91% | 91% | 4% | 0% | 0% | 98 s | 101 s | 0.2 | 1% | 7.0 | 29% | 34% |
| Baggage Sort | Weak bot | 15 | 0% | 100% | 100% | 0% | 0% | 0% | 125 s | 131 s | 0.0 | 0% | 1.0 | 4% | 0% |
| Free Me | MCI | 694 | 92% | 92% | 98% | 6% | 2% | 0% | 50 s | 163 s | 0.0 | 7% | 10.0 | 47% | 24% |
| Free Me | Perfect bot | 324 | 100% | 100% | 100% | 0% | 0% | 0% | 4 s | 4 s | 0.0 | 0% | 30.0 | 100% | 0% |
| Free Me | Typical | 1160 | 100% | 100% | 100% | 0% | 0% | 0% | 29 s | 71 s | 0.0 | 2% | 19.0 | 80% | 43% |
| Free Me | Weak bot | 22 | 73% | 73% | 77% | 5% | 23% | 0% | 57 s | 226 s | 0.0 | 0% | 7.0 | 23% | 0% |
| Shopping List | MCI | 1279 | 29% | 87% | 87% | 29% | 0% | 0% | 36 s | 46 s | 0.1 | 0% | 5.0 | 45% | 26% |
| Shopping List | Perfect bot | 216 | 100% | 100% | 100% | 0% | 0% | 0% | 9 s | 9 s | 0.0 | 0% | 20.0 | 100% | 0% |
| Shopping List | Typical | 1705 | 44% | 95% | 95% | 38% | 0% | 0% | 27 s | 32 s | 0.1 | 0% | 11.0 | 90% | 38% |
| Shopping List | Weak bot | 15 | 13% | 53% | 53% | 40% | 0% | 0% | 71 s | 110 s | 6.7 | 0% | 2.0 | 10% | 0% |
| Tiffin Time | MCI | 537 | 77% | 91% | 91% | 14% | 0% | 0% | 96 s | 129 s | 0.0 | 5% | 6.0 | 30% | 38% |
| Tiffin Time | Perfect bot | 59 | 100% | 100% | 100% | 0% | 0% | 0% | 31 s | 38 s | 0.0 | 0% | 21.0 | 70% | 0% |
| Tiffin Time | Typical | 829 | 93% | 97% | 97% | 3% | 0% | 0% | 63 s | 94 s | 0.0 | 3% | 10.0 | 40% | 40% |
| Tiffin Time | Weak bot | 10 | 40% | 80% | 80% | 40% | 0% | 0% | 141 s | 171 s | 0.0 | 0% | 3.0 | 10% | 0% |
| Spot Focus | MCI | 1679 | 95% | 99% | 99% | 3% | 4% | 0% | 30 s | 69 s | 0.0 | 6% | 19.0 | 92% | 21% |
| Spot Focus | Perfect bot | 564 | 100% | 100% | 100% | 0% | 0% | 0% | 3 s | 3 s | 0.0 | 0% | 24.0 | 100% | 0% |
| Spot Focus | Typical | 1974 | 100% | 100% | 100% | 0% | 0% | 0% | 21 s | 57 s | 0.0 | 2% | 24.0 | 100% | 20% |
| Spot Focus | Weak bot | 32 | 25% | 53% | 53% | 16% | 0% | 0% | 45 s | 45 s | 3.1 | 0% | 3.0 | 13% | 0% |
| Station Master | MCI | 901 | 59% | 88% | 88% | 29% | 0% | 0% | 48 s | 77 s | 0.0 | 1% | 8.0 | 50% | 26% |
| Station Master | Perfect bot | 40 | 100% | 100% | 100% | 0% | 0% | 0% | 32 s | 40 s | 0.0 | 0% | 21.0 | 88% | 0% |
| Station Master | Typical | 1075 | 90% | 99% | 99% | 8% | 0% | 0% | 41 s | 60 s | 0.0 | 0% | 14.0 | 71% | 44% |
| Station Master | Weak bot | 22 | 0% | 32% | 32% | 32% | 0% | 0% | 84 s | 102 s | 13.6 | 0% | 1.0 | 4% | 0% |

## 4. Clear / hold / fail by level

### Baggage Sort

| Level | MCI | Typical |
|---|---|---|
| 1 | 85% / 10% / 4% (67, 87 s) | 97% / 2% / 2% (66, 81 s) |
| 2 | 86% / 12% / 2% (66, 105 s) | 96% / 1% / 3% (67, 99 s) |
| 3 | 84% / 12% / 4% (68, 107 s) | 93% / 4% / 3% (69, 99 s) |
| 4 | 82% / 9% / 9% (76, 106 s) | 94% / 4% / 1% (68, 99 s) |
| 5 | 39% / 8% / 53% (77, 101 s) | 74% / 4% / 22% (81, 98 s) |
| 6 | 53% / 5% / 42% (19, 89 s) | 69% / 10% / 21% (71, 85 s) |
| 7 | 20% / 0% / 80% (5, 64 s) | 90% / 3% / 7% (29, 85 s) |

### Free Me

| Level | MCI | Typical |
|---|---|---|
| 1 | 99% / 0% / 1% (72, 16 s) | 100% / 0% / 0% (65, 10 s) |
| 2 | 93% / 0% / 7% (76, 29 s) | 100% / 0% / 0% (65, 15 s) |
| 3 | 99% / 0% / 1% (72, 24 s) | 100% / 0% / 0% (65, 14 s) |
| 4 | 100% / 0% / 0% (71, 45 s) | 100% / 0% / 0% (65, 20 s) |
| 5 | 97% / 0% / 3% (73, 44 s) | 100% / 0% / 0% (65, 18 s) |
| 6 | 95% / 0% / 5% (75, 49 s) | 100% / 0% / 0% (65, 18 s) |
| 7 | 83% / 0% / 18% (80, 107 s) | 100% / 0% / 0% (65, 23 s) |
| 8 | 85% / 0% / 15% (62, 87 s) | 100% / 0% / 0% (65, 26 s) |
| 9 | 82% / 0% / 18% (51, 110 s) | 98% / 0% / 2% (66, 31 s) |
| 10 | 84% / 0% / 16% (32, 97 s) | 100% / 0% / 0% (65, 29 s) |
| 11 | 58% / 0% / 42% (19, 133 s) | 100% / 0% / 0% (64, 31 s) |
| 12 | 100% / 0% / 0% (7, 106 s) | 98% / 0% / 2% (64, 37 s) |
| 13 | 100% / 0% / 0% (4, 116 s) | 100% / 0% / 0% (62, 40 s) |
| 14 | - | 98% / 0% / 2% (59, 46 s) |
| 15 | - | 100% / 0% / 0% (53, 43 s) |
| 16 | - | 100% / 0% / 0% (51, 44 s) |
| 17 | - | 100% / 0% / 0% (46, 45 s) |
| 18 | - | 97% / 0% / 3% (38, 50 s) |
| 19 | - | 97% / 0% / 3% (32, 57 s) |
| 20 | - | 100% / 0% / 0% (18, 47 s) |
| 21 | - | 100% / 0% / 0% (13, 44 s) |
| 22 | - | 100% / 0% / 0% (6, 44 s) |
| 23 | - | 100% / 0% / 0% (3, 51 s) |

### Shopping List

| Level | MCI | Typical |
|---|---|---|
| 1 | 81% / 19% / 0% (94, 32 s) | 90% / 10% / 0% (83, 22 s) |
| 2 | 67% / 32% / 1% (114, 33 s) | 93% / 7% / 0% (81, 22 s) |
| 3 | 56% / 44% / 0% (133, 37 s) | 82% / 18% / 0% (91, 26 s) |
| 4 | 50% / 50% / 0% (189, 38 s) | 85% / 15% / 0% (88, 26 s) |
| 5 | 6% / 71% / 23% (564, 36 s) | 28% / 67% / 5% (274, 26 s) |
| 6 | 11% / 73% / 16% (128, 33 s) | 33% / 61% / 5% (223, 26 s) |
| 7 | 12% / 79% / 9% (43, 34 s) | 34% / 64% / 2% (215, 26 s) |
| 8 | 20% / 40% / 40% (10, 42 s) | 36% / 55% / 9% (173, 30 s) |
| 9 | 0% / 50% / 50% (4, 39 s) | 33% / 55% / 12% (156, 30 s) |
| 10 | - | 38% / 54% / 8% (120, 29 s) |
| 11 | - | 33% / 58% / 9% (103, 30 s) |
| 12 | - | 28% / 60% / 12% (65, 30 s) |
| 13 | - | 28% / 67% / 6% (18, 29 s) |
| 14 | - | 40% / 60% / 0% (5, 27 s) |
| 15 | - | 100% / 0% / 0% (2, 30 s) |
| 16 | - | 33% / 33% / 33% (3, 27 s) |
| 17 | - | 20% / 80% / 0% (5, 31 s) |

### Tiffin Time

| Level | MCI | Typical |
|---|---|---|
| 1 | 80% / 15% / 5% (98, 89 s) | 96% / 4% / 0% (89, 60 s) |
| 2 | 82% / 18% / 0% (95, 86 s) | 94% / 4% / 1% (90, 57 s) |
| 3 | 79% / 13% / 7% (97, 100 s) | 93% / 7% / 0% (91, 64 s) |
| 4 | 83% / 13% / 5% (86, 103 s) | 91% / 5% / 3% (93, 66 s) |
| 5 | 65% / 13% / 22% (82, 97 s) | 99% / 0% / 1% (86, 52 s) |
| 6 | 76% / 10% / 14% (42, 90 s) | 98% / 0% / 2% (87, 54 s) |
| 7 | 70% / 13% / 17% (30, 103 s) | 90% / 1% / 9% (93, 58 s) |
| 8 | 29% / 14% / 57% (7, 117 s) | 94% / 2% / 3% (86, 83 s) |
| 9 | - | 91% / 3% / 6% (70, 81 s) |
| 10 | - | 86% / 0% / 14% (36, 80 s) |
| 11 | - | 63% / 13% / 25% (8, 88 s) |

### Spot Focus

| Level | MCI | Typical |
|---|---|---|
| 1 | 99% / 0% / 1% (94, 11 s) | 100% / 0% / 0% (86, 7 s) |
| 2 | 100% / 0% / 0% (93, 14 s) | 100% / 0% / 0% (86, 9 s) |
| 3 | 98% / 2% / 0% (95, 17 s) | 100% / 0% / 0% (86, 10 s) |
| 4 | 100% / 0% / 0% (93, 20 s) | 100% / 0% / 0% (86, 12 s) |
| 5 | 99% / 0% / 1% (94, 22 s) | 100% / 0% / 0% (86, 14 s) |
| 6 | 100% / 0% / 0% (92, 22 s) | 100% / 0% / 0% (86, 14 s) |
| 7 | 98% / 2% / 0% (94, 21 s) | 100% / 0% / 0% (86, 13 s) |
| 8 | 99% / 1% / 0% (93, 24 s) | 100% / 0% / 0% (86, 15 s) |
| 9 | 97% / 2% / 1% (95, 29 s) | 100% / 0% / 0% (86, 17 s) |
| 10 | 98% / 2% / 0% (94, 33 s) | 100% / 0% / 0% (86, 19 s) |
| 11 | 95% / 5% / 0% (98, 41 s) | 100% / 0% / 0% (86, 23 s) |
| 12 | 89% / 8% / 3% (102, 46 s) | 99% / 1% / 0% (87, 24 s) |
| 13 | 93% / 5% / 2% (97, 34 s) | 100% / 0% / 0% (86, 19 s) |
| 14 | 95% / 5% / 0% (92, 39 s) | 100% / 0% / 0% (86, 21 s) |
| 15 | 94% / 4% / 1% (90, 43 s) | 100% / 0% / 0% (86, 24 s) |
| 16 | 93% / 7% / 0% (87, 51 s) | 100% / 0% / 0% (86, 28 s) |
| 17 | 81% / 12% / 7% (75, 69 s) | 100% / 0% / 0% (86, 38 s) |
| 18 | 91% / 6% / 4% (54, 68 s) | 100% / 0% / 0% (86, 42 s) |
| 19 | 85% / 12% / 3% (34, 75 s) | 99% / 1% / 0% (87, 48 s) |
| 20 | 89% / 11% / 0% (9, 68 s) | 98% / 2% / 0% (88, 51 s) |
| 21 | 50% / 50% / 0% (4, 105 s) | 98% / 2% / 0% (86, 56 s) |
| 22 | - | 99% / 1% / 0% (76, 59 s) |
| 23 | - | 98% / 2% / 0% (50, 64 s) |
| 24 | - | 97% / 3% / 0% (38, 62 s) |

### Station Master

| Level | MCI | Typical |
|---|---|---|
| 1 | 55% / 31% / 14% (143, 42 s) | 87% / 10% / 2% (86, 32 s) |
| 2 | 54% / 33% / 13% (146, 42 s) | 91% / 7% / 1% (82, 32 s) |
| 3 | 50% / 33% / 16% (141, 43 s) | 86% / 13% / 1% (87, 32 s) |
| 4 | 61% / 28% / 11% (109, 40 s) | 87% / 13% / 0% (86, 32 s) |
| 5 | 67% / 26% / 8% (93, 57 s) | 100% / 0% / 0% (75, 41 s) |
| 6 | 65% / 29% / 6% (85, 58 s) | 96% / 4% / 0% (78, 40 s) |
| 7 | 75% / 16% / 9% (68, 59 s) | 95% / 5% / 0% (79, 40 s) |
| 8 | 75% / 21% / 4% (48, 58 s) | 96% / 4% / 0% (78, 40 s) |
| 9 | 65% / 30% / 5% (40, 58 s) | 96% / 3% / 1% (78, 40 s) |
| 10 | 32% / 32% / 36% (25, 85 s) | 89% / 10% / 1% (83, 50 s) |
| 11 | 67% / 0% / 33% (3, 66 s) | 89% / 7% / 4% (82, 49 s) |
| 12 | - | 88% / 11% / 1% (73, 54 s) |
| 13 | - | 81% / 16% / 3% (62, 50 s) |
| 14 | - | 79% / 21% / 0% (34, 59 s) |
| 15 | - | 70% / 30% / 0% (10, 58 s) |
| 16 | - | 100% / 0% / 0% (2, 62 s) |

## 5. Sample sessions

One resident per profile, each category session in order: C clear, H hold, F fail, T second trip, X stopped at the cap.

- **Typical** (typical-0):
  - day 1, session 1: `C C C C C C C C H F H H H H H H C F C C H C T`
  - day 1, session 2: `C C C C C C C C C C C C C C C C C C C C C C C`
  - day 1, session 3: `C C H H C C F C C C`
  - day 2, session 1: `F C C C C C C C C C C H C H`
  - day 2, session 2: `C C C C C C C C C C C C C C C C C C C C C C C`
  - day 2, session 3: `C C C C C C C C C C C C C F C`
- **MCI** (mci-0):
  - day 1, session 1: `C C C C H C H H H H H H H T`
  - day 1, session 2: `C C C C C C C C C C C C C C C H`
  - day 1, session 3: `C C C C H C`
  - day 2, session 1: `F F C H F H H C H C C`
  - day 2, session 2: `C C H C C C`
  - day 2, session 3: `C C C C C C C C C C`
- **Perfect bot** (perfectBot-0):
  - day 1, session 1: `C C C C C C C C C C C C C C C C C C C C`
  - day 1, session 2: `C C C C C C C C`
  - day 1, session 3: `C C C C C C C C C C C C C C C C C C C C`
  - day 2, session 1: `C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C T`
  - day 2, session 2: `C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C`
  - day 2, session 3: `C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C C`
- **Weak bot** (weakBot-0):
  - day 1, session 1: `F H H C H H F T`
  - day 1, session 2: `H H H H H`
  - day 1, session 3: `C F C C F C C C`
  - day 2, session 1: `H H F F F F H`
  - day 2, session 2: `H H H H H`
  - day 2, session 3: `F C H H C`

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
| serve-guests | typical | 93% | 93% | 63 s | 59 s |
| clear-the-way | typical | 100% | 99% | 29 s | 26 s |
| serve-guests | mci | 77% | 81% | 96 s | 82 s |
| clear-the-way | mci | 92% | 96% | 50 s | 42 s |

## Sensitivity

Each trait scaled by 0.7 and 1.3 (10 residents per profile). Flags that appear or clear rest on that assumption.

| Trait | Factor | Appears | Clears |
|---|---|---|---|
| motorMs | 0.7 | medianRoundS (serve-guests, typical); clearOrHold (baggage-sort, typical) | - |
| motorMs | 1.3 | clearOrHold (baggage-sort, typical); clearOrHold (baggage-sort, mci) | clearOrHold (serve-guests, mci); clearOrHold (train-yard, mci) |
| reactMs | 0.7 | medianRoundS (serve-guests, typical); clearOrHold (baggage-sort, typical) | - |
| reactMs | 1.3 | clearOrHold (baggage-sort, typical) | clearOrHold (serve-guests, mci); clearOrHold (train-yard, mci) |
| searchMs | 0.7 | clearOrHold (baggage-sort, typical); clearOrHold (baggage-sort, mci) | - |
| searchMs | 1.3 | clearOrHold (baggage-sort, typical) | - |
| memorySpan | 0.7 | clearOrHold (baggage-sort, typical) | clearOrHold (train-yard, mci) |
| memorySpan | 1.3 | clearOrHold (baggage-sort, typical) | - |
| decayPerSecond | 0.7 | clearOrHold (baggage-sort, typical); clearOrHold (baggage-sort, mci) | - |
| decayPerSecond | 1.3 | clearOrHold (baggage-sort, typical) | clearOrHold (train-yard, mci) |
| similarityConfusion | 0.7 | clearOrHold (baggage-sort, typical) | - |
| similarityConfusion | 1.3 | - | clearOrHold (market-memory, mci) |
| planningSkill | 0.7 | clearOrHold (baggage-sort, typical) | - |
| planningSkill | 1.3 | clearOrHold (baggage-sort, typical) | - |
| persistenceS | 0.7 | clearOrHold (baggage-sort, typical) | medianRoundS (clear-the-way, mci) |
| persistenceS | 1.3 | - | - |
| studyMsPerItem | 0.7 | clearOrHold (baggage-sort, typical) | - |
| studyMsPerItem | 1.3 | clearOrHold (baggage-sort, typical) | - |
| idleChancePerMin | 0.7 | clearOrHold (baggage-sort, typical); failRuns3Per100 (baggage-sort, mci) | - |
| idleChancePerMin | 1.3 | clearOrHold (baggage-sort, typical) | - |
