# Tracking plan

**Date**: 2026-12-03
**Content Type**: Documentation

Every event the app records, from event schema version 1 (app v1.47.0).
The code's source of truth is `src/lib/telemetry/events.ts`; a test fails if this table and that file list different events.
Design: `docs/superpowers/specs/2026-12-02-round-data-outbox-design.md`.

## How events travel

1. `track()` writes the event to the device's `outbox` table first, stamped with the moment it happened.
2. A sender delivers due events to Amplitude (HTTP V2 API) and marks them sent only when Amplitude confirms.
3. Offline, events wait and are retried with growing gaps of up to an hour. Nothing unsent is ever deleted.
4. Live site (`rapha-rx.vercel.app`) → the production project. Preview builds and local machines → the test project only, and nothing is sent if no test key is set.

## Properties on every event

| Property | Type | Meaning |
|---|---|---|
| `event_schema_version` | number | This plan's version (1) |
| `app_version` | text | App version, from `package.json` |
| `env` | text | `production`, `preview` or `local` |
| `test_profile` | yes/no | The resident profile is a test profile. Always no on device events |
| `ledger_date` | YYYY-MM-DD | The app's day: midnight India time from v1.50.0 (05:30 IST before). A game visit keeps the day it started, even past midnight (at most the rest of that category's 10 minutes). Build day charts on this, not on event time |
| `prescriber_id` | text | The "Recommended by" choice. Not a care home (that comes with the identity work) |
| `language` | text | `en`, `hi` or `kn` |
| `scope` | text | `resident` (carries the resident id) or `device` (carries none) |
| `sent_at` | ms | When the device sent it. Compare with event time to spot a wrong device clock |

Amplitude fields: `user_id` is the internal profile id (never changes, even when study IDs arrive); `device_id` is the install id, or `dev-<install id>` on device events; `insert_id` is the event id; `time` is when it happened.

## Events

| Event | Fires when | Properties | Scope | Sent |
|---|---|---|---|---|
| `app_opened` | The app starts | none | resident if signed in, else device | yes |
| `profile_created` | Signup creates a profile | `language` | resident | yes |
| `signed_in` | A profile becomes active | `via`: `signup` or `signin` | resident | yes |
| `category_started` | The first credited second of a category that day | `category` | resident | yes |
| `round_started` | A game board appears | see Round fields | resident | yes, except level-jumper rounds |
| `round_ended` | A round finishes, is left, or is found interrupted | see Round fields | resident | yes, except level-jumper rounds |
| `help_started` | A helper taps the level plate 4 times; the rest of the round is helped | `round_id`, `game_id`, `ladder_level` or `score_level`, `round_seconds` (board seconds at the tap) | resident | yes, except level-jumper rounds |
| `game_intro_exited` | Back from a game's intro or title screen | `game_id`, `screen`: `intro` or `title` | resident | yes |
| `category_completed` | A category reaches its 10 minutes | `category`, `seconds_in_category`, `games_played` (list) | resident | yes |
| `day_completed` | The third category completes | `games_played` (list) | resident | yes |
| `unlock_seen` | Home plays a category's unlock | `category` | resident | yes |
| `scorecard_viewed` | The score card's scores load | `game_id`, `category`, `scores` (skill → 0-100, as shown), `scoring_version` | resident | yes |
| `summary_viewed` | The 10-minute summary's rings load | `category`, `scores` (skill → 0-100, as shown), `scoring_version` | resident | yes |
| `free_play_game_selected` | A Free Play tile is picked | `game_id` | resident | yes |
| `settings_changed` | A setting changes | `setting`, `new_value` | resident | yes |
| `prescriber_changed` | "Recommended by" changes in Settings | `from`, `to` | resident | yes |
| `app_error` | An uncaught error or rejected promise | `message`, `source`, `stack_head` (each cut to 300 characters) | resident if signed in, else device | yes |
| `device_status` | App start, then once a day | `unsent`, `rejected`, `held`, `oldest_unsent_age_s`, `storage_used_mb`, `storage_quota_mb`, `persisted` | device | yes |
| `home_screen_gate_shown` | The welcome page appears in a phone or tablet browser tab | `context`: `ios-browser`, `android-browser` or `in-app` | device | yes |
| `home_screen_prompt_result` | The Android add-to-home-screen pop-up closes, or the button finds none | `outcome`: `accepted`, `dismissed` or `unavailable` | device | yes |
| `app_installed` | Android reports the icon was added | none | device | yes |
| `home_screen_continue_in_browser` | On Android, the resident chooses to use the app in the browser instead of adding it | none | device | yes |
| `pp_trial_completed` | Picture Postcard trial ends | the game's own fields | resident | no, kept on the device |
| `pp_trial_abandoned` | Picture Postcard trial left | the game's own fields | resident | no, kept on the device |
| `pp_level_completed` | Picture Postcard level ends | the game's own fields | resident | no, kept on the device |

## Round fields

`round_started` carries the first group; `round_ended` carries both.

| Property | Type | Meaning |
|---|---|---|
| `round_id` | text | Unique per round; also the Amplitude `insert_id`. Dedupe on it in every chart and export |
| `game_id`, `category` | text | The game and its category (`memory`, `attention`, `executive`) |
| `bucket` | text | `core` (inside the 10 minutes), `extra` (after it, or Free Play), `test` (level jumper; never sent) |
| `ladder_level`, `ladder_version` | number, text | Ladder games only |
| `difficulty_score`, `score_level` | number | Other games: the 0-1 score and its 1-10 band |
| `visit_id`, `round_in_visit` | text, number | Rounds played in one visit to a game |
| `day_complete_at_start` | yes/no | All three categories were already done |
| `end_state` | text | `finished`, `left` (exit confirmed) or `interrupted` (app closed or navigated away) |
| `completed`, `outcome` | yes/no, text | The game's own result; `outcome` is `clear`, `hold` or `fail` where the game has one |
| `second_trip` | yes/no | Shopping List's second trip |
| `started_at`, `ended_at` | ms | Board appeared, round ended (interrupted: last sign of life) |
| `board_seconds` | number | Seconds the board was on screen and visible |
| `idle_seconds` | number | Of those, seconds with no touch in the previous 30 s, outside study phases. These seconds do not count toward the 10 minutes |
| `touches` | number | Taps on the board |
| `category_seconds_before`, `category_seconds_after` | number | The category's credited seconds when the round started and ended |
| `completed_category` | yes/no | This round took the category past 10 minutes (the overrun is `category_seconds_after` − 600) |
| `metrics_version`, `scoring_version` | number | Version of this game's metrics and of the scoring formulas |
| `metrics_json` | text | The game's full metrics, for re-deriving scores |
| `helped` | yes/no | A helper took over the round (4 taps on the level plate). Helped rounds are never scored, never move the level, and earn no board time after the tap |
| `helped_at_s` | number | Board seconds into the round at the tap; only on helped rounds |
| `m_<name>` | number, yes/no or short text | Each top-level metric as its own field, e.g. `m_first_try_correct` |

## Rules for analysis

- Count residents' play with `bucket = core`, `end_state = finished`, `env = production`, `test_profile = false`.
- Leave out `helped = true` rounds when judging a resident's own play. A `helped_at_s` close to the round's length means the taps came at the very end, for example on a result card.
- Day charts use `ledger_date`. Set the Amplitude project time zone to Asia/Kolkata for everything else.
- Weeks run Monday to Sunday, India time (care homes, 2026-12-08). The goal is three full sessions a week; every day may count.
- Amplitude drops a repeated `insert_id` from the same device for 7 days only, so dedupe on `round_id`.
- Researcher exports replace `user_id` with pseudonymous IDs: with few residents per home, a home and a date could identify someone.
