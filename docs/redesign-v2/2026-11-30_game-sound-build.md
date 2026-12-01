# Game Sound Build

**Date**: 2026-11-30
**Content Type**: Progress report
**Version**: v1.45.0, not committed
**Built from**: `2026-11-30_game-sound-gap-list.md`
**Approach**: the mix, chosen by the user: synthesised cues, public-domain clips where they fit, and a short list of recordings to download by hand

## 1. What was built

- Shopping List, Station Master, Spot Focus, Tiffin Time and Free Me have sound.
- One shared lifecycle in `src/lib/audio/soundCore.ts`; Baggage Sort moved onto it with its approved sounds unchanged.
- Button and exit-dialog sounds that are not cut off when a board closes.
- A sound button in the four games that had none, and Station Master's button now has something to control.
- `/dev/sounds` on the dev server plays every cue.
- Baggage Sort keeps its sounds under reduced motion (BS-06).

## 2. Not heard

No sound has been listened to: levels, realism and the clips' sections were set from numbers and spectrograms.
Start with `/dev/sounds`, then a real tablet.

## 3. Recorded clips

Three public-domain clips from Wikimedia Commons, about 37 KB in all: train whistle, train running, stone scrape.
Credits are in `audio-credits.md`.

**Worth downloading by hand** (CC0 only, mono, under 2 s, mp3).
Until then the synthesised version plays.

| Sound | Cue it improves | Search for |
|---|---|---|
| Frying sizzle, loopable | Tiffin `sizzle`, `cook` | "frying pan sizzle" |
| Counter bell | Tiffin `guest` | "service bell single" |
| Splash and bubbles | Free Me `escape`, `swim` | "small water splash" |
| Single stone slab sliding | Free Me `scrape`; the current clip is gravel | "stone drag" |
| Shop door bell | Shopping List `shopBell` | "shop door bell" |
| Paper rustle | Shopping List `rustle` | "paper rustle short" |

The audio sites that have these restrict or refuse automated downloads, which is why they are on this list.

## 4. Off until someone decides

The switches are in `src/lib/audio/decisions.ts`.

| Switch | Question | Rows it holds back |
|---|---|---|
| `memoryStudySound` | Q1 | SL-04, SM-01, and SM-04 and SM-05 for the first train |
| `spotFocusWrongTap` | Q2 | SF-04, SF-05 |
| `tiffinWarnings` | Q3 | TT-06, TT-08, TT-09, TT-17 |

TT-06 (the sizzle) was not in Q3.
It stops the moment a dish is ready, so it is a ready warning too.

Four short transition sounds do play close to study time and should be part of Q1: SL-01, SL-03, SM-02 and SM-03.

## 5. Not built

| Row | Why |
|---|---|
| SF-02, TT-15, TT-16 | The gap list recommends none |
| SF-14, S7, S8, S10 | Music, background and separate volume: wait for Q6 |
| FM-18 | Q4 suggests no |
| BS-01 to BS-05, BS-07 | Baggage Sort's sound was approved as it is |
| R5, lowering the background under P1 cues | Backgrounds are quiet; judge by ear first |

## 6. Behaviour that changed besides sound

- Shopping List's result badges land 160 ms apart instead of 60 ms, so their notes can be told apart. A 12-item card takes about 2 s.
- Shopping List's hint glow ends when DONE is pressed, so its closing sound cannot play over the result.
- Tiffin Time's cooking dishes are `aria-disabled` instead of `disabled`, so a tap on one is heard. The model still ignores it.
- The offline download now includes mp3 files.

## 7. Checks for the smoke test

1. Each game: sound on, off from the board, off from Settings.
2. Exit dialog and hidden tab: everything stops, and resumes on return.
3. First sound after a cold start on an iPad.
4. Continue and Replay are heard in full.
5. The sound button on a phone and a tablet: it overlaps nothing that needs tapping.
6. Two or three rounds in a row: no clicks, no build-up, no slowdown.
