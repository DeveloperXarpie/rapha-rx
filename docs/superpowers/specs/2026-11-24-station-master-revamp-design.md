# Station Master Revamp: Design

**Date**: 2026-11-24
**Branch**: `feat/app-flow-redesign` (v1.42.0 at the start)
**Game**: Station Master (`train-yard`), Memory category
**Sources**: the owner's revamp deck `docs/New Station Master_ Flow and visuals.pdf` [Deck];
the owner's answers in chat on 2026-11-24 [Owner 2026-11-24];
the art in `station-master-new-assets/` [Art];
calls made by Claude and not yet confirmed are marked [Claude].

---

## 1. Intent

Station Master becomes a colour-and-position memory game.
The resident studies a set of coloured stations, the stations turn grey, and trains arrive one at a time.
For each train the resident taps the station of the same colour, retrying until it is right.

The old Train Yard board (named stations, four parked trains, pick a train then a station, hearts, RESET) has no further purpose and is replaced, not kept alongside [Owner 2026-11-24].

Why: the game is designed for older adults' cognitive well-being and trains two Memory skills, Association and Sequence [Deck], [FINAL_SPEC 7.1].
The old design could not measure Sequence at all, and its last train was always a free answer (DIFFICULTY_RULES 3.2).

## 2. Goals, non-goals, anti-goals

**Goals**
- The flow on the deck's pages 2-4: study coloured stations, stations go grey, one train at a time, tap its station, instant Correct or Oops [Deck].
- Station count varies with difficulty, 3 to 8 [Owner 2026-11-24].
- Both skills scored from what the resident does on this board (section 6).
- Plugs into the v2 machinery every other revamped game uses: numbered ladder, clear / hold / fail with Replay, round log, scorecard, 10-minute summary.
- Works on phone and tablet (FINAL_SPEC D21).

**Non-goals (this build)**
- The hint.
  A hint that re-shows the station colours for a configurable 1-2 s is planned for later, after playtesting; it is not built now [Owner 2026-11-24].
- New close-hue colour art.
  `similarColours` keeps today's tinting method [Owner 2026-11-24].
- Hearts, lives, RESET: removed, not replaced [Owner 2026-11-24].

**Anti-goals (would be a failure even if it works)**
- Any screen state that reveals a grey station's colour before the round ends: a parked engine, a station that stays coloured, a grey that differs in brightness per colour.
- A last train that is a free answer.
- Two colours a resident can confuse because of the art, not because of memory (the yellow and orange engines today).

## 3. Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | Rebuild the board under the same id, `train-yard` | Keeps the catalog entry, Home tile, splash, skills table and score history. Old board, sprites and hearts code deleted; git keeps them. Matches how Shopping List, Spot Focus and Tiffin were done. |
| B | New game id beside the old one | Safer rollback, but two Station Masters in Home, catalog, skills table and round log, and today's scores would not connect to the new game. |
| C | Bend the current board step by step | Less new code at first, but almost every rule changes, so most of the old code becomes dead weight to work around. |

Chosen: **A** [Owner 2026-11-24]: "we don't have any purpose for the previous design".

## 4. The round

### 4.1 Phases

1. **Study.** All N stations are shown in their colours.
   The instruction pill reads "Remember the Station Colours" [Art reference].
   Lasts `signMsPerStation x N` (section 7).
2. **Hold.** The stations turn grey (section 5.3).
   The pill reads a neutral "Here comes a train..." because taps are ignored until the hold ends [Claude 2026-11-25].
   The pill changes to the dispatch instruction only when the dispatch phase starts [Claude 2026-11-25].
   Lasts `retentionHoldMs`.
   The first train pulls in on the single track during the hold and stops at the signals [Claude].
3. **Dispatch**, one train at a time, until every station has its train [Deck p4]:
   - The train waits below the junction, signals **red** [Deck p4: signals go red to stop].
   - The resident taps a grey station.
     Signals turn **green** and the train runs up the branch to the tapped station [Deck p4].
   - **Correct**: the station flashes its colour with a glow, the "Correct! The {colour} train reached the {colour} station!" card shows briefly, the train runs into the tunnel and disappears, and the station goes back to grey [Deck p3], [Claude: flash and disappear, see 5.3].
     The next train arrives.
   - **Wrong**: the tapped station glows red **without** showing its own colour, the "Oops! The {colour} train reached the wrong station!" card shows briefly, then the train backs down to the junction and waits again, signals red [Deck p3], [Claude: reverse, and red glow instead of colour].
     The resident retries the same train until it is right [Owner 2026-11-24].
4. **Round end.** All stations are revealed in colour behind a round-end card (section 4.3).

### 4.2 Train and station rules

- One train per station, each colour once per round; the arrival order is random [Claude].
- A station that already has its train is still grey and still tappable.
  Tapping it counts as a wrong tap.
  Remembering which stations are done is part of the task [Owner 2026-11-24].
- There is no way out of a train other than the right station: retries are unlimited and the only exit is the back arrow.
  Whether a stuck resident needs help is to be decided after playtests [Owner 2026-11-24].
- A station tried wrongly for the current train is not marked; tapping it again counts again [Claude].
  Section 6 caps what one train can cost.
- No back-to-back repeat of the previous round's colour-to-position assignment (DIFFICULTY_RULES 3.2 curation rule, kept).
- While a train is moving or a feedback card is up, taps are ignored [Claude].

### 4.3 Round-end card and outcome

A card in the deck's style (cream panel, green button) over the revealed board, with the first-tap result in words and one button [Claude: the deck shows no round-end card; one is needed for Replay, FINAL_SPEC D20].
- **Clear / hold**: the button continues to the next round.
- **Fail**: the button is **Replay** and the level repeats (FINAL_SPEC D20).

The outcome is judged on the first-tap share, `firstTryCorrect / totalTrains` [Claude, proposed 2026-11-24, not objected to]:
- **clear** at 0.75 or more,
- **fail** under 0.50,
- **hold** in between.
Values go in `THRESHOLDS` in `src/lib/roundOutcome.ts` with the other games', as starting points to tune after playtests.
Level movement uses the shared ladder rule every ladder game uses (`movement.ts`: up one on a clear, down one after two fails in a row).
This replaces the 2026-11-18 rule "up at 75% in 2 of the last 3 rounds, down after 2 lost rounds", which was written for hearts [Claude].

## 5. Look and layout

### 5.1 Art direction

**This game follows the art in `station-master-new-assets/` and the deck, overriding the project-level art rules** (the shared blue instruction panel, the kit's green, the shell's chrome) [Owner 2026-11-24].
That means the board background, stations, engines, tracks, signals and scenery from the asset sheet, and the deck's header: a round back-arrow button on the left, the cream instruction pill in the middle, a round sound button on the right [Art], [Deck].

- The back arrow does what the shell's exit does today: it opens the exit confirmation [Claude].
- The sound button toggles the app's sound setting (`settings.soundEnabled`) [Claude].
- The shell's own exit button is not shown for this game, so there is one way out [Claude].
- The level number stays visible somewhere unobtrusive, because owner testing reads it [Claude].
- Touch targets stay at least 80 px even where the art is smaller (a larger invisible hit area); this is an accessibility rule, not an art rule [Claude].
- Feedback cards follow the deck: a cloud-shaped card, green tick and "Correct!" or red cross and "Oops!", with the colour word highlighted [Deck p3].

### 5.2 Station layout

- 3 or 4 stations: one row.
- 5 to 8 stations: two rows of up to 4, as in the art reference, the back row's tracks running down through the front row [Art reference].
- **As built**: 7 stations are 3 back (the left three columns) plus 4 front, because a symmetric 7 has no room for the back tracks on the 941 px canvas (a 31 px gap against a 108 px track) [Claude, ruling 2026-11-24].
  The owner may ask for a different 7 after playtest.
- **As built**: the back row sits at y 401 so the 80 px header hit areas fit [Claude].
- How 5, 6 and 7 split between the rows, and the exact geometry, are the builder's call; positions must stay distinct, tappable at 360 px width, and centred.
- Tracks fan from one trunk line through the junction to each station, as in the reference.
  They are drawn in code to match the sheet's look (orange sleepers, silver rails), because the background has none and the fan changes with N [Owner 2026-11-24: "fine"].
  Whether that is the sheet's pieces composed or a drawing in the same style is the builder's call.
- The board canvas is portrait (the background is 941 x 1672, ratio 0.563), inside the portrait column cap that `portraitColumn.test.ts` holds.

### 5.3 Grey stations and hidden trains

- **One neutral grey station** is used for every grey station.
  It is made once from one station sprite with its brightness normalised, not by greying each coloured sprite, because a greyed yellow is lighter than a greyed purple and would give the colour away (DIFFICULTY_RULES 3.2 "grey stations leak their colour") [Owner 2026-11-24: grey in code], [Claude: one shared grey].
- **As built**: the shared grey is the cyan sprite's own shading fully desaturated and remapped so its mean is #9AA0A6, not a single flat value.
  Every grey station is the same image, so shading cannot leak a colour [Claude].
- A train that reaches its correct station disappears into the tunnel; no engine is left parked [Claude].

### 5.4 Assets

- **Slice** `station_master_asset_sheet_alpha_preview.png` into individual sprites with a script in `scripts/`, like the other games' slicing scripts [Owner 2026-11-24].
- **Yellow**: recolour the yellow station and engine so they are clearly different from orange (for example a lemon yellow), and check every pair of the 8 colours is easy to tell apart at phone size [Owner 2026-11-24: "create a more variable yellow"].
  **As built**: yellow shifted to lemon and orange shifted 4 degrees toward red, so all 8 colours are distinct [Claude].
- The sheet is a preview at about 170 px per sprite: fine on a phone, soft on a tablet.
  Full-resolution cut-outs can replace the slices later without code changes.
- Not used: the deck's mock-ups themselves (layout reference only), the sheet's large pill and green bar if the builder draws those in CSS.
- The 8 colours: cyan, pink, purple, yellow, red, blue, green, orange [Art].
  Each needs a name in en, hi and kn for the feedback cards.

## 6. Scoring

Both skills stay (FINAL_SPEC 7.1); their measures change [Owner 2026-11-24].

| Skill | Measure (new) | Per round |
|---|---|---|
| **Association** | % of trains sent to the right station on the first tap | `firstTryCorrect / totalTrains` |
| **Sequence** | Wrong taps per train before the right station | `1 - sum(min(wrong_i, N-1)) / (totalTrains x (N-1))`, so 0 wrong taps is 100 and N-1 or more on every train is 0 [Claude: the cap and the 0-100 mapping] |

- The owner chose this pairing on 2026-11-24 (Association = first tap, Sequence = wrong taps before success) over scoring both skills on first-tap share [Owner 2026-11-24].
  It supersedes D17 and the "staggered arrival" capture in D24 / 7.1a: there is no arrival-order mechanic.
  Expect the two rings to move together more than other games' pairs do; worth watching in playtests.
- Pooled across a session's rounds the same way the other skills are (`measures.ts`).
- Old rounds in the round log carry `firstTryCorrect` and `totalTrains` only; they still give Association and simply have no Sequence [Claude].
- No cut-over between old and new rounds is needed in the 10-minute summary's "change since last session": the round log shipped in v1.39.0, which has never been promoted, so no resident has old Station Master rounds.
  Only owner testing does [Claude].
- Round metrics: `firstTryCorrect`, `totalTrains`, `wrongTaps` (total), `stationCount`, and a per-train log of `{ colour, station, attempts }` for research (FINAL_SPEC 9).
- The skill name "Sequence" no longer means "order of arrival".
  FINAL_SPEC 7.1's measure text and 7.1a's "staggered arrival" row are superseded and get updated with this build.

## 7. Difficulty

Station Master becomes a ladder game: a numbered ladder in `src/lib/ladders/`, a tab in `DIFFICULTY_LADDERS.xlsx`, read through `npm run ladders:import` like the other three.
Every resident starts at level 1 each day (shared rule).

Settings: all of today's stay, plus station count [Owner 2026-11-24].

| Setting | Range | Notes |
|---|---|---|
| `stationCount` | 3-8 | New knob [Owner 2026-11-24]. |
| `signMsPerStation` | 750-3000 ms | Study time per station, so adding a station keeps study fair (DIFFICULTY_RULES 3.2). |
| `retentionHoldMs` | 1000-6000 ms | Grey hold before the first tap. |
| `similarColours` | on / off | Today's tinted close hues [Owner 2026-11-24]: the four close hues (brick, rust, ochre, olive) with their existing colour names, tinted from the new red, orange, yellow and green sprites, so it only applies at 4 stations or fewer [Claude]. Off in every sample anchor; the owner can turn it on in the sheet. Full support above 4 stations waits for close-hue art. |
| ~~`lives`~~ | - | Removed with hearts. |
| ~~`revealHomeStations`~~ | - | Removed: stations never stay coloured (5.3). |

Sample anchors, provisional until the owner fills the sheet [Claude].
**Updated at build (v1.43.0)**: the first draft of this table (levels 4, 8, 12, 16, 20 and a L24 of 1000 ms) is superseded.
The ladder is 24 levels, every level changes exactly one knob by one step (station count +1, `signMsPerStation` -125 ms, or `retentionHoldMs` +500 ms), L24 is 8 stations / 875 ms / 4000 ms, and `LADDER_VERSION` is 0.3 [Claude]:

| Level | Stations | signMsPerStation | retentionHoldMs | similarColours |
|---|---|---|---|---|
| 1 | 3 | 2500 | 1500 | off |
| 5 | 4 | 2250 | 2000 | off |
| 10 | 5 | 1875 | 2500 | off |
| 14 | 6 | 1625 | 3000 | off |
| 19 | 7 | 1250 | 3500 | off |
| 23 | 8 | 1000 | 4000 | off |
| 24 | 8 | 875 | 4000 | off |

Curation rules kept from DIFFICULTY_RULES 3.2: one knob per step; `stationCount` +1 at most per step; study time per station at least 750 ms.
The rules mentioning lives and `revealHomeStations` are dropped.

## 8. What changes in the code (for orientation, not a plan)

- `src/games/memory/TrainYard/`: the board, rebuilt.
- `GameRouter`: Station Master reads a ladder row instead of `getTrainYardParams`; `getTrainYardParams` and its type go.
- `GameShell`: the `train-yard` case in `computePerformanceRatio` (hard-coded 4 trains, resets) goes; the game moves difficulty through the ladder like the other three; the shell's exit button hides for this game.
- `roundOutcome.ts`: a Station Master outcome and thresholds.
- `ladders/`: ladder file, sheet tab, generated anchors, guardrail tests.
- `scoring/measures.ts`: Association and Sequence as in section 6.
- Locales (en, hi, kn): instructions, feedback cards, 8 colour names, round-end copy.
  The old `ty.*` keys that no longer apply are removed.
- Tests that read the old board's geometry (`boardFit`, `portraitColumn`) and debug levels follow the new board.
- Docs updated with the build: FINAL_SPEC (7.1 measure, 7.1a, D17, D24 note, 10), DIFFICULTY_RULES 3.2, the README's status.

## 9. Left to the builder

- Geometry and the 5-7 station split (5.2).
- How tracks are drawn, within the sheet's look (5.2).
- Animation timings (train run, feedback card duration), within "brief" and respecting reduced motion as the other games do.
- Where the level number sits (5.1).
- Sound effects, if any, using the app's existing sound handling.

## 10. Open, for the owner later (not blocking)

- The hint (non-goal now): how long it shows, how often, and how a hinted train scores.
- Help for a resident stuck on one train (unlimited retries for now), after playtests.
- The real anchor levels in the sheet.
- Close-hue colour art for `similarColours` at more than 4 stations.
