# Resident simulator report: two-up-warm

**Date**: 2026-12-04
**Content Type**: Simulation report

- Variant: `two-up-warm`: As above, with a daily warm-up; start at level 1 each day; idle pause 30 s; session 10 min; stays in the chosen game.
- Run: seed 1, 5 days, 30 residents per profile, tiredness on. App 1.48.0, ladder 0.5.

> **These numbers are uncalibrated.** The residents are invented (spec section 6): every number that depends on them is a hypothesis for the pilot to test, not a balance decision. A flag marked **structural** comes from the rules and fixed timings: the perfect bot breaks it too.

## 1. Flags

| What | Where | Who | Value | Target | Kind |
|---|---|---|---|---|---|
| Clears or holds outside the target range | Shopping List | Typical | 97% | 0.7-0.85 | assumption |
| Rounds too short or too long | Shopping List | Typical | 25 s | 60-180 s | assumption |
| Clears or holds outside the target range | Baggage Sort | Typical | 95% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Tiffin Time | Typical | 96% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Station Master | Typical | 99% | 0.7-0.85 | assumption |
| Rounds too short or too long | Station Master | Typical | 39 s | 60-180 s | assumption |
| Clears or holds outside the target range | Spot Focus | Typical | 100% | 0.7-0.85 | assumption |
| Rounds too short or too long | Spot Focus | Typical | 21 s | 60-180 s | assumption |
| Rounds too short or too long | Free Me | Typical | 28 s | 60-180 s | assumption |
| Clears or holds outside the target range | Shopping List | MCI | 95% | 0.7-0.85 | assumption |
| Rounds too short or too long | Shopping List | MCI | 36 s | 60-180 s | assumption |
| Clears or holds outside the target range | Baggage Sort | MCI | 88% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Tiffin Time | MCI | 92% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Station Master | MCI | 88% | 0.7-0.85 | assumption |
| Rounds too short or too long | Station Master | MCI | 43 s | 60-180 s | assumption |
| Clears or holds outside the target range | Spot Focus | MCI | 99% | 0.7-0.85 | assumption |
| Rounds too short or too long | Spot Focus | MCI | 29 s | 60-180 s | assumption |
| Rounds too short or too long | Free Me | MCI | 48 s | 60-180 s | assumption |
| Most of the ladder is out of reach in a day | Baggage Sort | Perfect bot | 32% | >= 0.9 | structural |
| Most of the ladder is out of reach in a day | Tiffin Time | Perfect bot | 70% | >= 0.9 | structural |
| Most of the ladder is out of reach in a day | Station Master | Perfect bot | 88% | >= 0.9 | structural |

## 2. How a session feels

Per 10-minute category session. Ends on a clear: the last round before the score card. Drops: visible level drops.

| Category | Who | Sessions | Rounds | Overrun | First round clear | First clear at | Ends on a clear | Longest fail run | Drops | With a clear | Left a game | Stopped |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Attention | MCI | 149 | 18.0 | 36 s | 91% | 12 s | 79% | 0.0 | 0.4 | 99% | 0.00 | 0% |
| Attention | Perfect bot | 5 | 188.0 | 2 s | 100% | 3 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Attention | Typical | 150 | 22.0 | 46 s | 98% | 9 s | 91% | 0.0 | 0.1 | 100% | 0.00 | 0% |
| Attention | Weak bot | 5 | 6.0 | 30 s | 0% | 54 s | 0% | 1.0 | 1.4 | 40% | 0.00 | 0% |
| Planning | MCI | 149 | 8.0 | 51 s | 87% | 72 s | 74% | 1.0 | 0.6 | 100% | 0.00 | 0% |
| Planning | Perfect bot | 5 | 20.0 | 6 s | 100% | 26 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Planning | Typical | 150 | 11.0 | 37 s | 99% | 48 s | 91% | 0.0 | 0.2 | 100% | 0.00 | 0% |
| Planning | Weak bot | 5 | 5.0 | 70 s | 80% | 126 s | 80% | 1.0 | 1.0 | 100% | 0.00 | 0% |
| Memory | MCI | 150 | 16.0 | 30 s | 74% | 36 s | 33% | 1.0 | 0.9 | 100% | 0.01 | 1% |
| Memory | Perfect bot | 5 | 73.0 | 3 s | 100% | 4 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Memory | Typical | 150 | 18.0 | 23 s | 85% | 30 s | 54% | 0.0 | 0.5 | 100% | 0.00 | 0% |
| Memory | Weak bot | 5 | 8.0 | 30 s | 0% | 457 s | 20% | 3.0 | 0.0 | 40% | 0.00 | 0% |

Clear share by round position (1, 2, 3, 4, 5+):

| Category | Who | 1 | 2 | 3 | 4 | 5+ |
|---|---|---|---|---|---|---|
| Attention | MCI | 91% | 94% | 97% | 94% | 92% |
| Attention | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Attention | Typical | 98% | 99% | 97% | 97% | 98% |
| Attention | Weak bot | 0% | 20% | 20% | 0% | 48% |
| Planning | MCI | 87% | 86% | 89% | 84% | 85% |
| Planning | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Planning | Typical | 99% | 99% | 99% | 97% | 97% |
| Planning | Weak bot | 80% | 80% | 80% | 40% | 86% |
| Memory | MCI | 74% | 68% | 63% | 59% | 45% |
| Memory | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Memory | Typical | 85% | 91% | 89% | 81% | 60% |
| Memory | Weak bot | 0% | 0% | 0% | 20% | 6% |

## 3. Games

Felt success: Free Me counts a puzzle solved with a hint or restart; other games count clears and holds. Peak: median of each day's highest level.

| Game | Who | Rounds | Clear | Clear or hold | Felt success | Near miss | Gave up | Stopped at cap | Median round | p90 round | 3-fail runs /100 | Idle | Peak level | Ladder reached | New best days |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Baggage Sort | MCI | 336 | 76% | 88% | 88% | 7% | 0% | 0% | 105 s | 122 s | 0.0 | 2% | 5.0 | 25% | 44% |
| Baggage Sort | Perfect bot | 15 | 100% | 100% | 100% | 0% | 0% | 0% | 92 s | 93 s | 0.0 | 0% | 8.5 | 32% | 0% |
| Baggage Sort | Typical | 444 | 91% | 95% | 95% | 4% | 0% | 0% | 98 s | 101 s | 0.0 | 1% | 7.0 | 29% | 24% |
| Baggage Sort | Weak bot | 16 | 0% | 88% | 88% | 0% | 0% | 0% | 125 s | 135 s | 0.0 | 0% | 1.0 | 4% | 0% |
| Free Me | MCI | 651 | 93% | 93% | 99% | 5% | 1% | 0% | 48 s | 158 s | 0.0 | 7% | 9.0 | 50% | 37% |
| Free Me | Perfect bot | 324 | 100% | 100% | 100% | 0% | 0% | 0% | 4 s | 4 s | 0.0 | 0% | 30.0 | 100% | 0% |
| Free Me | Typical | 1244 | 100% | 100% | 100% | 0% | 0% | 0% | 28 s | 65 s | 0.0 | 2% | 19.0 | 87% | 53% |
| Free Me | Weak bot | 19 | 79% | 79% | 95% | 16% | 5% | 0% | 48 s | 201 s | 0.0 | 0% | 4.5 | 17% | 0% |
| Shopping List | MCI | 1505 | 46% | 95% | 95% | 29% | 0% | 0% | 36 s | 46 s | 0.0 | 1% | 5.0 | 30% | 17% |
| Shopping List | Perfect bot | 216 | 100% | 100% | 100% | 0% | 0% | 0% | 9 s | 9 s | 0.0 | 0% | 20.0 | 100% | 0% |
| Shopping List | Typical | 1747 | 48% | 97% | 97% | 34% | 0% | 0% | 25 s | 30 s | 0.0 | 0% | 6.0 | 50% | 33% |
| Shopping List | Weak bot | 16 | 13% | 56% | 56% | 44% | 0% | 0% | 79 s | 109 s | 6.3 | 0% | 1.0 | 5% | 0% |
| Tiffin Time | MCI | 593 | 77% | 92% | 92% | 15% | 0% | 0% | 94 s | 130 s | 0.0 | 5% | 4.0 | 30% | 33% |
| Tiffin Time | Perfect bot | 59 | 100% | 100% | 100% | 0% | 0% | 0% | 31 s | 38 s | 0.0 | 0% | 21.0 | 70% | 0% |
| Tiffin Time | Typical | 814 | 94% | 96% | 96% | 2% | 0% | 0% | 62 s | 91 s | 0.0 | 2% | 10.0 | 40% | 36% |
| Tiffin Time | Weak bot | 15 | 73% | 87% | 87% | 13% | 0% | 0% | 137 s | 156 s | 0.0 | 0% | 4.0 | 20% | 0% |
| Spot Focus | MCI | 1837 | 96% | 99% | 99% | 3% | 3% | 0% | 29 s | 66 s | 0.0 | 6% | 18.0 | 92% | 29% |
| Spot Focus | Perfect bot | 564 | 100% | 100% | 100% | 0% | 0% | 0% | 3 s | 3 s | 0.0 | 0% | 24.0 | 100% | 0% |
| Spot Focus | Typical | 1991 | 100% | 100% | 100% | 0% | 0% | 0% | 21 s | 58 s | 0.0 | 3% | 24.0 | 100% | 25% |
| Spot Focus | Weak bot | 48 | 48% | 73% | 73% | 23% | 0% | 0% | 22 s | 33 s | 0.0 | 0% | 2.5 | 13% | 100% |
| Station Master | MCI | 805 | 59% | 88% | 88% | 28% | 0% | 0% | 43 s | 65 s | 0.0 | 1% | 4.0 | 42% | 45% |
| Station Master | Perfect bot | 40 | 100% | 100% | 100% | 0% | 0% | 0% | 32 s | 40 s | 0.0 | 0% | 21.0 | 88% | 0% |
| Station Master | Typical | 1174 | 90% | 99% | 99% | 8% | 0% | 0% | 39 s | 56 s | 0.0 | 0% | 11.0 | 71% | 43% |
| Station Master | Weak bot | 22 | 0% | 32% | 32% | 32% | 0% | 0% | 84 s | 102 s | 13.6 | 0% | 1.0 | 4% | 0% |

## 4. Clear / hold / fail by level

### Baggage Sort

| Level | MCI | Typical |
|---|---|---|
| 1 | 79% / 16% / 5% (86, 92 s) | 95% / 4% / 1% (73, 81 s) |
| 2 | 85% / 10% / 5% (81, 109 s) | 97% / 1% / 1% (70, 99 s) |
| 3 | 84% / 5% / 11% (55, 105 s) | 92% / 7% / 1% (75, 99 s) |
| 4 | 79% / 18% / 3% (66, 109 s) | 91% / 8% / 1% (80, 99 s) |
| 5 | 49% / 6% / 46% (35, 105 s) | 85% / 5% / 10% (61, 99 s) |
| 6 | 15% / 15% / 69% (13, 96 s) | 87% / 4% / 9% (47, 84 s) |
| 7 | - | 82% / 3% / 16% (38, 84 s) |

### Free Me

| Level | MCI | Typical |
|---|---|---|
| 1 | 99% / 0% / 1% (72, 17 s) | 100% / 0% / 0% (67, 10 s) |
| 2 | 96% / 0% / 4% (75, 33 s) | 100% / 0% / 0% (67, 15 s) |
| 3 | 97% / 0% / 3% (77, 26 s) | 100% / 0% / 0% (67, 14 s) |
| 4 | 95% / 0% / 5% (77, 55 s) | 100% / 0% / 0% (67, 18 s) |
| 5 | 94% / 0% / 6% (70, 51 s) | 100% / 0% / 0% (67, 17 s) |
| 6 | 97% / 0% / 3% (74, 50 s) | 100% / 0% / 0% (67, 20 s) |
| 7 | 86% / 0% / 14% (69, 78 s) | 100% / 0% / 0% (67, 23 s) |
| 8 | 92% / 0% / 8% (53, 63 s) | 100% / 0% / 0% (67, 23 s) |
| 9 | 78% / 0% / 22% (41, 133 s) | 100% / 0% / 0% (69, 29 s) |
| 10 | 88% / 0% / 13% (24, 103 s) | 99% / 0% / 1% (72, 27 s) |
| 11 | 80% / 0% / 20% (10, 103 s) | 97% / 0% / 3% (68, 28 s) |
| 12 | 100% / 0% / 0% (5, 88 s) | 100% / 0% / 0% (66, 36 s) |
| 13 | 100% / 0% / 0% (3, 98 s) | 100% / 0% / 0% (64, 33 s) |
| 14 | 100% / 0% / 0% (1, 95 s) | 97% / 0% / 3% (64, 41 s) |
| 15 | - | 100% / 0% / 0% (58, 42 s) |
| 16 | - | 100% / 0% / 0% (54, 45 s) |
| 17 | - | 98% / 0% / 2% (48, 46 s) |
| 18 | - | 100% / 0% / 0% (42, 43 s) |
| 19 | - | 100% / 0% / 0% (33, 46 s) |
| 20 | - | 100% / 0% / 0% (25, 46 s) |
| 21 | - | 100% / 0% / 0% (19, 46 s) |
| 22 | - | 100% / 0% / 0% (12, 41 s) |
| 23 | - | 100% / 0% / 0% (7, 41 s) |
| 24 | - | 100% / 0% / 0% (4, 37 s) |
| 25 | - | 100% / 0% / 0% (3, 40 s) |

### Shopping List

| Level | MCI | Typical |
|---|---|---|
| 1 | 75% / 25% / 0% (152, 33 s) | 90% / 10% / 0% (91, 22 s) |
| 2 | 79% / 20% / 1% (163, 33 s) | 90% / 10% / 0% (102, 21 s) |
| 3 | 55% / 44% / 0% (278, 39 s) | 89% / 11% / 0% (110, 26 s) |
| 4 | 54% / 46% / 0% (507, 38 s) | 83% / 17% / 0% (210, 27 s) |
| 5 | 7% / 76% / 17% (397, 35 s) | 30% / 66% / 4% (671, 26 s) |
| 6 | 13% / 88% / 0% (8, 30 s) | 35% / 60% / 5% (297, 25 s) |
| 7 | - | 35% / 62% / 3% (210, 26 s) |
| 8 | - | 33% / 52% / 15% (46, 28 s) |
| 9 | - | 33% / 33% / 33% (9, 26 s) |
| 10 | - | 0% / 0% / 100% (1, 23 s) |

### Tiffin Time

| Level | MCI | Typical |
|---|---|---|
| 1 | 82% / 14% / 4% (144, 93 s) | 99% / 1% / 0% (87, 59 s) |
| 2 | 73% / 22% / 6% (157, 91 s) | 98% / 1% / 1% (88, 57 s) |
| 3 | 83% / 12% / 5% (117, 99 s) | 97% / 3% / 0% (93, 65 s) |
| 4 | 79% / 12% / 9% (81, 97 s) | 95% / 4% / 1% (103, 67 s) |
| 5 | 67% / 12% / 20% (49, 88 s) | 93% / 2% / 5% (105, 53 s) |
| 6 | 70% / 4% / 26% (27, 84 s) | 93% / 1% / 5% (92, 53 s) |
| 7 | 67% / 13% / 20% (15, 100 s) | 94% / 2% / 4% (84, 57 s) |
| 8 | 33% / 33% / 33% (3, 119 s) | 85% / 4% / 11% (71, 87 s) |
| 9 | - | 92% / 0% / 8% (51, 84 s) |
| 10 | - | 94% / 0% / 6% (32, 79 s) |
| 11 | - | 75% / 0% / 25% (8, 80 s) |

### Spot Focus

| Level | MCI | Typical |
|---|---|---|
| 1 | 97% / 3% / 0% (102, 10 s) | 100% / 0% / 0% (87, 7 s) |
| 2 | 100% / 0% / 0% (99, 13 s) | 100% / 0% / 0% (87, 9 s) |
| 3 | 100% / 0% / 0% (99, 15 s) | 100% / 0% / 0% (87, 10 s) |
| 4 | 100% / 0% / 0% (99, 19 s) | 100% / 0% / 0% (87, 13 s) |
| 5 | 98% / 2% / 0% (102, 22 s) | 100% / 0% / 0% (87, 13 s) |
| 6 | 97% / 3% / 0% (106, 22 s) | 100% / 0% / 0% (87, 14 s) |
| 7 | 95% / 5% / 0% (115, 21 s) | 100% / 0% / 0% (87, 13 s) |
| 8 | 98% / 2% / 0% (112, 24 s) | 100% / 0% / 0% (87, 15 s) |
| 9 | 99% / 1% / 0% (113, 29 s) | 100% / 0% / 0% (87, 18 s) |
| 10 | 96% / 3% / 1% (121, 32 s) | 100% / 0% / 0% (87, 19 s) |
| 11 | 93% / 6% / 2% (124, 39 s) | 100% / 0% / 0% (87, 23 s) |
| 12 | 92% / 5% / 3% (119, 43 s) | 100% / 0% / 0% (87, 25 s) |
| 13 | 94% / 5% / 2% (109, 33 s) | 100% / 0% / 0% (87, 19 s) |
| 14 | 93% / 6% / 1% (96, 38 s) | 100% / 0% / 0% (87, 22 s) |
| 15 | 94% / 4% / 1% (90, 41 s) | 100% / 0% / 0% (87, 25 s) |
| 16 | 94% / 1% / 4% (71, 47 s) | 99% / 1% / 0% (89, 29 s) |
| 17 | 88% / 11% / 2% (66, 64 s) | 100% / 0% / 0% (88, 37 s) |
| 18 | 92% / 4% / 4% (48, 68 s) | 100% / 0% / 0% (88, 42 s) |
| 19 | 90% / 10% / 0% (29, 78 s) | 99% / 1% / 0% (90, 48 s) |
| 20 | 100% / 0% / 0% (12, 66 s) | 99% / 0% / 1% (89, 51 s) |
| 21 | 80% / 20% / 0% (5, 74 s) | 100% / 0% / 0% (83, 57 s) |
| 22 | - | 96% / 3% / 1% (77, 59 s) |
| 23 | - | 98% / 0% / 2% (49, 66 s) |
| 24 | - | 97% / 3% / 0% (33, 65 s) |

### Station Master

| Level | MCI | Typical |
|---|---|---|
| 1 | 54% / 31% / 14% (270, 42 s) | 85% / 13% / 3% (110, 32 s) |
| 2 | 53% / 33% / 14% (203, 41 s) | 89% / 11% / 1% (114, 32 s) |
| 3 | 64% / 23% / 13% (129, 39 s) | 91% / 8% / 1% (115, 32 s) |
| 4 | 66% / 23% / 11% (82, 38 s) | 86% / 14% / 1% (138, 32 s) |
| 5 | 84% / 11% / 5% (44, 51 s) | 97% / 2% / 1% (116, 41 s) |
| 6 | 67% / 31% / 3% (36, 54 s) | 94% / 5% / 1% (117, 41 s) |
| 7 | 71% / 29% / 0% (14, 60 s) | 94% / 6% / 0% (107, 40 s) |
| 8 | 89% / 11% / 0% (9, 51 s) | 92% / 8% / 0% (91, 41 s) |
| 9 | 58% / 33% / 8% (12, 64 s) | 98% / 0% / 2% (62, 40 s) |
| 10 | 0% / 67% / 33% (6, 102 s) | 85% / 10% / 5% (60, 48 s) |
| 11 | - | 87% / 9% / 4% (45, 49 s) |
| 12 | - | 91% / 6% / 3% (34, 50 s) |
| 13 | - | 82% / 15% / 3% (33, 49 s) |
| 14 | - | 71% / 29% / 0% (21, 62 s) |
| 15 | - | 67% / 33% / 0% (9, 63 s) |
| 16 | - | 100% / 0% / 0% (2, 62 s) |

## 5. Sample sessions

One resident per profile, each category session in order: C clear, H hold, F fail, T second trip, X stopped at the cap.

- **Typical** (typical-0):
  - day 1, session 1: `C C C C C C C C H F H H H H H H C F H H C H T`
  - day 1, session 2: `C C C C F C H`
  - day 1, session 3: `C C C C C C C C C`
  - day 2, session 1: `F C C C C C C C H C C C C C C C C`
  - day 2, session 2: `C C C C C C C`
  - day 2, session 3: `C C C C C C F C C C`
- **MCI** (mci-0):
  - day 1, session 1: `C C C C H C H H H H H H H T`
  - day 1, session 2: `C C C C C C C C C C C C C C C H`
  - day 1, session 3: `C C C C H C`
  - day 2, session 1: `F F C H F H H C C H H`
  - day 2, session 2: `C C C C C C C C C C C C C C C C H C`
  - day 2, session 3: `C C H C C H`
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
  - day 2, session 3: `H C F H C`

## 6. Compared with `baseline`

**Cleared** (0): none.

**New** (1): Clears or holds outside the target range, Baggage Sort, MCI.

| Category | Who | Ends on a clear | First clear at | Longest fail run | Rounds |
|---|---|---|---|---|---|
| Attention | MCI | 73% -> 79% | 13 s -> 12 s | 0.0 -> 0.0 | 17.0 -> 18.0 |
| Attention | Perfect bot | 100% -> 100% | 3 s -> 3 s | 0.0 -> 0.0 | 188.0 -> 188.0 |
| Attention | Typical | 89% -> 91% | 9 s -> 9 s | 0.0 -> 0.0 | 22.0 -> 22.0 |
| Attention | Weak bot | 0% -> 0% | 22 s -> 54 s | 0.0 -> 1.0 | 5.0 -> 6.0 |
| Planning | MCI | 56% -> 74% | 68 s -> 72 s | 1.0 -> 1.0 | 8.0 -> 8.0 |
| Planning | Perfect bot | 100% -> 100% | 26 s -> 26 s | 0.0 -> 0.0 | 20.0 -> 20.0 |
| Planning | Typical | 90% -> 91% | 52 s -> 48 s | 0.0 -> 0.0 | 11.0 -> 11.0 |
| Planning | Weak bot | 60% -> 80% | 30 s -> 126 s | 1.0 -> 1.0 | 6.0 -> 5.0 |
| Memory | MCI | 33% -> 33% | 37 s -> 36 s | 1.0 -> 1.0 | 14.0 -> 16.0 |
| Memory | Perfect bot | 100% -> 100% | 4 s -> 4 s | 0.0 -> 0.0 | 73.0 -> 73.0 |
| Memory | Typical | 51% -> 54% | 30 s -> 30 s | 0.0 -> 0.0 | 18.0 -> 18.0 |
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
