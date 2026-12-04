# Resident simulator: first findings

**Date**: 2026-12-04
**Content Type**: Analysis (for the owner's balance decisions before the pilot)
**Runs**: all seed 1, app 1.49.1, ladder 0.5. Each number below is read from the run's `summary.json`, `report.md` or `rounds.csv`.

| Run | Folder | What it is |
|---|---|---|
| Baseline | `docs/sim/2026-12-04_baseline/` | Today's app: up 1 per clear, down after 2 fails, level 1 every day. 30 residents per profile, 5 days. Includes the tiredness check, the sensitivity sweep and `pilot-predictions.md` |
| Two-up with warm-up | `docs/sim/2026-12-04_two-up-warm/` | Up after 2 clears in a row, down after 1 fail, and on each day's first rounds up on every clear until the first round that is not a clear. Compared with the baseline |
| Two-up, warm-up, carry-over | `docs/sim/2026-12-04_two-up-warm-carry/` | As above, each day starting at yesterday's last level minus 2. Compared with the baseline |
| Same, 15 days | `docs/sim/2026-12-04_two-up-warm-carry-15d/` | 20 residents per profile: where residents settle once they have had time to climb |

## Read this first

The residents are invented: Typical and MCI profiles whose every trait is an assumption (`src/lib/sim/profiles.ts`).
Findings marked **structural** come from the rules and fixed timings, and the perfect bot shows them too: they hold whatever real residents are like.
Findings marked **assumption** depend on the invented residents and are hypotheses for the pilot to test.

Runs of different variants use the same dice for the same resident, round and game ("common random numbers").
A difference between two runs therefore comes from the variant, not from luck.
Each profile still contributes only about 150 sessions per category, so a change of a few points is small.

The pilot predictions are in `docs/sim/2026-12-04_baseline/pilot-predictions.md`, with blank columns for the pilot's numbers.

## Findings

### 1. Where residents play, most games are easy for them (assumption)

Clears or holds as a share of rounds (the proposed target is 70-85%):

| Run | Typical | MCI |
|---|---|---|
| Baseline, 5 days | 94-100% in every game | 79-99% |
| Two-up, warm-up, carry-over, 15 days | 84-99% | 84-95% |

Three causes show up in the runs:
- Each day starts low:
  - In the baseline every day starts at level 1, so each session begins with a climb.
  - The mechanism is structural (see the rules analysis, `docs/sim/2026-12-04_movement-rules-analysis.md`); how much it matters depends on the residents.
- Holds count as success in the band:
  - Shopping List and Station Master are hold-heavy for these residents.
  - Example: Typical Shopping List clears 42% but clears or holds 94% (baseline).
- Two ladders run out:
  - In the 15-day run, Typical residents reach the top of Spot Focus and Free Me (finding 4).

### 2. Under the daily reset, much of three ladders is never played (structural)

The perfect bot plays instantly, yet in the baseline its highest level reached is:

| Game | Highest level the perfect bot reaches in a day (baseline) |
|---|---|
| Baggage Sort | level 8 of 28 (29%); it plays up to level 7. A round lasts about 92 s on the belt, so about 7 rounds fit in 10 minutes |
| Tiffin Time | level 20 of 30 (67%) |
| Station Master | level 21 of 24 (88%) |

Starting each day at yesterday's level minus 2:
- After 5 days: Station Master is fully reachable and Baggage Sort reaches 46%.
- After 15 days: every ladder is reachable.

### 3. The two-up rule makes sessions end better, and adds visible level drops (assumption)

Two-up with warm-up against the baseline, same residents and dice:

| Session | Baseline | Two-up with warm-up |
|---|---|---|
| Attention, MCI: ends on a clear | 68% | 81% |
| Planning, MCI: ends on a clear | 57% | 68% |
| Memory, MCI: ends on a clear | 27% | 37% |
| Memory, MCI: visible level drops per session | 0.23 | 0.80 |
| Planning, MCI: visible level drops per session | 0.05 | 0.57 |

Under the baseline, a resident steps down only after two fails in a row. Under two-up, one fail steps down, so residents see more drops.
Whether a drop feels worse than a fail is a question for the pilot's staff notes.

### 4. With carry-over, some games settle, some run out, one stalls (assumption)

Two-up, warm-up, carry-over, after 15 days:

| Game | Typical | MCI |
|---|---|---|
| Baggage Sort | settles: 84% clears or holds, daily peak about level 9 | settles: 84%, about level 5 |
| Tiffin Time | settles: 89%, about level 15 | settles: 84%, about level 6 |
| Station Master | 94%, about level 16 | 87%, about level 5 |
| Free Me | **runs out**: 96%, whole ladder reached | settles: 84%, about level 12 |
| Spot Focus | **runs out**: 99%, whole ladder reached | **runs out**: 95%, whole ladder reached |
| Shopping List | **stalls**: 40% clears, 96% clears or holds, about level 7 | **stalls**: 42% clears, 93%, about level 5 |

Spot Focus's ladder, and Free Me's for Typical residents, may be too short or too gentle at the top.
The assumed search speed and planning skill drive this, so the pilot should check it before anyone changes those ladders.

### 5. Shopping List stalls on holds

The mechanism is structural:
- From level 5 the shelf has look-alike packaging.
- Most rounds then end as a hold, which neither moves the level up nor counts as a fail.

How often it happens is an assumption.
Memory sessions end on a clear least often of the three categories: 40% for Typical and 27% for MCI in the baseline.

### 6. The idle rule takes time where residents think or wait (assumption)

Seconds the 30-second no-touch rule removes, as a share of board time (baseline):

| Game | MCI | Typical |
|---|---|---|
| Free Me | 7% | |
| Spot Focus | 5% | |
| Tiffin Time | 4% (5% at level 1, while food cooks) | 3% |

The launch report already named Free Me and Spot Focus as games with no study phase.
The round data's `idle_seconds` will measure this for real.

### 7. Tiredness matters most for MCI residents in Tiffin Time (assumption)

Planning comes last in the day.
With tiredness switched off:
- MCI residents clear 83% of Tiffin rounds instead of 76%, and rounds take 81 s instead of 95 s.
- Free Me changes less: 95% instead of 92%.

### 8. Rounds are short, so sessions hold many rounds

In the baseline, median rounds take 21 s (Spot Focus) to 103 s (Baggage Sort, MCI).
A session holds a median of 8 rounds (Planning, MCI) to 22 (Attention, Typical).
The proposed 60-180 s round-time target flags the short games. Short rounds are not obviously a problem, since more rounds means more chances to clear.

## What the sensitivity sweep says

The baseline's report scales each trait by 0.7 and 1.3, with the same residents and dice (section "Sensitivity").
A trait "moves a flag" when a game or category crosses a target line.

**Traits that move flags:**

| Trait | What it moves |
|---|---|
| How fast residents notice and tap (`reactMs`, `motorMs`) | Tiffin round time; Tiffin MCI band |
| Look-alike confusion (`similarityConfusion`) | Baggage Sort, Station Master and Shopping List bands for MCI |
| Planning skill | Station Master and Free Me for MCI |
| Memory fade (`decayPerSecond`) | Station Master MCI |
| Memory span (`memorySpan`) | the Planning overrun for MCI, probably through tiredness carried from earlier in the day |

**Traits that move none:** search speed, patience, study pace and pauses. Their effects stay inside the targets at these sizes.

So the most useful things to measure in the pilot are:
- how fast residents notice and tap;
- how often they confuse look-alikes;
- how they plan in Free Me and Station Master.

## Decisions for the owner

1. **Start level**: carry over from yesterday (for example minus 2) instead of level 1 every day. This opens up the upper ladders (finding 2) and lets residents reach their limit.
2. **Movement rule**: up after 2 clears in a row, down after 1 fail, with a daily warm-up. Sessions end on a clear more often, at the cost of more visible level drops (finding 3).
3. **Shopping List**: decide whether a hold should move a resident up, or reshape the look-alike steps, so residents do not stall (finding 5).
4. **Targets**:
   - Confirm the 70-85% clears-or-holds band, and whether holds belong in it (finding 1).
   - Decide whether the round-time target stays (finding 8).
5. **Wait for the pilot** before changing the Spot Focus and Free Me ladders (finding 4).

All of these would be app changes, made later on purpose. The simulator changed nothing in the app.
