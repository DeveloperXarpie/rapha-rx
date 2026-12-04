# Resident Simulator: design

**Date**: 2026-12-04
**Content Type**: Design spec
**Branch**: `feat/app-flow-redesign` (v1.47.0 uncommitted at the time of writing)
**Status**: written after the owner said "go ahead" without answering the resident-profile question; every resident number below is an assumption (section 6).

## 0. Revision after the game designer review (2026-12-04)

The owner accepted the review. These points override the sections below where they disagree.

1. **Rules first.** The movement rule and the daily reset were analysed on their own (`docs/sim/2026-12-04_movement-rules-analysis.md`, `src/lib/sim/staircase.ts`). Today's rule settles at 29% clears; under the daily reset most days are a climb and never reach it; the upper half of the Baggage Sort and Tiffin ladders is unreachable. The "step down after 3 fails" variant is dropped (21%). Candidate rules: up after 2 or 3 clears in a row, down after 1 fail, with a daily warm-up.
2. **Game choice:** the default is "stay in the chosen game" (GameShell starts the next round in the same game). Which tile is chosen is modelled (first tile, favourite, avoid yesterday's failed game), with a small chance of leaving to Home.
3. **How a day feels** is the report's headline, per profile and category: first-round outcome and time to first clear, the last round's outcome, longest fail run, Replay screens, visible level drops, holds and near-misses (lost by one item or one life), share of days with a new personal best, clear rate by round position, and one sample clear/hold/fail strip per profile. Executive is reported with tiredness on and off.
4. **Player model additions:** frustration after fails (slower, earlier give-up, chance to leave the board, chance staff step in); misreading rules on first play (Free Me reset, Baggage drag, Tiffin "ready"); good and bad days within a resident; per-game learning steep early (power law); Free Me solved by a "move the blocker" heuristic with the reset policy swept; Baggage accidental early drops.
5. **Targets per game and profile:** clears or holds 70-85% for Typical and MCI (60-75% for Sharp); at least one clear in every category session; no 3 fails in a row for Frail; Free Me its own target (no holds; a hint is a fail; hint-assisted solves tracked as felt success); a stricter fail-run cap for Baggage Sort.
6. **Honesty labels:** each flag is "structural" (comes from rules and fixed timings: settle rates, reachable levels, round-time floors, ladder-order breaks, overrun) or "assumption-driven" (depends on invented traits). A sensitivity sweep (each trait +/-30%) lists which flags flip. The Baggage 29% cross-check is analytic and does not count as validation.
7. **Pilot:** before 14 Dec the sim's predictions per game are written down (rounds per category, first-fail round, round time, level reached on day 1) and compared with the pilot. The pilot calibrates only round time, give-up time and a difficulty offset for levels 1-5. Staff notes on frustration and quitting go alongside.
8. **Scope cut for the pilot date:** profiles Typical and MCI plus a perfect bot and a weak bot as bounds (Sharp and Frail later); runs of 5 days by default (30-day runs only for variants that carry levels over); `attendance` and `learningPerDay` deferred; no heat rows; adapters in the order Baggage Sort, Free Me, Tiffin Time, then the memory and Spot Focus games.
9. **Variants:** today's rule; up after 2 clears + warm-up; up after 3 clears + warm-up; start near yesterday's level (minus 1, 2, 3); per-game start levels. Within-level softening after a fail and bigger steps at levels 1-5 are noted as later options.

## 1. Why

Before the January launch (`docs/2026-12-01_launch-readiness-jan-1.md`) the owner needs numbers to balance the launch versions of the six daily games from a session and engagement point of view: how long a round takes, how hard each ladder level really is, what a 10-minute category looks like, and how far a resident climbs over days and weeks.
There is no real play data yet; the pilot (14-18 Dec) is the first.
The Baggage Sort work already showed the cost of guessing: the shared up/down rule settles near a 29% clear rate, not the 70% assumed (S9).

The simulator plays the games headlessly as synthetic residents, through the real game rules, the real ladders, the real up/down rule and the real session ledger, and reports where the balance breaks.

## 2. Goals, non-goals, anti-goals

**Goals**
1. Per game and per resident profile: round wall-clock time, clear / hold / fail rate per level, the level a resident settles at, fail streaks.
2. Per category session: rounds per 10 minutes, overrun past 10:00 (Q5), idle and study share.
3. Over 30 days: level curve per game, time each day to climb back from level 1, days completed.
4. Compare variants without touching the app: ladder anchor overrides, `FAILS_TO_STEP_DOWN`, start-of-day level rule (Q9), idle pause.
5. Deterministic: the same seed gives the same report.
6. Calibratable: when real `round_ended` events arrive, profile parameters can be fitted to them.

**Non-goals**
- Proving scoring (S1-S10) is right. The sim reports skill scores only as a side output.
- Simulating Free Play, Garden Keeper or the non-daily games.
- Rendering, sound, layout or real devices.

**Anti-goals** (would make it a failure even if it runs)
- Numbers presented as facts. Every report states its profile assumptions and the run's seed and versions.
- **Changing the app to suit the simulator (owner, 2026-12-04).** No game file, ladder, movement or ledger file is modified. The player's behaviour and experience never change for the sim's sake.
- A copy of game rules that drifts silently from the app. The sim imports the games' logic modules unchanged; the few rules that live only in a game screen are re-written in `src/lib/sim/rules/`, and a drift test fails when the screen's version changes.

## 3. Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | Headless engine over the app's pure game modules; a player model per game decides actions and timing | Real rules and ladders; about a dozen screen-only rules are copied into the sim and guarded by a drift test (first draft moved them out of the screens instead; the owner ruled out changing the app) |
| B | Statistical model only: p(clear) = f(ability - level difficulty) per game | Fast to build, but difficulty would be guessed rather than measured from the rules; cannot say why a level is hard |
| C | Bots driving the real app in a browser (Playwright) | Most realistic timing, but minutes per round, flaky, and the owner prefers no agent browser driving |

A is chosen because the question is "are these ladder values balanced", and only A plays the actual values through the actual rules.
B survives as the fallback inside A where a game cannot be stepped (none currently).

## 4. Architecture

```
profiles ──> player model (per game) ──actions/timing──> game adapter (per game) ──> app pure modules
                                                               │                     (round.ts, sim.ts, model.ts, solver ...)
                                                               ▼
                                                      round result + wall time
                                                               │
             session runner: ladderParams, nextLevel, sessionLedger, idle rule, fixed UI durations
                                                               │
             cohort runner: N residents x D days x variants, seeded ──> results (JSONL) ──> report (md + csv)
```

### 4.1 Where it lives
- `src/lib/sim/` - pure engine, adapters, player models, profiles, metrics. Unit-tested under `src/lib/sim/__tests__/` like the rest of `src/lib`.
- `scripts/sim.ts` - CLI runner (`npm run sim -- --profile all --days 30 --residents 50 --seed 1 --variant baseline`), run with `tsx` like `freeme:bank`.
- Output to `docs/sim/<date>_<variant>/`: `report.md`, `rounds.csv`, `sessions.csv`, `summary.json`. Report header carries Date and Content Type per the docs rule.
- Not shipped in the app bundle: nothing under `src/` imports `src/lib/sim`.

### 4.2 Game adapters
One per game, same interface:

```ts
interface GameAdapter<P> {
  gameId: LadderGameId;
  params(level: number, overrides?: LadderOverrides): P;   // via ladderParams
  playRound(p: P, player: PlayerModel, rng: Rng): SimRound; // drives the real rules
}
interface SimRound {
  outcome: 'clear' | 'hold' | 'fail';   // from roundOutcome.ts, never recomputed
  metrics: Record<string, unknown>;     // the same shape the game sends onLevelComplete
  boardSeconds: number;                 // what creditSecond would count
  studySeconds: number;                 // idle-exempt
  idleSeconds: number;                  // gaps > 30 s outside study
  fixedSeconds: number;                 // animations, cards, preload (not board time)
  actions: number; gaveUp: boolean;
}
```

| Game | Imports unchanged | Copied into `src/lib/sim/rules/` (screen-only) |
|---|---|---|
| Shopping List | `buildRound`, `scoreRound`, second trip | Cart cap, unpick, hint and finish rules, durations (`MarketMemory/index.tsx:50-52, 266-306, 352-378`) |
| Station Master | `createRound`, `tap`, `settle`, `roundMetrics` | Dispatch timings and retry rule (`TrainYard/index.tsx:42-51, 216-300`) |
| Spot Focus | `generateSpotFocusContent`, `GIVE_UP_DELAY_S`, `spotFocusOutcome` | Tap / false-tap rule, durations (`SpotFocus/index.tsx:57-58, 149-197`) |
| Baggage Sort | `dealSchedule`, `createSim`, `advance`, `grab`/`moveTo`/`release` | End sound and card durations only |
| Tiffin Time | `createInitialState`, `tick`, `tapDish` | Ladder-to-`RoundConfig` mapping (`ServeTheGuests/index.tsx:56, 93-104`) |
| Free Me | `puzzlesFor`, `pickPuzzle`, `applyMove`, `legalMoves`, `nextBestMove`, `hintUnlocksAt` | Move / reset / hint counter, durations (`ClearTheWay/index.tsx:34-37, 196-317`); history passed in, not read from Dexie |

The drift test reads each screen file as text: copied constants must match by value, and the copied logic's source region must match a stored hash. A change in the game fails the test with a message naming the sim file to re-check.
Game modules that call `Math.random` directly get the run's seeded RNG through a temporary swap of `Math.random`, restored after the run.
Visits get unique ids per resident and day, so module-level state in `secondTrip.ts` and `visitMemory.ts` is never shared between simulated residents.

### 4.3 Player model
A resident is a profile plus per-game skills. Profile traits (all distributions, sampled per simulated resident):

| Trait | Drives |
|---|---|
| `motorMs` (tap time) and `dragError` | Every tap; Baggage drop accuracy |
| `visualSearchMsPerItem` by salience (bold / medium / subtle) | Spot Focus find times, false taps |
| `memorySpan` and `decayPerSecond` | Shopping List recall after `retentionMs`, Station Master sign recall after hold |
| `similarityConfusion` | Similar packaging / similar colours |
| `planningDepth` and `moveMs` | Free Me: plays solver-optimal moves to depth k, otherwise a plausible legal move; restarts when stuck |
| `multitaskSlots` and `reactMs` | Tiffin: how many dishes watched at once, how fast a ready dish is tapped |
| `studyMsPerItem`, `readyBias` | How long a resident studies before READY |
| `persistenceS` | When they give up (Spot Focus) or take a hint |
| `fatiguePerMin` | Slows and worsens all of the above through a 30-min day |
| `idleChancePerMin`, `idleLengthS` | Pauses (chat, distraction) that trip the 30 s idle rule |
| `learningPerDay` | Small daily gain per game, capped |
| `attendance` | Chance of playing on a given day |

Rules: every decision samples from the seeded RNG; nothing reads `Math.random` or the wall clock.

### 4.4 Session and cohort runners
- **Session**: per category in `CATEGORY_ORDER`, the resident picks a game in that category (variety rule configurable: alternate, random, favourite), plays rounds via the adapter, credits only board seconds that are not idle, applies `nextLevel` after each round, and finishes the round that crosses 600 s (`shouldCompleteCategory`). Shopping List's second trip runs when Memory completes in a visit of 2+ rounds, as in `GameShell`. Wall time = board + study + fixed + idle.
- **Day**: start level per the variant's rule (default `levelForToday` = 1); attendance decides whether the day is played; fatigue builds across the three categories.
- **Cohort**: N residents per profile, D days, one or more variants, same seeds across variants so differences come from the variant, not the dice.

### 4.5 Variants
A variant is data, not code:

```ts
interface Variant {
  name: string;
  ladderOverrides?: Partial<Record<LadderGameId, Record<number, Partial<Params>>>>;
  failsToStepDown?: number;          // default 2
  startLevel?: 'one' | 'yesterdayMinus' ; startLevelDrop?: number;
  idlePauseMs?: number;              // default 30000
  sessionSeconds?: number;           // default 600
}
```
The sim reads today's values from `movement.ts`, `sessionLedger.ts` and `idleClock.ts` as its defaults and applies variants in its own code (`stepLevel` calls the app's `nextLevel` for the default rule and its own copy for others; a test holds the two equal). Those app files are not changed.

### 4.6 Outputs
The report per variant shows, per game and profile:
1. Clear / hold / fail rate by level (table plus a level-band heat row).
2. Median and p90 round wall time; rounds per 10-minute category.
3. Settle level (median level over days 8-30) and the 30-day curve.
4. Time each day to climb back to yesterday's level.
5. Fail streaks of 3+ per 100 rounds; give-ups; idle share.
6. Flags against the balance targets (below), each with the levels involved.
7. A diff section when two variants run: which flags cleared, which appeared.

**Balance targets** (proposed, the owner to confirm; they live in one config file):
- Clear rate 60-75% at the settle level.
- Under 5 fail-streaks of 3+ per 100 rounds.
- 3 or more rounds per 10-minute category; median round 60-180 s wall time.
- Overrun past 10:00 under 90 s median.
- A typical profile climbs at least 5 levels in 30 days and does not reach the top in under 14.

## 5. Validation
1. **Bot sanity**: a perfect bot clears every level of every ladder; a random bot fails nearly all; a timid bot gives up. Run as tests.
2. **Monotonic checks**: a stronger profile never settles lower than a weaker one; within a game, clear rate does not rise with level for a fixed player (flags anchors that break ladder order).
3. **Determinism**: same seed, same `summary.json`.
4. **Cross-check**: the movement rule's settle clear rate reproduces the Baggage report's ~29% when given a player whose p(clear) falls with level the way that report assumed.
5. **Calibration (after the pilot)**: `npm run sim:calibrate` reads exported `round_ended` events, compares per-level clear rates and round times, and fits profile traits. Until then the report says "uncalibrated".

## 6. Resident profiles (assumptions)

The owner did not supply population data, so four profiles stand in. They are assumptions for relative comparison, not clinical claims, and the report says so.

| Profile | Stands for | Share in a default cohort |
|---|---|---|
| Sharp | Healthy older adult, comfortable with a tablet | 20% |
| Typical | Age-related slowing, some tablet use | 40% |
| MCI | Mild cognitive impairment: shorter span, faster decay, slower search | 30% |
| Frail | Moderate impairment, slow hands, poorer vision, tires fast | 10% |

Starting values come from general ageing literature in the order of: tap 0.8-2.5 s, forward span 6 / 5 / 4 / 3 items, visual search slowing x1 / x1.3 / x1.8 / x2.5 against Sharp.
The exact numbers go in `src/lib/sim/profiles.ts` with a comment per value saying it is an assumption; the first report lists them in full.

## 7. Constraints
- Node environment only, like the vitest suite; no DOM.
- Imports only pure modules; Dexie and stores are never touched (Free Me history and ladder state are passed in).
- Runtime: a 50-resident x 4-profile x 30-day run under 5 minutes on the dev machine.
- No new runtime dependencies in the app; `tsx` is already a dev dependency.
- Only `src/lib/sim/**`, `scripts/sim.ts`, `docs/sim/**`, `package.json` and `CLAUDE.md` change; `npm test`, lint (no new errors) and build gate each step.

## 8. Decided here as my calls (owner can overturn)
- Approach A; profiles as in section 6; balance targets as in 4.6.
- Copy screen-only rules into the sim with a drift test (owner ruled out changing the app).
- Output as Markdown + CSV under `docs/sim/`, no dashboard.
- Variety rule default: alternate the two games in a category.

## 9. Left to the builder
- Exact trait distributions and how fatigue scales each one.
- Per-game decision policies inside the player model (for example, Baggage: which bag to grab first).
- CSV column set beyond the report's needs.

## 10. Open for the owner
1. Confirm or replace the four profiles and their shares; any real data on residents replaces them.
2. Confirm the balance targets.
3. Which variants to run first. Proposed: baseline; start at yesterday minus 2; step down after 3 fails; Baggage and Tiffin anchors adjusted by the first report's flags.
