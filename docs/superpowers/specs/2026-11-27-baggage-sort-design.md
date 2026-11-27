# Baggage Sort: Design

Status: for the user's approval, 2026-11-27. Builder check done.
Game id: `baggage-sort`. Category: Attention.

Sources are tagged:
[Owner] owner decisions in FINAL_SPEC;
[User 2026-11-27] decisions made in this conversation;
[Flow] `docs/baggage-sort/Baggage Sort - game flow.pdf`;
[Prototype] the playable demo (v4) the user approved on 2026-11-27 ("everything seems good, sound is great");
[Claude] proposals of mine, for the user or owner to correct.

## 1. Intent

Baggage Sort is the Attention game that takes Garden Keeper's place in the daily session (FINAL_SPEC D15) [Owner].
Suitcases of four sizes ride a top belt; the resident drags each onto the lane for its size (Tiny, Small, Medium, Large); it slides down, lands in the bin, glows and goes [Flow].
A lane can fill up, so the resident has to wait for it to clear [Flow].

It trains and measures two skills (FINAL_SPEC 7.1, D24, D27):
- **Sustained attention**: staying as accurate at the end of the round as at the start.
- **Self-control**: checking a suitcase before placing it, instead of dropping it on the first belt that looks right.

The penalty for a wrong drop is meant to make the resident think before placing [User 2026-11-27].

## 2. Goals, non-goals, anti-goals

Goals:
- Bring the approved prototype into Rapha with its look, motion, physics and sound intact [User 2026-11-27: "ensure the audio bits are there too"].
- A round of fixed length, split into thirds, with enough bags in each third to measure (FINAL_SPEC 7.1a) [Owner].
- A lives system: a wrong-belt drop costs a life; no lives left ends the round as a fail and the level replays (D27, D20) [User 2026-11-27].
- A numbered difficulty ladder driven by the sheet, like the other ladder games.
- Works on phone and tablet (D21) [Owner].

Non-goals:
- "Don't tap" items: dropped as hard to read (D27) [User 2026-11-27].
- The prototype's tuning drawer and its volume sliders [Claude: a testing tool, not a resident feature].
- Any change to Garden Keeper (D15) [Owner].

Anti-goals:
- Shaming feedback: no red crosses, no "Wrong!", no points on screen (as D23 for Tiffin) [Claude].
- Measures that hearts can silently cap (the Garden Keeper problem, DIFFICULTY_RULES 3.4).
- A timer that rushes residents: time pressure comes from the belt, never from a countdown in numbers [Claude].

## 3. Approaches considered

1. **Rebuild as an app game, like the Station Master revamp (chosen** [User 2026-11-27]**).**
   Rules in small tested modules, a React board that moves the prototype's images and physics, the sound engine as a shared module, and the usual hooks into GameShell, the round log, the ladder sheet and Replay.
   Most work; the only option with tested scoring and long-term upkeep.
2. **Embed the prototype page in an iframe.**
   Fast, but scoring and the ladder talk across a message channel, untested; layout, offline and translation are awkward.
3. **Redraw on one canvas.**
   Possibly smoother on old tablets, but discards the working prototype and differs from every other game; nothing says it is needed.

## 4. The round

### 4.1 Flow

1. The board appears with the belts running and the ambience and music fading in [Prototype].
2. Bags spawn at the left of the top belt on a fixed schedule: `bagCount` bags, one every `spawnIntervalMs` (section 7) [Claude].
   Sizes are dealt evenly within each third and shuffled, so no third is easier than another by luck; colours come from the first `colours` variants of each size [Prototype deals sizes evenly per round; Claude: per third, for the Sustained attention measure].
3. The resident drags a bag off the top belt and drops it on a lane [Prototype].
   - **Right lane, room free**: the bag flies in, lands, joins the lane's queue, slides to the bin, glows and disappears after about 2 s with a chime that climbs as the round goes on [Flow], [Prototype].
   - **Right lane, full**: lamps flash, the barrier shakes, the "That belt is full. Wait for it to clear." message shows, and the bag goes back to the top belt. **No life is lost**: the resident chose the right belt [Claude].
   - **Wrong lane**: the bag goes back to the top belt, the resident **loses a life**, and a gentle message names the belt they dropped on ("That is the Small belt.") [User 2026-11-27: lives], [Prototype: message and toss-back].
   - **Dropped outside any lane**: the bag goes back to the top belt; not counted [Prototype].
4. A bag that reaches the end of the top belt unpicked comes round **once** more, re-entering at the start of the belt as soon as there is space, without taking a scheduled bag's slot. Missed a second time, it drops off the end into a lost-luggage cart and is gone [User 2026-11-27, option 1 of the builder check]. Either way its outcome stays `miss` (section 6).
5. The round ends:
   - **Lives run out**: the belt stops, the round fails, the card offers Replay (D20, D27) [User 2026-11-27].
   - **All bags resolved**: after the last bag is in a bin, the round ends with the fanfare [Prototype].

The round's length is set by its schedule (`bagCount` x `spawnIntervalMs`) plus at most one extra lap for bags coming round, not by a countdown, so every finished round has the same bags in the same thirds and always ends [Claude; the one-lap cap is the user's].
A progress strip shows how far through the round the resident is, without numbers [Claude].

### 4.2 Lives

- 3 lives per round, shown as hearts in the header [User 2026-11-27 accepted the proposal of 3].
- A wrong-lane drop costs one; a full-lane drop, a miss and a drop outside the lanes cost nothing [Claude].
- Lives reset each round [Claude].
- Lives are fixed, not a ladder setting [Claude: keeps Self-control comparable across levels].

### 4.3 Round-end card and outcome

A card over the board in the game's style, with the result in words and one button, as Station Master does [Claude].

Outcome (FINAL_SPEC D20; values go in `THRESHOLDS` in `src/lib/roundOutcome.ts`, starting points to tune after playtests) [Claude]:
- **fail**: lives ran out.
- **clear**: the round finished and first-time accuracy (section 6) is 0.8 or more.
- **hold**: the round finished below 0.8.

Baggage Sort joins `SAME_LEVEL_ON_FAIL`, so only a clear moves the ladder up.

## 5. Look, layout and sound

### 5.1 Art and layout

Everything is the prototype's [Prototype]:
- The 941 x 1672 airport board with the painted belts; the board is scaled to fit by height like the other boards.
- The moving top belt (slats, rollers), lanes with faint moving chevrons, the lamps above each sign (green free, amber taken, red full), the WAIT barrier, and the darker lane when full.
- Bag physics: gravity, bounces, squash and settle, tilt while dragged, the queue bump in the lane.
- The amber drop highlight over a lane with room, red over a full one.

New for the app [Claude]:
- Own header (as Station Master, `OWN_CHROME_GAMES`): back arrow, three hearts, the progress strip, the sound button.
- A lost life: the heart empties with a short shake.
- Each bag's touch area is at least 80 px on screen however small the art (the app's minimum target).
  On a 360 px phone the Tiny bag art is about 48 px, so the hit area is padded invisibly beyond the art.

### 5.2 Assets

From `docs/baggage-sort/Baggage_Sort_assets/` into `public/baggage-assets/` [Claude]:
- `Airport_Sort_Background.png` as the board (JPEG, as the prototype).
- `suitcase_crops_alpha/*` as the 28 bag sprites (4 sizes x 7 colours).
- `StartScreen_Baggage Sort_02.png` as the title-screen splash, `public/games/splash-baggage.webp`.
- `StartScreen_01` (painted Start button), `Suitcases.png` (the source sheet), the composite mock and `__MACOSX` are not shipped.

Missing art, placeholders until the artist supplies them [Claude]:
- **Home tile** `public/games/tile-baggage.png`: a crop of the start screen.
- **Self-control skill icon** `public/skills/selfControl.webp`: no such skill existed before D27.
- Hearts: drawn in CSS/SVG unless the artist supplies one.

### 5.3 Sound

The prototype's sound, carried over whole, at the prototype v4 levels [User 2026-11-27].
It is synthesised in the browser, so there are no audio files.
- **Background**: soft lounge music (84 BPM, electric piano, bass, brushes, the occasional vibraphone), a faint hall hum and murmur, and the airport chime every 26-46 s.
- **Effects**: belt motor and ticks that follow belt speed, pick-up, whoosh, landing thuds by bag size, the queue bump, the bin landing, the climbing sort chime, the wrong-lane tone, the full-lane beeps, and the round-end fanfare.
- **New** [Claude]: a life-lost sound (the wrong-lane tone with a soft low thump), and a gentle descending phrase for a round lost on lives, in place of the fanfare.

How it fits the app [Claude]:
- One shared engine in `src/lib/audio/` (context, reverb, buses, the synth voices), with the game's sounds in the game's folder, so later games can reuse the engine.
  This is the app's first game sound.
- Obeys `settings.soundEnabled`; the header's sound button toggles that setting, as Station Master's does.
- Pauses when the tab is hidden or the exit dialog is open; stops when the board unmounts.
- The audio context starts on the resident's first touch on the board if the browser has not allowed it earlier.

## 6. Scoring

Logged per round, in `metrics` (and so in the round log) [Claude]:
- `bags`: one record per bag, in spawn order: `{ index, size, outcome: 'hit' | 'wrong' | 'miss', t }`.
  A bag's outcome is its **first** resolution: dropped on the right lane first time (`hit`), dropped on a wrong lane first time (`wrong`), or reached the belt end before any drop (`miss`).
  A right-size drop on a full lane counts as a `hit` for that bag: the resident chose correctly [Claude].
  What happens after a wrong drop or a miss does not change it.
- `drops`: every lane drop, `{ size, lane, correct, full, t }`.
- `livesLeft`, `endedOnLives`, `bagCount`, `durationSeconds`.

Thirds are by spawn index: bags 1..n/3, the middle, the last n/3 (the middle third takes any remainder) [Claude].

Measures (FINAL_SPEC 7.1, D27):
- **Self-control** = right-lane drops / all lane drops, full-lane drops counted as right; across every round in the session, including rounds lost on lives [User 2026-11-27 for the measure; Claude for the details].
- **Sustained attention** = last-third accuracy / first-third accuracy x 100, capped at 100, where accuracy = `hit` bags / bags in that third; pooled over the session's rounds that **reached the end** (C21 resolution) [Claude].
  With no finished round, or no hits in the first third, the skill is left out, as other measures are.
- **First-time accuracy** for the outcome = `hit` bags / all bags in the round.

`SCORED_SKILLS['baggage-sort'] = ['sustainedAttention', 'selfControl']`; `selfControl` is a new skill id with its name and line in the three languages.

## 7. Difficulty

A ladder game: `src/lib/ladders/baggageSort.ts`, a tab in `DIFFICULTY_LADDERS.xlsx`, read through `npm run ladders:import`, guardrails in `ladders.test.ts`.
Every resident starts at level 1 each day (shared rule).

| Setting | Range | Source |
|---|---|---|
| `beltSpeed` | 50-120 px/s (board pixels) | Top belt speed [Flow], prototype range |
| `spawnIntervalMs` | about 6000 down to 1700 | Spacing between bags [Prototype gap, as time so thirds stay even] |
| `bagCount` | 12-24 | Number of bags [Flow]; at least 4 per third [Owner 7.1a: enough to measure] |
| `colours` | 1-7 per size | Colour variation [Flow] |
| `sizes` | 2-4 sizes in play | [Claude]: lanes for sizes not in play show the barrier down and dim. The owner can set 4 everywhere in the sheet. |
| `laneCapacity` | 3 down to 1 | How soon a lane fills [Prototype]; 4 does not fit under the signs |
| `slideSpeed` | 200 down to 140 px/s | Slower slide keeps lanes busy longer [Prototype] |

Guardrails [Claude]: one knob per level step; `beltSpeed x spawnIntervalMs` leaves at least one Large bag of space between bags; `bagCount` divisible into thirds of 4 or more.

Sample anchors, provisional until the owner fills the sheet [Claude]: about 24 levels, from L1 = 2 sizes, 2 colours, speed 50, a bag every 6 s, 12 bags, capacity 3, slide 200, to L24 = 4 sizes, 7 colours, speed 120, about 1.7 s, 24 bags, capacity 1, slide 140.
The builder sets the exact steps so every level changes one knob.

## 8. What changes in the code (for orientation, not a plan)

- `src/games/attention/BaggageSort/`: the board, round model (schedule, lanes and queues, lives, outcome records), geometry, sounds, tests.
- `src/lib/audio/`: the shared synth engine.
- `GameRouter` and `gameCatalog`: register `baggage-sort` (Attention, marquee, in the daily session); Garden Keeper stays out.
  Home's Attention panel then shows Spot Focus and Baggage Sort.
- `GameShell`: own chrome; the ladder moves difficulty, so no `computePerformanceRatio` case beyond what the other ladder games have.
- `roundOutcome.ts`, `scoring/measures.ts`, `gameSkills.ts` (new `selfControl`), `ladders/`.
- Locales en, hi, kn: game name, instructions, the lane names, the messages (each under 10 words, D10), round-end copy, skill name and line.
  The Hindi and Kannada drafts need a native reader.
- Docs: FINAL_SPEC (4, 7.1 wording "the garden", 7.3, 10.2), DIFFICULTY_RULES, the README status, CLAUDE.md (Attention now has Baggage Sort).

## 9. Left to the builder

- How the prototype's single-file code splits into modules, and which parts are unit-tested (all rules and measures must be).
- Animation timings and physics constants, keeping the prototype's feel; respect reduced motion as the other games do.
- The exact ladder steps within section 7's ranges and guardrails.
- Placement of the hearts, progress strip and level number in the header.
- Message wording within D10.

## 10. Open, for the owner later (not blocking)

- 3 lives, the 0.8 clear threshold and the anchor levels, after playtests.
- Whether `sizes` below 4 is wanted at the start of the ladder.
- The Home tile, the Self-control icon and a heart from the artist.
- The new Self-control measure itself (D27 changed an owner-fixed measure).
