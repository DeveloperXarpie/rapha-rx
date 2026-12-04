# Resident simulator report: two-up-warm

**Date**: 2026-12-04
**Content Type**: Simulation report

- Variant: `two-up-warm`: As above, with a daily warm-up; start at level 1 each day; idle pause 30 s; session 10 min; stays in the chosen game.
- Run: seed 1, 5 days, 30 residents per profile, tiredness on. App 1.49.1, ladder 0.5.

> **These numbers are uncalibrated.** The residents are invented (spec section 6): every number that depends on them is a hypothesis for the pilot to test, not a balance decision. A flag marked **structural** comes from the rules and fixed timings: the perfect bot breaks it too.

## 1. Flags

| What | Where | Who | Value | Target | Kind |
|---|---|---|---|---|---|
| Clears or holds outside the target range | Shopping List | Typical | 97% | 0.7-0.85 | assumption |
| Rounds too short or too long | Shopping List | Typical | 25 s | 60-180 s | assumption |
| Clears or holds outside the target range | Spot Focus | Typical | 100% | 0.7-0.85 | assumption |
| Rounds too short or too long | Spot Focus | Typical | 21 s | 60-180 s | assumption |
| Rounds too short or too long | Free Me | Typical | 28 s | 60-180 s | assumption |
| Clears or holds outside the target range | Station Master | Typical | 99% | 0.7-0.85 | assumption |
| Rounds too short or too long | Station Master | Typical | 39 s | 60-180 s | assumption |
| Clears or holds outside the target range | Baggage Sort | Typical | 95% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Tiffin Time | Typical | 96% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Shopping List | MCI | 96% | 0.7-0.85 | assumption |
| Rounds too short or too long | Shopping List | MCI | 35 s | 60-180 s | assumption |
| Clears or holds outside the target range | Spot Focus | MCI | 99% | 0.7-0.85 | assumption |
| Rounds too short or too long | Spot Focus | MCI | 29 s | 60-180 s | assumption |
| Rounds too short or too long | Free Me | MCI | 45 s | 60-180 s | assumption |
| Clears or holds outside the target range | Station Master | MCI | 88% | 0.7-0.85 | assumption |
| Rounds too short or too long | Station Master | MCI | 44 s | 60-180 s | assumption |
| Clears or holds outside the target range | Baggage Sort | MCI | 88% | 0.7-0.85 | assumption |
| Clears or holds outside the target range | Tiffin Time | MCI | 92% | 0.7-0.85 | assumption |
| Most of the ladder is out of reach in a day | Station Master | Perfect bot | 88% | >= 0.9 | structural |
| Most of the ladder is out of reach in a day | Baggage Sort | Perfect bot | 29% | >= 0.9 | structural |
| Most of the ladder is out of reach in a day | Tiffin Time | Perfect bot | 67% | >= 0.9 | structural |

## 2. How a session feels

Per 10-minute category session. Ends on a clear: the last round before the score card. Drops: visible level drops.

| Category | Who | Sessions | Rounds | Overrun | First round clear | First clear at | Ends on a clear | Longest fail run | Drops | With a clear | Left a game | Stopped |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Attention | MCI | 150 | 17.0 | 40 s | 90% | 14 s | 81% | 0.0 | 0.4 | 100% | 0.00 | 0% |
| Attention | Perfect bot | 5 | 188.0 | 2 s | 100% | 3 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Attention | Typical | 150 | 22.0 | 38 s | 97% | 9 s | 93% | 0.0 | 0.2 | 100% | 0.00 | 0% |
| Attention | Weak bot | 5 | 5.0 | 32 s | 0% | 43 s | 0% | 0.0 | 0.6 | 20% | 0.00 | 0% |
| Planning | MCI | 150 | 8.0 | 62 s | 83% | 73 s | 68% | 1.0 | 0.6 | 100% | 0.00 | 0% |
| Planning | Perfect bot | 5 | 162.0 | 2 s | 100% | 4 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Planning | Typical | 150 | 11.0 | 36 s | 96% | 50 s | 91% | 0.0 | 0.3 | 100% | 0.00 | 0% |
| Planning | Weak bot | 5 | 8.0 | 68 s | 100% | 39 s | 60% | 1.0 | 1.2 | 100% | 0.00 | 0% |
| Memory | MCI | 150 | 16.0 | 31 s | 59% | 40 s | 37% | 1.0 | 0.8 | 100% | 0.01 | 0% |
| Memory | Perfect bot | 5 | 73.0 | 3 s | 100% | 4 s | 100% | 0.0 | 0.0 | 100% | 0.00 | 0% |
| Memory | Typical | 150 | 21.0 | 24 s | 91% | 30 s | 57% | 0.0 | 0.5 | 100% | 0.00 | 0% |
| Memory | Weak bot | 5 | 9.0 | 96 s | 20% | 376 s | 20% | 1.0 | 0.0 | 40% | 0.00 | 0% |

Clear share by round position (1, 2, 3, 4, 5+):

| Category | Who | 1 | 2 | 3 | 4 | 5+ |
|---|---|---|---|---|---|---|
| Attention | MCI | 90% | 97% | 92% | 89% | 92% |
| Attention | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Attention | Typical | 97% | 97% | 99% | 95% | 98% |
| Attention | Weak bot | 0% | 20% | 20% | 20% | 36% |
| Planning | MCI | 83% | 92% | 88% | 85% | 86% |
| Planning | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Planning | Typical | 96% | 98% | 95% | 99% | 96% |
| Planning | Weak bot | 100% | 60% | 40% | 100% | 72% |
| Memory | MCI | 59% | 67% | 61% | 64% | 48% |
| Memory | Perfect bot | 100% | 100% | 100% | 100% | 100% |
| Memory | Typical | 91% | 85% | 90% | 86% | 58% |
| Memory | Weak bot | 20% | 0% | 0% | 0% | 5% |

## 3. Games

Felt success: Free Me counts a puzzle solved with a hint or restart; other games count clears and holds. Peak: median of each day's highest level.

| Game | Who | Rounds | Clear | Clear or hold | Felt success | Near miss | Gave up | Stopped at cap | Median round | p90 round | 3-fail runs /100 | Idle | Peak level | Ladder reached | New best days |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Baggage Sort | MCI | 415 | 78% | 88% | 88% | 5% | 0% | 0% | 104 s | 123 s | 0.2 | 2% | 5.0 | 25% | 40% |
| Baggage Sort | Perfect bot | 14 | 100% | 100% | 100% | 0% | 0% | 0% | 92 s | 93 s | 0.0 | 0% | 8.0 | 29% | 0% |
| Baggage Sort | Typical | 435 | 90% | 95% | 95% | 2% | 0% | 0% | 98 s | 101 s | 0.0 | 2% | 6.0 | 29% | 14% |
| Baggage Sort | Weak bot | 20 | 0% | 100% | 100% | 0% | 0% | 0% | 126 s | 132 s | 0.0 | 0% | 1.0 | 4% | 0% |
| Free Me | MCI | 644 | 93% | 93% | 99% | 6% | 1% | 0% | 45 s | 156 s | 0.0 | 7% | 9.0 | 53% | 36% |
| Free Me | Perfect bot | 648 | 100% | 100% | 100% | 0% | 0% | 0% | 4 s | 4 s | 0.0 | 0% | 30.0 | 100% | 0% |
| Free Me | Typical | 1092 | 99% | 99% | 100% | 1% | 0% | 0% | 28 s | 66 s | 0.0 | 2% | 20.0 | 90% | 47% |
| Free Me | Weak bot | 28 | 82% | 82% | 96% | 11% | 4% | 0% | 52 s | 156 s | 0.0 | 0% | 5.0 | 20% | 50% |
| Shopping List | MCI | 1552 | 50% | 96% | 96% | 29% | 0% | 0% | 35 s | 45 s | 0.0 | 1% | 5.0 | 30% | 12% |
| Shopping List | Perfect bot | 216 | 100% | 100% | 100% | 0% | 0% | 0% | 9 s | 9 s | 0.0 | 0% | 20.0 | 100% | 0% |
| Shopping List | Typical | 1823 | 48% | 97% | 97% | 33% | 0% | 0% | 25 s | 30 s | 0.0 | 0% | 6.0 | 45% | 40% |
| Shopping List | Weak bot | 24 | 8% | 92% | 92% | 83% | 0% | 0% | 87 s | 91 s | 0.0 | 0% | 1.0 | 10% | 50% |
| Tiffin Time | MCI | 622 | 80% | 92% | 92% | 11% | 0% | 0% | 93 s | 131 s | 0.0 | 5% | 5.0 | 30% | 45% |
| Tiffin Time | Perfect bot | 19 | 100% | 100% | 100% | 0% | 0% | 0% | 32 s | 38 s | 0.0 | 0% | 20.0 | 67% | - |
| Tiffin Time | Typical | 896 | 93% | 96% | 96% | 3% | 0% | 0% | 62 s | 91 s | 0.0 | 3% | 9.0 | 40% | 44% |
| Tiffin Time | Weak bot | 10 | 50% | 90% | 90% | 40% | 0% | 0% | 150 s | 169 s | 0.0 | 0% | 2.5 | 10% | 0% |
| Spot Focus | MCI | 1632 | 95% | 99% | 99% | 3% | 3% | 0% | 29 s | 67 s | 0.0 | 6% | 18.0 | 96% | 32% |
| Spot Focus | Perfect bot | 564 | 100% | 100% | 100% | 0% | 0% | 0% | 3 s | 3 s | 0.0 | 0% | 24.0 | 100% | 0% |
| Spot Focus | Typical | 2005 | 99% | 100% | 100% | 0% | 1% | 0% | 21 s | 57 s | 0.0 | 3% | 23.0 | 100% | 19% |
| Spot Focus | Weak bot | 22 | 50% | 77% | 77% | 23% | 0% | 0% | 33 s | 33 s | 0.0 | 0% | 3.0 | 13% | - |
| Station Master | MCI | 802 | 57% | 88% | 88% | 31% | 0% | 0% | 44 s | 64 s | 0.1 | 1% | 3.0 | 50% | 28% |
| Station Master | Perfect bot | 40 | 100% | 100% | 100% | 0% | 0% | 0% | 32 s | 40 s | 0.0 | 0% | 21.0 | 88% | 0% |
| Station Master | Typical | 1118 | 90% | 99% | 99% | 8% | 0% | 0% | 39 s | 56 s | 0.0 | 0% | 11.0 | 71% | 44% |
| Station Master | Weak bot | 15 | 0% | 33% | 33% | 33% | 0% | 0% | 90 s | 102 s | 6.7 | 0% | 1.0 | 4% | 0% |

## 4. Clear / hold / fail by level

### Baggage Sort

| Level | MCI | Typical |
|---|---|---|
| 1 | 80% / 13% / 7% (96, 90 s) | 94% / 4% / 1% (72, 81 s) |
| 2 | 92% / 7% / 1% (95, 105 s) | 92% / 6% / 1% (77, 99 s) |
| 3 | 80% / 11% / 9% (91, 107 s) | 94% / 6% / 0% (79, 99 s) |
| 4 | 80% / 14% / 6% (83, 105 s) | 91% / 6% / 3% (80, 98 s) |
| 5 | 46% / 0% / 54% (37, 101 s) | 79% / 3% / 17% (58, 98 s) |
| 6 | 23% / 15% / 62% (13, 78 s) | 82% / 5% / 13% (39, 85 s) |
| 7 | - | 93% / 0% / 7% (30, 85 s) |

### Free Me

| Level | MCI | Typical |
|---|---|---|
| 1 | 94% / 0% / 6% (72, 18 s) | 100% / 0% / 0% (60, 10 s) |
| 2 | 99% / 0% / 1% (70, 30 s) | 100% / 0% / 0% (60, 14 s) |
| 3 | 97% / 0% / 3% (76, 26 s) | 100% / 0% / 0% (60, 13 s) |
| 4 | 95% / 0% / 5% (77, 54 s) | 100% / 0% / 0% (60, 19 s) |
| 5 | 95% / 0% / 5% (76, 39 s) | 100% / 0% / 0% (60, 17 s) |
| 6 | 93% / 0% / 7% (71, 67 s) | 100% / 0% / 0% (60, 19 s) |
| 7 | 91% / 0% / 9% (64, 58 s) | 100% / 0% / 0% (60, 22 s) |
| 8 | 90% / 0% / 10% (52, 85 s) | 100% / 0% / 0% (60, 24 s) |
| 9 | 88% / 0% / 12% (33, 90 s) | 100% / 0% / 0% (61, 32 s) |
| 10 | 84% / 0% / 16% (25, 108 s) | 98% / 0% / 2% (61, 29 s) |
| 11 | 60% / 0% / 40% (15, 109 s) | 98% / 0% / 2% (60, 28 s) |
| 12 | 83% / 0% / 17% (6, 143 s) | 98% / 0% / 2% (59, 35 s) |
| 13 | 75% / 0% / 25% (4, 122 s) | 96% / 0% / 4% (57, 35 s) |
| 14 | 100% / 0% / 0% (2, 51 s) | 96% / 0% / 4% (51, 42 s) |
| 15 | 100% / 0% / 0% (1, 98 s) | 100% / 0% / 0% (46, 41 s) |
| 16 | - | 100% / 0% / 0% (43, 41 s) |
| 17 | - | 100% / 0% / 0% (38, 44 s) |
| 18 | - | 100% / 0% / 0% (35, 38 s) |
| 19 | - | 100% / 0% / 0% (32, 46 s) |
| 20 | - | 100% / 0% / 0% (25, 48 s) |
| 21 | - | 100% / 0% / 0% (18, 44 s) |
| 22 | - | 100% / 0% / 0% (11, 46 s) |
| 23 | - | 100% / 0% / 0% (6, 37 s) |
| 24 | - | 100% / 0% / 0% (4, 52 s) |
| 25 | - | 100% / 0% / 0% (4, 41 s) |
| 26 | - | 100% / 0% / 0% (1, 38 s) |

### Shopping List

| Level | MCI | Typical |
|---|---|---|
| 1 | 71% / 29% / 0% (178, 31 s) | 91% / 9% / 0% (90, 22 s) |
| 2 | 73% / 27% / 0% (209, 32 s) | 89% / 11% / 0% (106, 22 s) |
| 3 | 57% / 43% / 0% (305, 38 s) | 81% / 19% / 0% (134, 26 s) |
| 4 | 58% / 42% / 0% (495, 37 s) | 83% / 17% / 0% (225, 27 s) |
| 5 | 8% / 73% / 19% (354, 33 s) | 32% / 64% / 5% (717, 25 s) |
| 6 | 9% / 64% / 27% (11, 38 s) | 30% / 65% / 4% (385, 25 s) |
| 7 | - | 35% / 59% / 6% (141, 25 s) |
| 8 | - | 25% / 58% / 17% (24, 31 s) |
| 9 | - | 100% / 0% / 0% (1, 30 s) |

### Tiffin Time

| Level | MCI | Typical |
|---|---|---|
| 1 | 79% / 15% / 7% (151, 92 s) | 94% / 6% / 0% (104, 59 s) |
| 2 | 87% / 8% / 5% (136, 85 s) | 97% / 2% / 1% (108, 57 s) |
| 3 | 78% / 13% / 9% (126, 97 s) | 92% / 6% / 3% (118, 64 s) |
| 4 | 82% / 13% / 5% (102, 99 s) | 95% / 5% / 0% (120, 66 s) |
| 5 | 76% / 8% / 16% (51, 88 s) | 96% / 2% / 3% (115, 52 s) |
| 6 | 86% / 4% / 11% (28, 91 s) | 92% / 2% / 6% (98, 53 s) |
| 7 | 74% / 11% / 16% (19, 105 s) | 88% / 1% / 11% (90, 60 s) |
| 8 | 38% / 13% / 50% (8, 120 s) | 89% / 5% / 6% (63, 86 s) |
| 9 | 0% / 0% / 100% (1, 113 s) | 94% / 0% / 6% (47, 82 s) |
| 10 | - | 70% / 7% / 22% (27, 77 s) |
| 11 | - | 100% / 0% / 0% (6, 82 s) |

### Spot Focus

| Level | MCI | Typical |
|---|---|---|
| 1 | 98% / 2% / 0% (92, 11 s) | 100% / 0% / 0% (88, 7 s) |
| 2 | 99% / 0% / 1% (90, 14 s) | 100% / 0% / 0% (88, 10 s) |
| 3 | 100% / 0% / 0% (89, 16 s) | 100% / 0% / 0% (88, 11 s) |
| 4 | 99% / 1% / 0% (93, 19 s) | 100% / 0% / 0% (88, 13 s) |
| 5 | 98% / 1% / 1% (96, 22 s) | 100% / 0% / 0% (88, 14 s) |
| 6 | 98% / 1% / 1% (96, 22 s) | 100% / 0% / 0% (88, 14 s) |
| 7 | 98% / 2% / 0% (98, 21 s) | 100% / 0% / 0% (88, 13 s) |
| 8 | 98% / 2% / 0% (102, 26 s) | 100% / 0% / 0% (88, 15 s) |
| 9 | 94% / 4% / 2% (106, 30 s) | 100% / 0% / 0% (88, 18 s) |
| 10 | 98% / 2% / 0% (105, 33 s) | 100% / 0% / 0% (88, 20 s) |
| 11 | 94% / 6% / 1% (109, 41 s) | 100% / 0% / 0% (88, 23 s) |
| 12 | 90% / 10% / 0% (105, 43 s) | 100% / 0% / 0% (88, 25 s) |
| 13 | 99% / 1% / 0% (83, 32 s) | 100% / 0% / 0% (90, 20 s) |
| 14 | 95% / 5% / 0% (77, 38 s) | 99% / 0% / 1% (90, 23 s) |
| 15 | 93% / 7% / 0% (76, 41 s) | 100% / 0% / 0% (89, 25 s) |
| 16 | 94% / 4% / 1% (69, 49 s) | 99% / 1% / 0% (91, 29 s) |
| 17 | 88% / 10% / 1% (68, 66 s) | 99% / 1% / 0% (92, 38 s) |
| 18 | 79% / 19% / 2% (43, 69 s) | 99% / 1% / 0% (93, 43 s) |
| 19 | 86% / 10% / 5% (21, 74 s) | 98% / 2% / 0% (93, 48 s) |
| 20 | 75% / 8% / 17% (12, 78 s) | 100% / 0% / 0% (88, 53 s) |
| 21 | 100% / 0% / 0% (1, 58 s) | 97% / 2% / 1% (89, 57 s) |
| 22 | 100% / 0% / 0% (1, 62 s) | 100% / 0% / 0% (71, 62 s) |
| 23 | - | 95% / 3% / 3% (38, 65 s) |
| 24 | - | 96% / 4% / 0% (25, 62 s) |

### Station Master

| Level | MCI | Typical |
|---|---|---|
| 1 | 53% / 34% / 13% (327, 44 s) | 88% / 12% / 0% (100, 33 s) |
| 2 | 54% / 36% / 10% (220, 43 s) | 87% / 11% / 2% (107, 32 s) |
| 3 | 68% / 19% / 13% (100, 40 s) | 88% / 12% / 0% (111, 32 s) |
| 4 | 53% / 36% / 10% (77, 41 s) | 89% / 11% / 0% (114, 32 s) |
| 5 | 78% / 16% / 6% (32, 57 s) | 96% / 4% / 0% (106, 41 s) |
| 6 | 76% / 10% / 14% (21, 62 s) | 94% / 6% / 0% (109, 41 s) |
| 7 | 57% / 36% / 7% (14, 63 s) | 99% / 1% / 0% (92, 40 s) |
| 8 | 71% / 29% / 0% (7, 59 s) | 95% / 5% / 0% (93, 41 s) |
| 9 | 100% / 0% / 0% (1, 42 s) | 93% / 6% / 1% (72, 39 s) |
| 10 | 100% / 0% / 0% (1, 68 s) | 79% / 18% / 3% (71, 49 s) |
| 11 | 100% / 0% / 0% (1, 72 s) | 89% / 4% / 6% (47, 51 s) |
| 12 | 0% / 0% / 100% (1, 101 s) | 94% / 3% / 3% (32, 49 s) |
| 13 | - | 90% / 7% / 3% (29, 49 s) |
| 14 | - | 63% / 33% / 4% (24, 67 s) |
| 15 | - | 78% / 22% / 0% (9, 57 s) |
| 16 | - | 100% / 0% / 0% (2, 50 s) |

## 5. Sample sessions

One resident per profile, each category session in order: C clear, H hold, F fail, T second trip, X stopped at the cap.

- **Typical** (typical-0):
  - day 1, session 1: `C C H C C C H C C F C C H C H H C C H C H H F T`
  - day 1, session 2: `C C C C C C C C C C C C C C C C C C C C C C C`
  - day 1, session 3: `C C C C C C C C C C C C C C C`
  - day 2, session 1: `C C C C C C C H C C C C H H`
  - day 2, session 2: `C C C C C C F`
  - day 2, session 3: `C C C C C C C C C C C F C`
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

**Cleared** (0): none.

**New** (1): Clears or holds outside the target range, Baggage Sort, MCI.

| Category | Who | Ends on a clear | First clear at | Longest fail run | Rounds |
|---|---|---|---|---|---|
| Attention | MCI | 68% -> 81% | 13 s -> 14 s | 0.0 -> 0.0 | 17.0 -> 17.0 |
| Attention | Perfect bot | 100% -> 100% | 3 s -> 3 s | 0.0 -> 0.0 | 188.0 -> 188.0 |
| Attention | Typical | 93% -> 93% | 9 s -> 9 s | 0.0 -> 0.0 | 22.0 -> 22.0 |
| Attention | Weak bot | 0% -> 0% | 43 s -> 43 s | 0.0 -> 0.0 | 5.0 -> 5.0 |
| Planning | MCI | 57% -> 68% | 71 s -> 73 s | 1.0 -> 1.0 | 8.0 -> 8.0 |
| Planning | Perfect bot | 100% -> 100% | 4 s -> 4 s | 0.0 -> 0.0 | 162.0 -> 162.0 |
| Planning | Typical | 91% -> 91% | 50 s -> 50 s | 0.0 -> 0.0 | 10.0 -> 11.0 |
| Planning | Weak bot | 20% -> 60% | 39 s -> 39 s | 1.0 -> 1.0 | 7.0 -> 8.0 |
| Memory | MCI | 27% -> 37% | 40 s -> 40 s | 1.0 -> 1.0 | 15.0 -> 16.0 |
| Memory | Perfect bot | 100% -> 100% | 4 s -> 4 s | 0.0 -> 0.0 | 73.0 -> 73.0 |
| Memory | Typical | 40% -> 57% | 29 s -> 30 s | 1.0 -> 0.0 | 21.0 -> 21.0 |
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
