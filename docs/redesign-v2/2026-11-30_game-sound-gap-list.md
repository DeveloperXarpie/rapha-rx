# Game Sound Gap List

**Date**: 2026-11-30
**Content Type**: Analysis
**Version**: v1.44.0, commit `a767114`, branch `feat/app-flow-redesign`
**Method**: read from the code; nothing was listened to or played on a device

Baggage Sort is the only game with sound.
The other five daily games (Shopping List, Station Master, Spot Focus, Tiffin Time, Free Me) play nothing at all.
This document measures how detailed Baggage Sort's sound is, then lists every interaction in the other five that needs a sound to match it.

Three kinds of statement appear here:

- **Facts** about what the code does today carry a file and line.
- **Suggested sounds** are proposals, not approved designs.
- **Priorities** are proposals too: **P1** = the resident acts or must notice something; **P2** = makes the action feel physical or finishes a moment; **P3** = atmosphere or polish.

> **Update, same day**: built as v1.45.0 (not committed). See `2026-11-30_game-sound-build.md`.
> The sections below describe v1.44.0, and their line numbers are that version's.

## 1. The benchmark: how detailed Baggage Sort is

### 1.1 What plays

Everything is synthesised with Web Audio, so there are no audio files.
There are 12 effect cues, 3 ambience layers and generated music.

| Layer | Sound | Trigger | Detail |
|---|---|---|---|
| Music | Lounge, 84 BPM | Board mounts | Electric piano, bass, brushes, vibraphone; 8-bar chord loop with a random-walk melody |
| Ambience | Hall rumble | Board mounts | Looped brown noise, low-passed at 220 Hz |
| Ambience | Crowd murmur | Board mounts | Three voice-like bands, re-aimed at random every 130 ms |
| Ambience | Airport chime | 7 s in, then every 26-46 s | Three bells with reverb |
| Effect | `motor` | Round starts and ends | Three oscillators; loudness and pitch follow belt speed |
| Effect | `tick` | Every 68 px of belt travel | Click plus low tone, so it speeds up with the belt |
| Effect | `pick` | Bag grabbed | Click plus a rising sweep |
| Effect | `whoosh` | Bag tossed back to the belt | Falling noise sweep |
| Effect | `thud` | Bag lands, bumps a queue or falls in the cart | Pitch by bag size, loudness by impact speed, optional rattle |
| Effect | `bin` | Bag hits its bin, including each bounce | Thud plus metallic ring, by size and impact speed |
| Effect | `chime` | Bag sorted, 0.25 s after it settles | Two bells; climbs a five-note scale, then starts again |
| Effect | `wrong` | Part of `lifeLost` | Two falling tones; never played by itself |
| Effect | `lifeLost` | Wrong belt | `wrong` plus a soft low thump |
| Effect | `full` | Lane full | Two level beeps, clearly different from wrong |
| Effect | `fanfare` | Round finished, 0.5 s later | Four rising bells, a chord, then the airport chime |
| Effect | `roundLost` | Out of lives, 0.5 s later | Three gentle falling tones |

Sources: `src/games/attention/BaggageSort/sound.ts`, `sim.ts`, `index.tsx:96-121`, and `src/lib/audio/`.

### 1.2 The qualities to match

1. **Every touch answers.** Pick-up, drop, refusal, success and failure each sound different.
2. **Sound follows the physics.** Size, speed and impact change the sound, so repeats do not sound identical.
3. **Refused is not wrong.** A full lane (no penalty) has its own sound, apart from a wrong lane (penalty).
4. **Success builds.** The chime climbs with each bag sorted.
5. **Failure is gentle.** Falling tones and no buzzer.
6. **Three buses** (ambience 0.5, effects 0.8, music 0.5) keep the background under the action.
7. **Proper lifecycle.** It obeys the sound setting, suspends on exit dialog, hidden tab and rotate gate, retries until a touch unlocks audio, and stops on unmount.

### 1.3 Baggage Sort's own gaps

It is the benchmark, but it is not complete.

| ID | Missing | Today | Priority |
|---|---|---|---|
| BS-01 | Continue and Replay button press | Silent | P1 |
| BS-02 | Bag runs off the end and comes round again | Silent; only a bag lost into the cart is heard (`sim.ts`, `offTheEnd`) | P1 |
| BS-03 | Clear and hold are told apart | Both play `fanfare` (`index.tsx:111`) | P2 |
| BS-04 | Held bag moves over a belt it could drop on | Belt highlights, silent | P3 |
| BS-05 | Back button and sound toggle | Silent | P2 |
| BS-06 | Reduced motion: lane landing, toss back and cart loss | The cue calls are skipped along with the animation (`sim.ts`, `tossToBelt`, `sendDown`, `offTheEnd`) | P1 |
| BS-07 | Music and ambience fade in | The design asks for a fade (spec section 4.1, step 1); the levels are set at once (`sound.ts`, `start`) | P3 |

BS-06 matters most: a setting about motion also removes sound feedback.

## 2. Where the other five stand

| Game | Sound today | Sound button on board | Told when to pause | Rows below (P1) |
|---|---|---|---|---|
| Shopping List (`market-memory`) | None | No | No | 21 (12) |
| Station Master (`train-yard`) | None | **Yes, but it controls nothing audible** | Yes | 20 (8) |
| Spot Focus (`spot-focus`) | None | No | No | 14 (8) |
| Tiffin Time (`serve-guests`) | None | No | No | 22 (13) |
| Free Me (`clear-the-way`) | None | No | No | 19 (12) |
| **Total** | | | | **96 (53)** |

A few rows recommend no sound, or an existing one (SF-02, TT-15, TT-16); they are listed so that every interaction is accounted for.

Station Master's button writes `settings.soundEnabled` (`TrainYard/index.tsx:358`), but the board makes no sound.
A resident who taps it changes the setting for Baggage Sort without hearing any difference.

## 3. Shopping List

Code: `src/games/memory/MarketMemory/`; lines are in `index.tsx` unless stated.

| ID | Interaction or moment | Hook | Seen today | Suggested sound | Priority |
|---|---|---|---|---|---|
| SL-01 | List appears at home | `encoding`, 119 | Clipboard | Soft paper rustle | P3 |
| SL-02 | READY pressed | `handleReady`, 198 | Button press | Shared button press | P1 |
| SL-03 | Cover falls | `covering`, 205 | Blind falls | Soft cloth whoosh | P2 |
| SL-04 | Walk to the shop | `travel`, 215 | Progress on the blind | Quiet footsteps for the hold; see rule R2 | P3 |
| SL-05 | Cover lifts on the shop | `revealing`, 231 | Blind lifts | Reverse whoosh and a small shop bell | P2 |
| SL-06 | Second trip starts in the shop | `trip`, 105 | Caption only | The SL-05 shop bell, as the resident gets no walk | P2 |
| SL-07 | Item picked | `handleCrateTap`, 253-255 | Item lifts, tick | Pop and a light drop into the cart; identical for right and wrong items (R1) | P1 |
| SL-08 | Item put back, from the shelf | `handleCrateTap`, 245-247 | Tick goes | Soft reverse pop | P1 |
| SL-09 | Item removed, from the cart | `handleRemove`, 258 | Slot empties | Same as SL-08 | P1 |
| SL-10 | Cart fills its last slot | after 255 | Count reads n/n | Small settle sound, not a success tone | P3 |
| SL-11 | Tap with the cart full | 249-251 | "Cart full" toast | `full` beeps from Baggage Sort | P1 |
| SL-12 | HINT pressed | `handleHint`, 263 | Item glows | Gentle sparkle | P1 |
| SL-13 | Hint glow ends after 3 s | 273 | Glow stops | Soft fade-out tone | P3 |
| SL-14 | HINT pressed with every list item already in the cart | 266 | Nothing at all | Neutral tap. The missing glow and unchanged count already reveal that the list is complete, so the behaviour needs a look first (R1) | P2 |
| SL-15 | DONE pressed | `handleSubmit`, 276 | Button press | Till press | P1 |
| SL-16 | Result card opens | `roundEnd`, 287 | Card slides in | Soft card whoosh | P2 |
| SL-17 | Each tick lands | `ResultCard.tsx:76`, 60 ms apart | Badge pops | Climbing note per right item; widen the gap, as 60 ms is too fast to hear apart | P1 |
| SL-18 | Each cross lands | `ResultCard.tsx:76` | Badge pops | Soft low tap, not the wrong tone | P1 |
| SL-19 | Whole list exactly right | 285 | Confetti | Fanfare | P1 |
| SL-20 | Round ends otherwise: clear, hold or fail | `failed`, 294 | Title and button text | Warm two-note close; gentle falling phrase on fail | P1 |
| SL-21 | Next Round or Replay pressed | `commit`, 298 | Button press | Shared button press (S3) | P1 |

Silent by design: shelf taps before shopping opens, and the disabled READY, DONE, HINT and empty slots.

## 4. Station Master

Code: `src/games/memory/TrainYard/`; lines are in `index.tsx` unless stated.
It already has `paused`, the scheduler and the sound button, so it is the cheapest game to start with.

| ID | Interaction or moment | Hook | Seen today | Suggested sound | Priority |
|---|---|---|---|---|---|
| SM-01 | Platform ambience | Board mount | Scenery | Birds and a distant platform, very quiet; see R2 | P3 |
| SM-02 | Colours shown, study begins | 202 | Coloured stations | Station bell, once | P2 |
| SM-03 | Stations turn grey | 205 | Instant swap | Soft shutter | P1 |
| SM-04 | Engine runs in, 1 s | `bringIn`, 189-198 | Engine moves | Chuffs that slow to a stop | P2 |
| SM-05 | Engine stops at the signals | 198 | Engine rests | Brake hiss | P2 |
| SM-06 | Taps open | `dispatch`, 207 | Caption changes | Short whistle: "your turn" | P1 |
| SM-07 | Station tapped | `handleTap`, 217-226 | Signal and engine react | Wooden tap | P1 |
| SM-08 | Signal turns green | 227 | Lamp swaps | Signal lever clunk | P2 |
| SM-09 | Engine runs to the station, 1.2 s | 228 | Engine and lit track | Chuffs building up | P2 |
| SM-10 | Right station reached | 230-233 | Colour glow, "Correct!" card | Climbing chime, reset each round | P1 |
| SM-11 | Engine goes into the station | 233 | Engine fades | Chuffs fading under a roof | P3 |
| SM-12 | Wrong station reached | 230-232 | Red glow, "Oops!" card | `wrong` tones; no thump, as no life is lost | P1 |
| SM-13 | Engine backs out, 1 s | 250-254 | Engine reverses | Slower chuffs | P2 |
| SM-14 | Signal turns red again | 240 and 256 | Lamp swaps | Softer lever clunk | P3 |
| SM-15 | Ready for another try | 258 | Engine waits | Same whistle as SM-06 | P1 |
| SM-16 | Tap while taps are closed | 218 and 221 | Nothing | Very soft dull tap, so the touch is not lost | P2 |
| SM-17 | Every train home, colours return | `finish`, 211 | All coloured | Soft swell | P2 |
| SM-18 | Round-end card: clear, hold or fail | 297 and 464 | Card | Fanfare, warm close, or gentle falling phrase | P1 |
| SM-19 | Next or Replay pressed | `commit`, 262 | Button press | Shared button press (S3) | P1 |
| SM-20 | Back button and sound toggle | 357-358 | Button press | Shared press; the toggle plays a note when turned on | P2 |

Every train, station and chime must sound the same whatever the colour or position (R1).

## 5. Spot Focus

Code: `src/games/attention/SpotFocus/`; lines are in `index.tsx`.

| ID | Interaction or moment | Hook | Seen today | Suggested sound | Priority |
|---|---|---|---|---|---|
| SF-01 | Board appears | 93 | Two pictures | Soft two-note opening | P2 |
| SF-02 | Any active card pressed | `handleTap`, 130 | Card press | None of its own; SF-03, SF-04 or SF-05 answers the touch | P3 |
| SF-03 | Difference found | 141-143 | Pink wash and tick | Chime that climbs with each find | P1 |
| SF-04 | Wrong card tapped | 135-138 | Card press only; nothing says it was wrong | Soft neutral tap; needs a decision (Q2) | P1 |
| SF-05 | Found card tapped again | 139 | Card press only | Soft neutral tap, same as SF-04 | P2 |
| SF-06 | Last difference found | 144-147 | Last tick, then 700 ms wait | Resolving chord that fills the 700 ms | P1 |
| SF-07 | "I can't find it" appears after 45 s | 95 and 238 | Pill becomes a button | One soft bell | P1 |
| SF-08 | "I can't find it" pressed | `handleGiveUp`, 152 | Reveal begins | Shared button press | P1 |
| SF-09 | Missed cards revealed | 160 | Outlines, 1.5 s | Gentle note per card, one after another | P2 |
| SF-10 | Completion: all found, round not failed | 184 | Party emoji | Fanfare | P1 |
| SF-11 | Completion: partial or too many wrong taps | 189 | "You found x of y" | Warm close on hold, gentle falling phrase on fail | P1 |
| SF-12 | Continue or Replay pressed | `handleComplete`, 167 | Button press | Shared button press (S3) | P1 |
| SF-13 | Tap on the Original (left) picture | `Grid`, 290 | Nothing; cards are disabled | Dull tap; needs a pointer handler on the panel | P2 |
| SF-14 | Background | Board mount | Flat scene | Very quiet pad, or none; see R2 | P3 |

## 6. Tiffin Time

Code: `src/games/executive/ServeTheGuests/`; lines are in `model.ts` unless stated.
It is the busiest board: up to 4 guests and 6 dishes run at once, so its mix needs the most care (R5).

| ID | Interaction or moment | Hook | Seen today | Suggested sound | Priority |
|---|---|---|---|---|---|
| TT-01 | Kitchen ambience | Sprites ready, `index.tsx:125` | Counter | Quiet canteen murmur | P3 |
| TT-02 | Guest arrives | `tick`, 293-296 | Guest fades in | Counter bell | P1 |
| TT-03 | Impatient guest arrives | `makeGuest`, 258 | Clock badge | Counter bell twice | P2 |
| TT-04 | Guest's order is up | 304-307 | Order bubble | Soft pop | P3 |
| TT-05 | MAKE pressed | `tapDish`, 379-385 | Card changes | Pan clank and the start of a sizzle | P1 |
| TT-06 | Dish cooking | 336 | Cooking bar | One shared sizzle loop, however many dishes cook | P2 |
| TT-07 | Tap on a cooking dish | `index.tsx:570` | Nothing; the button is disabled | Dull tap; needs the button not to be `disabled` | P2 |
| TT-08 | Dish ready | 336-337 | Glowing SERVE | Kitchen ding | P1 |
| TT-09 | Dish starts to spoil, last 3 s | `spoilProgress`, 488 | Mould fades in | Low bubbling | P1 |
| TT-10 | Dish burnt | 339-341 | WASTED | Soft deflating "pff" | P1 |
| TT-11 | DISPOSE pressed | `tapDish`, 379-385 | Card clears | Scrape and bin thud | P1 |
| TT-12 | Dish served, more to come | 429 | Tick on the bubble | Plate set down and one chime note | P1 |
| TT-13 | Order complete | 434-442 | Guest lifts | Climbing chime, happy two-note "mm" | P1 |
| TT-14 | Dish served that nobody ordered | 418-422 | Card shakes | `full` beeps: refused, not wrong | P1 |
| TT-15 | Multi-dish order served out of its numbers | 427-430 | Nothing | No cue unless the owner asks; the game scores order but shows no error | P3 |
| TT-16 | Patience turns amber | `index.tsx:338`, at 0.55 | Bar colour | None suggested; listed so the choice is deliberate | P3 |
| TT-17 | Patience turns red | `index.tsx:338`, at 0.28 | Bar colour | One soft throat-clear per guest, never a loop | P1 |
| TT-18 | Guest walks out | 310-316 | Sad face | Gentle falling tones | P1 |
| TT-19 | Guest leaves, seat frees | 318-321 | Guest fades | Chair shuffle | P3 |
| TT-20 | Last guest gone | `done`, 346 | Board dims, card | Sizzle and ambience fade | P2 |
| TT-21 | End card: clear, hold or fail | `index.tsx:285` | "Well served!" or "Let's try that again." | Fanfare, warm close, or gentle falling phrase | P1 |
| TT-22 | Continue or Replay pressed | `finish`, `index.tsx:145` | Button press | Shared button press (S3) | P1 |

## 7. Free Me

Code: `src/games/executive/ClearTheWay/`; lines are in `index.tsx`.
It is the closest match to Baggage Sort, because the main action is a physical drag.

| ID | Interaction or moment | Hook | Seen today | Suggested sound | Priority |
|---|---|---|---|---|---|
| FM-01 | Underwater ambience | Board mount | Drifting bubbles | Low water hum and a rare bubble | P3 |
| FM-02 | Block picked up | `handlePointerDown`, 127 | Piece follows the finger | Short stone knock, pitched by block length | P1 |
| FM-03 | Fish picked up | 127, `isKey` | Piece follows the finger | Soft bubble, unlike a block | P1 |
| FM-04 | Block sliding | `handlePointerMove`, 166 | Piece moves | Stone scrape that follows drag speed | P2 |
| FM-05 | Block crosses a cell line | 166 | Nothing | Light tick | P2 |
| FM-06 | Block stops against a neighbour or wall | 166, the clamp | Piece stops dead | Dull knock, once per contact, by speed | P1 |
| FM-07 | Grabbed piece has nowhere to go | 139-140, both ends 0 | Nothing | Dull knock on the first push, as FM-06 | P1 |
| FM-08 | Move made, block settles | 181-183 | 150 ms settle, count rises | Solid stone clunk, by block length | P1 |
| FM-09 | Let go without a move | 179 | Springs back | Soft clunk | P2 |
| FM-10 | Start over pressed | `handleReset`, 245 | Board resets | Shared press and a shuffle of stones | P1 |
| FM-11 | "Show me" appears | `hintUnlocked`, 277 | Button appears | One soft bell | P1 |
| FM-12 | "Show me" pressed | `handleHint`, 254 | Block pulses | Gentle sparkle, as SL-12 | P1 |
| FM-13 | "Show me" finds no move | 256 | Nothing | Neutral tap | P3 |
| FM-14 | Way opens for the fish | `clearing`, 195, 300 ms | A short wait | Rising two notes | P1 |
| FM-15 | Fish swims to the gap | `swimming`, 228, 450 ms | Fish and wake | Swish and rising bubbles | P2 |
| FM-16 | Fish escapes past the wall | `escaping`, 237, 950 ms | Fish fades out | Larger splash and bubbles | P1 |
| FM-17 | "Free!" card | `done`, 497 | Card pops | Fanfare | P1 |
| FM-18 | Solved in the fewest moves | 508 | Text only | Optional extra sparkle on the fanfare; needs a decision (Q4) | P3 |
| FM-19 | Next puzzle pressed | `handleFinish`, 261 | Button press | Shared button press (S3) | P1 |

Free Me has no fail or Replay today, so it needs no losing sound.
When the resident drags the fish out by hand, the round goes straight to `escaping` (185), so FM-16 must not depend on FM-14 or FM-15 having played.

## 8. Shared work before any game

| ID | Missing | Why | Priority |
|---|---|---|---|
| S1 | A shared sound lifecycle | Context start, touch unlock, pause, mute and stop live inside `BaggageSort/sound.ts` and `useBaggageSound.ts`; five copies would drift | P1 |
| S2 | `paused` for four games | `GameShell` passes it only to `OWN_CHROME_GAMES` (`GameShell.tsx:133`, 420); without it, loops play on behind the exit dialog | P1 |
| S3 | Interface sounds that outlive the board | Boards remount each round and `stop()` closes the context, so a Continue press is cut off; a paused board suspends it, so the exit dialog would be silent | P1 |
| S4 | A common cue set | Press, refuse, climbing chime, wrong, fanfare, warm close, round lost, sparkle and card whoosh should mean the same thing in every game | P1 |
| S5 | A sound button in four games | Those boards can only be muted from Settings | P1 |
| S6 | Exit button and exit dialog | Open, stay and leave are all silent | P2 |
| S7 | Continuous music across rounds | Each round makes a new context, so music would restart from bar one | P2 |
| S8 | Separate music and effects settings | There is one switch, `soundEnabled`; muting the music also mutes the feedback | P3 |
| S9 | Cue tests | Baggage Sort's 11 sound tests cover the lifecycle, not whether an action plays its cue | P2 |
| S10 | Background music per game | `lounge.ts` is the only track | P3 |

Three games need care over where a cue is fired:

- **Tiffin Time** runs `tick` and `tapDish` inside `setState` updaters (`index.tsx:131`, 137). Updaters must stay pure and React may run them twice, so cues should come from comparing the old and new state in an effect, or from events the model returns.
- **Free Me** commits moves on pointer up, so FM-05 and FM-06 must remember the last cell and contact, or they would fire on every pointer move.
- **Station Master** skips its run animation under reduced motion, so cues should follow the event and not the animation, or it would repeat BS-06.

## 9. Rules for every sound

- **R1. Never give the answer away.** In Shopping List, right and wrong picks sound identical until DONE. In Station Master, no sound varies by colour or position, or it becomes a second memory cue. In Spot Focus, nothing sounds before a tap.
- **R2. Keep study time quiet.** Music and ambience during the Shopping List and Station Master study and hold windows could interfere with memory, so start them off or ducked. This is a research question (Q1).
- **R3. Sound is never the only signal.** Many residents will have hearing loss or the sound off, so each cue needs something to see. SF-04, SL-14 and SM-16 have no visible result today.
- **R4. Keep important cues low and mid.** Age-related hearing loss takes the high frequencies first, so a P1 cue should not depend on energy above about 3 kHz.
- **R5. Limit overlap.** One cooking loop, at most one warning at a time, and P1 cues lower the background.
- **R6. No alarms or buzzers.** Errors stay soft, as in Baggage Sort.
- **R7. Reduced motion does not mean reduced sound.**

## 10. Decisions needed

| # | Question | Suggested answer | For |
|---|---|---|---|
| Q1 | May music or ambience play during study and hold in the memory games? | No, until the research team agrees | Research |
| Q2 | Should a wrong tap in Spot Focus be heard? Today the card only presses, with no sign that it was wrong, and feedback may change how residents tap and so what the score measures. | Soft neutral tap plus a small visual | Owner, Research |
| Q3 | Should Tiffin Time warn by sound (TT-08, TT-09, TT-17)? It makes the game easier, and scores before and after may not compare. | Yes, and record the version it changed in | Owner, Research |
| Q4 | Should Free Me reward the fewest moves with sound? | No; "Free!" is enough | Owner |
| Q5 | Synthesised or recorded sounds? Trains, sizzles and water are harder to synthesise than bells and thuds. | Synthesise first; record only what does not convince by ear | Owner |
| Q6 | Does every game get music, or only ambience? | Ambience only for the memory games | Owner |

## 11. Suggested order

1. **Shared work**: S1 to S5, and fix BS-06 while moving the lifecycle out.
2. **Station Master**: its sound button already promises sound.
3. **Free Me**: closest to the drag-and-drop cues that exist.
4. **Shopping List**: mostly single taps; SL-17 needs new timing.
5. **Spot Focus**: few cues, but Q2 comes first.
6. **Tiffin Time**: the most cues and the hardest mix; Q3 comes first.

In each game, do the P1 rows first; P2 and P3 can follow after a listening test on a real tablet.

## 12. Found along the way, not fixed

These are not sound items, but they came up while reading.

- **Three games keep running behind the exit dialog.** Tiffin Time's patience and cooking, Spot Focus's 45 s timer and find times, and Shopping List's hold all continue, because only own-chrome games receive `paused`.
- **Free Me treats a cancelled touch as a real move**: `onPointerCancel` calls `handlePointerUp` (430).
- **Free Me lets a second finger replace the first drag**: `handlePointerDown` overwrites `dragRef` without checking for one (133).
- **`gameCatalog.ts` has a stale comment** saying six games have commissioned art; `CLAUDE.md` says seven.
