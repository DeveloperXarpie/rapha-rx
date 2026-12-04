# Resident simulator: first findings

**Date**: 2026-12-04
**Content Type**: Analysis (for the owner's balance decisions before the pilot)
**Runs** (all seed 1, app 1.49.0, ladder 0.5):

| Run | Folder | What it is |
|---|---|---|
| Baseline | `docs/sim/2026-12-04_baseline/` | Today's app: up 1 per clear, down after 2 fails, level 1 every day. 30 residents per profile, 5 days. Includes the tiredness check, the sensitivity sweep and `pilot-predictions.md` |
| Two-up with warm-up | `docs/sim/2026-12-04_two-up-warm/` | Up after 2 clears in a row, down after 1 fail, climb on every clear until the day's first non-clear. Compared with the baseline |
| Two-up with warm-up and carry-over | `docs/sim/2026-12-04_two-up-warm-carry/` | As above, each day starting at yesterday's last level minus 2. Compared with the baseline |
| Same, 15 days | `docs/sim/2026-12-04_two-up-warm-carry-15d/` | Where residents settle once they have had time to climb |

## Read this first

The residents are invented: Typical and MCI profiles whose every trait is an assumption (`src/lib/sim/profiles.ts`).
Findings marked **structural** come from the rules and fixed timings, and hold whatever real residents are like.
Findings marked **assumption** are hypotheses for the pilot to test.
The pilot predictions are in `docs/sim/2026-12-04_baseline/pilot-predictions.md`, with blank columns for the pilot's numbers.

## Findings

### 1. Restarting at level 1 every day keeps residents below their limit (structural)

Every session starts with a climb.
In the baseline, most category sessions are spent climbing at levels the resident can do:

| Who | Clears or holds, by game (baseline, 5 days) |
|---|---|
| Typical | 91-100% in every game |
| MCI | 82-99% in every game |

The proposed target is 70-85%. These numbers depend on the assumed residents, but the cause is structural: it matches the rules analysis (`docs/sim/2026-12-04_movement-rules-analysis.md`).

### 2. Most of some ladders is never played (structural)

Even the perfect bot, playing instantly, reaches only this much of each ladder in a day under the daily reset:

| Game | Ladder reached by the perfect bot | Why |
|---|---|---|
| Baggage Sort | 29% (level 8 of 28) | Rounds take about 92 s of belt time, so about 7 fit in 10 minutes |
| Tiffin Time | 73% | Guests arrive on a clock |
| Station Master | 88% | Fixed study and train timings |

Starting at yesterday's level minus 2 raises Baggage Sort to 64% and opens the other two fully.

### 3. Changing the up/down rule alone does little in a week (assumption)

Residents rarely reach their limit in five days, so the rule that applies at the limit seldom comes into play.
The two-up rule with warm-up moved the clearest numbers like this:

| Session | Today's rule | Two-up with warm-up |
|---|---|---|
| Attention, MCI: ends on a clear | 73% | 79% |
| Planning, MCI: ends on a clear | 56% | 74% |
| Memory, MCI: visible level drops per session | 0.3 | 0.9 |

It also shows more level drops, because one fail now steps down.

### 4. With carry-over, after 15 days, some games settle and some run out (assumption)

| Game | Typical | MCI |
|---|---|---|
| Baggage Sort | settles, 83% clears or holds, level about 9 | settles, 83%, level about 5 |
| Tiffin Time | settles, 90%, level about 16 | settles, 83%, level about 6 |
| Free Me | **tops out**: whole ladder, 95% | settles, 84%, level about 11 |
| Spot Focus | **tops out**: whole ladder, 99% | **tops out**: whole ladder, 96% |
| Station Master | 95%, level about 16 | 87%, level about 7 |
| Shopping List | **stalls**: 41% clears, 95% clears or holds, level about 7 | **stalls**: 42% clears, level about 5 |

Spot Focus's ladder, and Free Me's for Typical residents, may be too short or too gentle at the top.
The pilot should check this before anyone changes those ladders: the assumed search and planning skills drive it.

### 5. Shopping List stalls on holds (structural mechanism, assumption-sized)

Shopping List rounds are mostly holds once look-alike packaging starts at level 5: a hold neither moves the level up nor counts as a fail.
Residents sit at levels 5 to 11 with few clears.
Memory is the category whose sessions end on a clear least often: 33% of MCI sessions and 51% of Typical sessions (baseline).

### 6. The idle rule takes time from games where residents think or wait (assumption)

Seconds removed by the 30-second no-touch rule, as a share of board time (baseline):
- Free Me, MCI: 7%
- Spot Focus, MCI: 6%
- Tiffin Time: 3-5% overall, and 8-9% at level 1, while food cooks

The launch report already named Free Me and Spot Focus as games with no study phase.
This is the first estimate of the cost, and the round data's `idle_seconds` will measure it for real.

### 7. Tiredness matters most for MCI residents in Tiffin Time (assumption)

Planning comes last in the day.
With tiredness switched off, MCI residents clear 81% of Tiffin rounds instead of 77%, and rounds take 82 s instead of 96 s.
Free Me changes less.

### 8. Rounds are short, so sessions have many rounds

The median round takes 21-103 s, so a 10-minute session holds 7 rounds (Baggage Sort) to 22 (Spot Focus).
The proposed 60-180 s target flags the short games, but short rounds are not obviously a problem: more rounds means more chances to clear.
**Owner decision**: keep or drop the round-time target.

## What the sensitivity sweep says

Scaling each trait by 0.7 and 1.3 (baseline, section "Sensitivity" of its report):
- **Change flags:** reaction and tap speed, memory fade and look-alike confusion.
- **Change none:** search speed, patience, study pace and pauses.

So the most valuable things to measure in the pilot are:
- how fast residents notice and tap;
- how much they forget over a few seconds;
- how often they confuse look-alikes.

## Decisions for the owner

1. **Start level**: carry over from yesterday (for example minus 2) instead of level 1 every day. This is the biggest lever in every run.
2. **Movement rule**: up after 2 clears in a row, down after 1 fail, with a daily warm-up. It helps most once residents reach their limit, which needs decision 1.
3. **Shopping List**: decide whether a hold should count toward moving up, or reshape the look-alike steps, so residents do not stall.
4. **Targets**: confirm the 70-85% clears-or-holds band, and whether the round-time target stays.
5. **Wait for the pilot** before changing the Spot Focus and Free Me ladders.

All of these would be app changes, made later on purpose. The simulator itself changed nothing in the app.
