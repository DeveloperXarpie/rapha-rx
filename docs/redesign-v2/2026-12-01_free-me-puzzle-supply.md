# Free Me: How Many Puzzles Are Possible

**Date**: 2026-12-01
**Content Type**: Analysis
**Measured**: 2026-11-30, against v1.45.0 (uncommitted)
**Status**: analysis only; nothing is built and the owner questions in section 7 are open

## 1. Short answer

- The rules allow roughly 46 million 6x6 block sets, so supply is not the limit for most of the ladder.
- Counted strictly (new solution and clearly different look), about 15,900 puzzles were found across all board sizes and move counts.
- The real limit is the easy end: a 2-move 4x4 has only 21 different solutions.
- Ten puzzles ship today.
- Suggested bank: 30 levels x 40 puzzles = 1,200, made by an offline generator.

## 2. What was counted

| Rule | Value used |
|---|---|
| Exit | Right side only |
| Fish | 1x2, in the exit row, with no other sideways block in that row |
| Blocks | 1-3 cells long, at most 12 |
| Fullness | 40-80% of cells |
| Single-cell blocks | 0-3 on 4x4, 0-1 on 5x5, none on 6x6 |
| A move | One slide of any distance, as in the game |
| Must move | At least 2 blocks in the solution found, except in 2-move puzzles |
| Mirrors | A top-to-bottom mirror is not a new puzzle |

A **block set** is a set of blocks in fixed rows and columns whose arrangements can all be reached from one another by sliding.
One set can supply a puzzle at every move count up to its hardest arrangement.

A puzzle is **clearly different** when its solution is new and at least a third of its cells differ from every other kept puzzle of the same board size and move count.

## 3. Block sets

| Board | Block sets | How counted |
|---|---|---|
| 4x4 | 3,193 | Exact |
| 5x5, no single-cell block | 103,656 | Exact |
| 5x5, one single-cell block | about 233,000 | Estimated from a random sample |
| 6x6 | about 46 million | Estimated from a random sample |

The 6x6 sample drew 497 million random block combinations in 3 minutes and found 890,993 block sets.
906 combinations were skipped for having more than 60,000 arrangements.

Block sets able to give a puzzle of each length on 6x6 (estimates):

| Moves | Sets | Moves | Sets |
|---|---|---|---|
| 5 | 19.2 million | 12 | 1.2 million |
| 6 | 13.7 million | 13 | 817,000 |
| 7 | 9.5 million | 14 | 554,000 |
| 8 | 6.5 million | 15 | 384,000 |
| 9 | 4.3 million | 16 | 268,000 |
| 10 | 2.9 million | 18 | 136,000 |
| 11 | 1.9 million | 20 | 71,000 |

These totals are inflated: adding an idle block makes a new set with the same answer.

## 4. Clearly different puzzles

These also require at most 5,000 reachable arrangements, so that the live hint stays quick.

| Moves | 4x4 (all sets read) | 5x5 (4,000 boards read) | 6x6 (4,000 boards read) |
|---|---|---|---|
| 2 | 21 | 67 | - |
| 3 | 110 | 295 | - |
| 4 | 142 | 396 | - |
| 5 | 122 | 444 | 1,328 |
| 6 | - | 424 | 1,288 |
| 7 | - | 409 | 1,280 |
| 8 | - | 384 | 1,241 |
| 9 | - | 345 | 1,170 |
| 10 | - | - | 1,183 |
| 11 | - | - | 1,122 |
| 12 | - | - | 1,095 |
| 13 | - | - | 1,069 |
| 14 | - | - | 1,046 |
| 15 | - | - | 1,001 |
| **Total** | **395** | **2,697 for 3-9 moves** | **12,823** |

- A dash means not counted in this table, not that none exist.
- The 5x5 and 6x6 figures come from samples, so reading more boards would find more.
- Puzzles were compared only within one board size and move count. The same block set can appear at several move counts, so 15,915 is not a count of unrelated block sets.
- Which puzzles are kept depends on the order they are read, so a rerun would give slightly different figures.

## 5. What this settles

- **14-16 moves**, unverified in `DIFFICULTY_RULES.md` 3.6: supply is ample. Over 1,000 clearly different 6x6 puzzles were found at both 14 and 15. For 16, only the block-set estimate (268,000) exists.
- **"A few dozen" 4x4 puzzles** (`2026-10-16_level-capacity-by-game.md`): the count is higher, 395 clearly different at 2-5 moves, but a 2-move 4x4 has only 21 solutions.
- **Easy levels repeat first**, because every resident starts each day at level 1.
- **Art**: the 15 block images cover every shape. There is one background, so new art adds freshness but no new puzzles.
- **Other exit sides** are the same puzzles turned around.

### Checks

- The game's own `solver.ts` gave the same fewest-move count on every board checked: all 8,874 board and move-count pairs on 4x4, 27,852 on 5x5 (2-15 moves) and 4,800 on 6x6 (2-13 moves).
- It also agreed on every board solved for the section 4 counts, including 6x6 at 14 and 15 moves.
- Solving a kept puzzle from its start took at most 271 ms on the development PC. Hints run from the current position and on tablets, and neither was timed.

### Not checked

- Whether the puzzles feel different, or suitably hard, to a person.
- The "third of the cells" test is a chosen threshold, not a measured one.
- A solution is the one the solver found. A puzzle may have other equally short ones.

## 6. Most efficient way to make them

An offline generator that saves a checked puzzle bank into the app:

1. Pick a block set and work backwards from its solved positions, which labels every arrangement with its exact fewest moves.
2. Keep puzzles that fit the rules, then drop repeated solutions and look-alikes.
3. Grade by moves, depth, blocks that must move and fullness. Skip any with a slow hint.
4. Have the tests re-check every saved puzzle, as they do now.

Not recommended: hand-making them (slow), or generating them live on tablets (harder to check, and research needs fixed puzzles).

**Bank size**: 30 x 40 = 1,200 puzzles, estimated at 70-100 KB before compression.
The spec asks for 8-10 per level.
Levels 1-3 should have as many as possible.
A saved record of puzzles each resident has played should replace the last-four memory, which a reload clears.

## 7. Conflicts and open questions

Conflicts:

1. Two levels per move count would make level 2 a 2-move level, but from level 2 at least two blocks must move, which takes at least 3 moves with the fish's own.
2. `reef-05`, `reef-07` and `reef-08` use single-cell blocks on 6x6, which the rules forbid.
3. The splash art says "Attention and Focus", but the game is scored on Planning and Problem-solving.

Questions for the owner:

| # | Question | Recommendation |
|---|---|---|
| 1 | Can levels 1-3 mix 4x4 and 5x5 boards? It changes the rule that a level has one board size. | Yes |
| 2 | Should level 2 move up to 3 moves, leaving only level 1 at 2? | Yes |
