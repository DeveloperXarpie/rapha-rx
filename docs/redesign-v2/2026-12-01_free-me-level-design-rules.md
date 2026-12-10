# Free Me: Level Design Rules

**Date**: 2026-12-01
**Content Type**: Design rules
**Status**: approved by the owner 2026-12-01; built in v1.46.0, not yet play-tested
**Game**: Free Me (`clear-the-way`), Planning
**Builds on**: `DIFFICULTY_RULES.md` section 3.6 and `2026-12-01_free-me-puzzle-supply.md`
**Art**: `assets-src/FreeMe_Assets_01` (six board and box pairs)

Tags: **[Owner]** was decided by the owner, **[Rule]** is already in DIFFICULTY_RULES (some rules there are still proposals), **[Measured]** was counted, and **[Call]** is a proposal made in this document.

## 1. Intent

Residents return to this game every day and should not be replaying remembered boards.
Levels should look different and play differently, while difficulty climbs steadily.

**Goals**

- Six art styles, one for each group of five levels. [Owner]
- Exits on any side. [Owner]
- Puzzles that ask for different kinds of thinking, not just more moves. [Owner, as "feel unique"]
- A reasonable, checkable difficulty climb. [Owner]
- Puzzle and ladder rules that a script can test.

**Non-goals**

- Different characters. The fish is the only one. [Owner]
- New mechanics, timers or move limits.
- Boards larger than 6x6. [Rule]

**This has failed if** a style makes a board harder to read, two levels differ only in colour, or a resident meets the same puzzle before finishing that level's pool.

## 2. Approaches considered

| Approach | Trade-off |
|---|---|
| **A. One style per group of levels (picked)** [Owner] | A sense of travel and arrival. Style is tied to level, and early styles are seen most. |
| B. Style rotates every round | Most visual variety each day, with no link to difficulty. No sense of progress. |
| C. Style and exit fixed per puzzle | Most hand-composed, but repeats are easy to spot and art changes mean redoing puzzles. |

**What choosing A means.** Every resident starts each day at level 1 [Rule], so the first style is seen daily and the last appears only after at least 25 clears in one day.
The first group therefore gets very clear art, and the early pools carry most of the freshness.
Because style moves with level, results cannot fully separate the effect of art from difficulty; section 7 keeps that effect small.

## 3. The ladder

30 levels, 40 puzzles each, 1,200 in all. The last five columns say how many of the 40 use each puzzle style (section 5).

| Level | Art style | Fewest moves | Boards | Clear | Chain | Return | Halfway | Back up |
|---|---|---|---|---|---|---|---|---|
| 1 | Stone Grid | 2 | 15 of 4x4, 25 of 5x5 | 40 | 0 | 0 | 0 | 0 |
| 2 | Stone Grid | 3 | 20 of 4x4, 20 of 5x5 | 16 | 24 | 0 | 0 | 0 |
| 3 | Stone Grid | 3 | 20 of 4x4, 20 of 5x5 | 12 | 28 | 0 | 0 | 0 |
| 4 | Stone Grid | 4 | 5x5 | 4 | 28 | 8 | 0 | 0 |
| 5 | Stone Grid | 4 | 5x5 | 4 | 28 | 8 | 0 | 0 |
| 6 | Toy Puzzle | 4 | 5x5 | 4 | 28 | 8 | 0 | 0 |
| 7 | Toy Puzzle | 5 | 5x5 | 0 | 28 | 12 | 0 | 0 |
| 8 | Toy Puzzle | 5 | 5x5 | 0 | 28 | 12 | 0 | 0 |
| 9 | Toy Puzzle | 6 | 5x5 | 0 | 22 | 10 | 8 | 0 |
| 10 | Toy Puzzle | 6 | 5x5 | 0 | 22 | 10 | 8 | 0 |
| 11 | Enchanted Castle | 6 | 6x6 | 0 | 26 | 8 | 6 | 0 |
| 12 | Enchanted Castle | 7 | 6x6 | 0 | 20 | 8 | 8 | 4 |
| 13 | Enchanted Castle | 7 | 6x6 | 0 | 20 | 8 | 8 | 4 |
| 14 | Enchanted Castle | 8 | 6x6 | 0 | 16 | 10 | 9 | 5 |
| 15 | Enchanted Castle | 8 | 6x6 | 0 | 16 | 10 | 9 | 5 |
| 16 | Watercolour Arch | 8 | 6x6 | 0 | 16 | 10 | 9 | 5 |
| 17 | Watercolour Arch | 9 | 6x6 | 0 | 12 | 11 | 11 | 6 |
| 18 | Watercolour Arch | 9 | 6x6 | 0 | 12 | 11 | 11 | 6 |
| 19 | Watercolour Arch | 10 | 6x6 | 0 | 8 | 12 | 12 | 8 |
| 20 | Watercolour Arch | 10 | 6x6 | 0 | 8 | 12 | 12 | 8 |
| 21 | Wreck | 10 | 6x6 | 0 | 8 | 12 | 12 | 8 |
| 22 | Wreck | 11 | 6x6 | 0 | 4 | 13 | 13 | 10 |
| 23 | Wreck | 12 | 6x6 | 0 | 0 | 14 | 14 | 12 |
| 24 | Wreck | 12 | 6x6 | 0 | 0 | 14 | 14 | 12 |
| 25 | Wreck | 13 | 6x6 | 0 | 0 | 13 | 14 | 13 |
| 26 | Neon Reef | 13 | 6x6 | 0 | 0 | 13 | 14 | 13 |
| 27 | Neon Reef | 14 | 6x6 | 0 | 0 | 12 | 14 | 14 |
| 28 | Neon Reef | 14 | 6x6 | 0 | 0 | 12 | 14 | 14 |
| 29 | Neon Reef | 15 | 6x6 | 0 | 0 | 10 | 15 | 15 |
| 30 | Neon Reef | 16 | 6x6 | 0 | 0 | 10 | 15 | 15 |

### Why this curve

- Moves never fall, and never rise by more than one. [Rule]
- **A new art style never arrives with a harder move count.** Levels 6, 11, 16, 21 and 26 hold the previous level's value. [Call]
- 6x6 arrives at level 11, also on a hold. [Rule]
- Only level 1 has 2 moves; level 2 has 3. Levels 1-3 mix 4x4 and 5x5. [Owner]
- From level 22 the climb is faster, because one more move is a smaller share of a long puzzle. [Call]

## 4. Difficulty rules

### Must hold for every puzzle

| Rule | Value |
|---|---|
| Fewest moves | Exactly the level's value, confirmed by the game's own solver |
| Blocks | 1-3 cells long, at most 12 |
| Fullness | 40-80% of cells |
| Single-cell blocks | At most 3 on 4x4, 1 on 5x5, none on 6x6 |
| Must move | At least 2 blocks from level 2 up, besides the fish |
| Fish lane | No other block that slides along the fish's own lane |
| Solver size | At most 5,000 reachable arrangements, to keep the live hint quick |

### Must hold for every level

- All 40 share one move count.
- Within the same move count and board size, the median number of blocks and the median fullness never fall from one level to the next. [Call]
- The puzzle style counts match section 3 exactly.
- No puzzle belongs to two levels.

### Changed from DIFFICULTY_RULES 3.6

| Old rule | New rule | Why |
|---|---|---|
| All puzzles in a level share a board size | Levels 1-3 mix 4x4 and 5x5 | [Owner] |
| About two levels per move count, starting at 2 | Level 2 is 3 moves | [Owner] |
| Other exits only in the last third | All four sides from level 1 | [Owner] asked for any side; "from level 1" is a [Call] |
| Depth within a level differs by at most 1 | Replaced by the puzzle style counts | Depth (moves before the fish first moves) ranged from 0 to 15 at 16 moves [Measured], because halfway and back-up puzzles can move the fish early |

### Clear and fail

Unchanged [Rule]: a clear is solved with no hint and no restart; a hint, a restart or leaving is a fail. There is no move limit.
Since v1.55.1 [Owner, 2026-12-10, QC 2]: leaving a puzzle with no move made counts for nothing; it moves neither the level nor the fail streak.
The fish's final automatic swim still counts as a move, as today.

**Hint unlock** [Call, from the 3x to 1.5x range suggested in DIFFICULTY_RULES]: after this many times the fewest moves, rounded up. It is 2x everywhere today.

| Levels | 1-5 | 6-10 | 11-15 | 16-20 | 21-25 | 26-30 |
|---|---|---|---|---|---|---|
| Ratio | 3 | 2.5 | 2 | 2 | 1.75 | 1.5 |

## 5. Puzzle styles: what makes levels feel different

A puzzle's style is decided by its **shortest solutions**. Use the first row that matches, top to bottom.

| Style | Test | What it asks | First level |
|---|---|---|---|
| **Back up** | The fish moves away from the exit | Give up ground to gain it | 12 |
| **Halfway** | The fish moves more than once, never backward | Advance, clear more, finish | 9 |
| **Return** | Some block moves more than once | Use a block, then use it again | 4 |
| **Chain** | A block outside the fish's path must move | To move A, first move B | 2 |
| **Clear** | Only blocks in the fish's path move | See what is in the way | 1 |

- **Every** shortest solution must give the same style. Otherwise the puzzle is rejected, since a resident could solve it without meeting its idea.
- After level 1, a new style starts at a minority of its level, except Chain, which is the main style from level 2.
- **Tight** is an extra tag, not a style: at most three pieces, fish included, can move at the start. Levels 16 and up hold at least 10 tight puzzles of the 40. [Call]

### Is there enough? [Measured 2026-12-01]

Clearly different puzzles found, by style. "Read" is the number of candidates examined.
Reading more should find more, except on 4x4, where every candidate was read.

| Board | Moves | Read | Clear | Chain | Return | Halfway | Back up | Rejected as mixed |
|---|---|---|---|---|---|---|---|---|
| 4x4 | 2 | 3,193 | 21 | 0 | 0 | 0 | 0 | 0 |
| 4x4 | 3 | 2,038 | 16 | 66 | 1 | 0 | 0 | 4 |
| 5x5 | 2 | 1,500 | 64 | 0 | 0 | 0 | 0 | 0 |
| 5x5 | 3 | 1,500 | 59 | 130 | 0 | 0 | 0 | 11 |
| 5x5 | 4 | 1,500 | 15 | 238 | 27 | 0 | 0 | 12 |
| 5x5 | 5 | 1,500 | 0 | 206 | 30 | 13 | 10 | 22 |
| 5x5 | 6 | 1,500 | 0 | 129 | 63 | 27 | 24 | 24 |
| 6x6 | 6 | 1,000 | 0 | 482 | 32 | 61 | 14 | 7 |
| 6x6 | 7 | 1,000 | 0 | 354 | 56 | 96 | 35 | 10 |
| 6x6 | 8 | 1,000 | 0 | 280 | 81 | 126 | 51 | 11 |
| 6x6 | 9 | 1,000 | 0 | 168 | 128 | 172 | 80 | 11 |
| 6x6 | 10 | 1,000 | 0 | 100 | 145 | 200 | 105 | 5 |
| 6x6 | 11 | 1,000 | 0 | 43 | 161 | 209 | 116 | 2 |
| 6x6 | 12 | 1,000 | 0 | 8 | 147 | 205 | 157 | 6 |
| 6x6 | 13 | 1,000 | 0 | 0 | 141 | 209 | 166 | 4 |
| 6x6 | 14 | 1,000 | 0 | 0 | 112 | 198 | 204 | 0 |
| 6x6 | 15 | 1,000 | 0 | 0 | 96 | 184 | 226 | 0 |
| 6x6 | 16 | 1,000 | 0 | 0 | 79 | 197 | 233 | 1 |

- **16 moves is confirmed**, where the supply analysis only had an estimate.
- Style follows length: no Clear puzzle was found at 5 or more moves, and no Chain at 13 or more. The section 3 mix follows this.
- Thin spots: Clear at 4 moves (15 found, 12 needed), Return at 4 moves (27 found, 24 needed) and Return at 5 moves (30 found, 24 needed). The generator should read more candidates there.
- Limits: at most 200 shortest solutions were compared per puzzle, the larger boards were sampled, the cross-level rule in section 8 was not applied, and nobody has play-tested the styles.

## 6. Exits

- All four sides, from level 1. [Owner / Call, as above]
- Each puzzle is stored once with a right-hand exit. The app turns it when the round starts, and may mirror it. Turning changes neither the moves nor the style, so a turned puzzle is not a new puzzle and cannot count toward the 40.
- Sides are dealt from a shuffled set of four, so each appears once per four rounds, and never the same side twice running. [Call]
- A board keeps its orientation through a restart. The side is logged with the round.
- The exit must be visible before the first move: a gap in the frame, the arrow outside it pointing out, and the glow.
- **Fish:** stays upright for every exit; left is a mirror image. For up and down exits it is fitted inside its two-cell space, which must be confirmed readable on a phone. If it is too small, fall back to turning it, as the code does today. [Call]
- **Code to change:** the exit arrow is placed for the right side only. The rules, frame, gap and escape have code for all four sides, but every shipped puzzle exits right, so the others still need checking on screen.

## 7. Art styles

### Order

| Group | Levels | Style | Painted exit | Why here [Call] |
|---|---|---|---|---|
| 1 | 1-5 | Stone Grid | Bottom | Seen most; sandstone on teal is very clear, and nearest to today's game |
| 2 | 6-10 | Toy Puzzle | Right | Strong cream and blue block edges |
| 3 | 11-15 | Enchanted Castle | Top | Looks lowest in contrast, so kept off the longest puzzles |
| 4 | 16-20 | Watercolour Arch | Top | Pale blocks on dark |
| 5 | 21-25 | Wreck | Bottom | Dark blocks on pale aqua |
| 6 | 26-30 | Neon Reef | Left | The longest puzzles get very clear art, and a reward for reaching it |

Contrast here is judged by eye. The finished pictures must be measured (below), and the order revisited if they disagree.
A style's painted exit does not limit which sides it uses.
Today's reef is retired. [Call]

### What every style must supply

| Part | Requirement |
|---|---|
| Background | The scene, with the painted board removed |
| Frame | One rail per axis and corner pieces, rebuilt for any board size and exit |
| Exit | A gap and arrow, usable on all four sides |
| Floor | One square cell that tiles with visible grid lines. The painted 5x6 grid is not used |
| Blocks | All five shapes: one cell, and two and three cells across and down. At least 2 pictures per shape |
| Fish | One shared fish picture, the same size in all six styles |

The sheets do not supply every shape (there is no single-cell block, for example), so missing ones are made by cutting and turning existing blocks, as the current reef art was.
Where a style has only one usable source for a shape, the second picture may be a mirrored one.

### Readability rules

- Block edge against floor, and fish against floor: at least 3:1 contrast, measured on the finished pictures. Add an outline if a style fails.
- Two touching blocks must read as two objects at 41 px per cell.
- Orange frames, as in Wreck, must be checked beside the orange fish.
- Glow stays inside the block's own cells.
- Decoration never looks like an arrow or an exit. Nothing decorative moves during play.
- Colour carries no meaning, so nothing is lost to a colour-blind resident.
- Sounds and timing are the same in all six.

### Cleanup list

| Style | Fix |
|---|---|
| Stone Grid | Ragged block edges with coloured fringes; white patch by the fish |
| Toy Puzzle | Smudges on some block edges |
| Enchanted Castle | Red smudge on the first block; check contrast |
| Watercolour Arch | Fish-shaped plate instead of a fish: not used |
| Wreck | Fish-shaped plate instead of a fish: not used; faint grid lines need strengthening |
| Neon Reef | Glow around blocks trimmed; board file is named `.png.png` |

- **Size:** the originals (26 MB) were moved from `public/` to `assets-src/` on 2026-12-01, so they do not ship.
- **Measured on the cut pictures:** Stone Grid, Enchanted Castle, Watercolour Arch and Wreck fell under 3:1 against their floors and were given an outline. All six now pass, at 237-338 KB each.
- Keep all six styles available offline. Target under 1 MB per style. [Call]
- **Fish likeness:** it closely resembles Pixar's Nemo. It needs a check before release, and a redraw if in doubt.

## 8. Uniqueness

Within the same board size and move count, across all levels, two puzzles count as different only if **both** hold:

1. No shortest solution is shared, counting a mirrored solution as the same.
2. At least a third of the cells differ, also against the mirror image.

Across different sizes or move counts, two puzzles must not come from the same block set. [Call; new, and not covered by the counts in section 5]

**In play**

- The app saves which puzzles each resident has played, replacing the last-four memory that a reload clears.
- A level gives every unplayed puzzle before repeating, then starts again with the longest-unseen.
- No two rounds in a row use the same puzzle style where unplayed puzzles of another style remain. [Call]
- A Replay after a fail gives a different puzzle from the same level, or from the level below if the fail moved the resident down. [Call]

## 9. How levels are made

1. An offline generator works backward from solved boards, so every arrangement's fewest moves is known.
2. Keep those that pass section 4, label the style (section 5), and drop look-alikes (section 8).
3. Fill each level to its section 3 counts. A shortfall is reported, never filled with a near match.
4. Tests re-check every saved puzzle with the game's own solver: moves, style, uniqueness, block rules, level counts and the ladder curve.
5. Any change to the bank or ladder raises `LADDER_VERSION`.

Today's ten puzzles are not carried over. [Call] Three of them use single-cell blocks on 6x6, which the rules forbid.

## 10. Checks before release

- Every style at each board size it uses, with all four exits, on a 360 px phone and a tablet.
- Contrast measured for all six styles.
- Hint time on a real tablet, including from mid-game positions. Only starting positions on the development PC have been timed.
- Play-test levels 1, 6, 11, 16, 21 and 26, where styles begin. Watch for residents pausing to find the exit.
- The splash art says "Attention and Focus", but the game is scored on Planning and Problem-solving.

## 11. Left to the builder

File layout, the bank's storage format, how the board is turned in code, how the art is cut, and the saved-history format.

## 12. For the owner to confirm

| # | Proposal | Section |
|---|---|---|
| 1 | Order of the six styles | 7 |
| 2 | Puzzle style counts per level | 3, 5 |
| 3 | All four exits from level 1, dealt evenly | 6 |
| 4 | Fish stays upright on up and down exits | 6 |
| 5 | Hint unlock ratios | 4 |
| 6 | A Replay gives a different puzzle | 8 |
| 7 | Research accepts that art style and difficulty move together | 2 |
