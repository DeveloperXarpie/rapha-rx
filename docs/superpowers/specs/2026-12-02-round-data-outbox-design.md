# Round data: save every round, send it reliably

**Date**: 2026-12-02
**Content Type**: Design
**Status**: approved 2026-12-03; built in v1.47.0 (plan `docs/superpowers/plans/2026-12-03-round-data-outbox.md`)
**Basis**: code at `75a5bc1` (v1.46.0); launch plan `docs/2026-12-01_launch-readiness-jan-1.md` (B2, B7, B9, B10, B12, B13).

## 1. Intent

Residents start on 1 January 2027 (200-300 across several care homes; one home first).
Today a round is saved only on the device, only when it counts for the 10 minutes, and with too little detail to analyse later.
Nothing uploads it, and the analytics queue deletes events without checking they arrived.

After this work, every round a resident plays reaches the team's analytics tool exactly once, with the right person, the right time and enough detail to tell core play from extra play, finished rounds from abandoned ones, and level 1 from level 20.
The team works from those dashboards; researchers get exports on request.

## 2. Decisions already made (by the user)

- Destination: Amplitude and/or PostHog. Which tool holds what is not final.
- Approach A: an outbox on the device. Every round is saved locally first; a sender ships unsent rows to the tool and marks them sent only when the tool confirms.
- Each round carries level, versions and end state.
- Test play is kept out of resident data in three ways (section 5).
- The user tests on a phone; "device" below means any phone or tablet running the app.

## 3. Goals, non-goals, anti-goals

**Goals**
1. Every round is recorded: core, extra and test, finished, left and interrupted.
2. Every recorded round (except debug-jumper rounds) is delivered to the analytics tool exactly once, even after days offline.
3. Each event carries the moment it happened, not the moment it was sent.
4. All analytics events go through the same outbox (fixing B7), under one renamed, typed event set (section 8).
5. The team can see, per device, how much is still waiting to be sent, and when the app crashes.
6. The launch plan's minimum dashboards can be built from the events alone, except "who has not played", which needs a resident list from the identity work.

**Non-goals** (separate work, later)
- Study IDs, care home field, sign-in changes, removing names from Firebase (identity work).
- Pausing the 10-minute clock when idle (Q6). This work only records idle seconds.
- Building the dashboards themselves.
- A Firebase or server-side archive (approach C). Can be added later as a second destination.
- A staff demo mode.

**Anti-goals** (failure even if it "works")
- A round counted twice, or silently lost.
- Test play mixed into residents' numbers.
- A resident's name, or any free text they typed, in any event.
- Any change to what counts toward the 10 minutes, to the ladders, or to today's skill scores.

## 4. The round record

The existing Dexie table `roundLog` grows into the full record. New Dexie `version(6)`; earlier versions untouched.
Field names below are the device's (camelCase, like the rest of the code); the events sent use snake_case (section 8).

| Field | Meaning |
|---|---|
| `roundId` | Random UUID made when the round starts. Also the dedupe key at the tool |
| `userId` | Today's internal profile ID (unchanged; identity work replaces it later) |
| `testProfile` | True when the profile was created as a test profile (section 5) |
| `date` | Ledger date, the same UTC date the session uses today |
| `category`, `gameId` | As today |
| `bucket` | `core`, `extra` or `test` (section 5) |
| `endState` | `open` while playing, then `finished`, `left` or `interrupted` (section 6) |
| `completed`, `outcome` | The game's own result: `completed` flag and, where the game has one, `clear` / `hold` / `fail` |
| `ladderLevel`, `ladderVersion` | For ladder games |
| `difficultyScore`, `scoreLevel` | For score games: the 0-1 score and its 1-10 band |
| `secondTrip` | Shopping List's second trip |
| `appVersion` | `package.json` version, baked in at build time |
| `env` | `production`, `preview` or `local`, from the host name |
| `installId` | Random ID made once per app install, kept in Dexie |
| `startedAt`, `endedAt`, `lastAliveAt` | Epoch ms |
| `boardSeconds` | Seconds this round credited to the clock (same rule as the ticker) |
| `idleSeconds` | Of those, seconds with no touch in the previous 60 s |
| `touches` | Pointer-downs on the board |
| `metrics` | The game's own metrics, as today |
| `sentAt`, `sendState`, `attempts`, `lastError` | Outbox bookkeeping (section 7) |

The old `at` field becomes `endedAt`. Existing rows are migrated: `bucket: 'core'`, `endState: 'finished'`, `endedAt: at`, a fresh `roundId`, and `sendState: 'held'`, which the sender never picks up.
The user confirmed (2026-12-02) that nobody outside the team has used the app, so everything already on a device is test play: it stays on the device for scoring history and is never sent. The dashboards start clean.

**Scoring must not change.** Today the log holds only finished core rounds, and `getRounds`, `getPreviousSessionRounds` and `getRecentSessionRounds` assume that.
All three filter to `bucket === 'core' && endState === 'finished'`, and a test pins that the scorecard and summary give the same numbers as before for the same play.
Whether left rounds should affect scores (B9, Free Me "leaving is a fail") is a research question, not part of this work.

## 5. Buckets and test play

`bucket` and `date` are decided once, when the round starts (my call: today `addRound` reads them at the end, which differs only for a round that spans 05:30 IST).

1. `test` only if the round came from the level jumper (`debug`, already flagged in `GameShell`).
2. otherwise `core` if `countsForSession` says so (the open category, not yet completed).
3. otherwise `extra` (a completed category, or Free Play after the day).

A test profile's rounds keep `core` / `extra`, so its scorecard and summary work and it can check the split. `testProfile` and `env` keep that play out of resident numbers (my call, after review: a `test` bucket would have left test profiles with empty scorecards).

What is sent where:

| Case | Stored on device | Sent |
|---|---|---|
| Level-jumper round | Yes | Never |
| Test profile, live site | Yes | Yes, with `testProfile: true` |
| Any play on `localhost` or a Vercel Preview | Yes | Only to the test destination (a separate key); not sent if none is set |
| Resident, live site | Yes | Yes |

**Test profiles** (user's choice, 2026-12-02: hidden, not a "Recommended by" option).
- Five taps on the version label on the opening screen (Splash) reveal "New test profile". It runs the normal signup with `testProfile: true`, so nothing is sent as a resident first.
- Signing back in works as for anyone; the sign-in list shows a "TEST" tag on test profiles.
- An existing profile cannot be turned into a test profile.
- The level jumper and the developer shortcuts that mark a day complete work only on test profiles. In `npm run dev` they stay available as today.

## 6. End states

- **finished**: `handleLevelComplete` ran.
- **left**: `confirmExit` ran (the resident tapped exit and confirmed). Free Me's leave outcome goes in `outcome`.
- **interrupted**: anything else.

How each is caught:
1. When `GameShell` mounts, it writes the row with `endState: 'open'`.
2. While open, `lastAliveAt`, `boardSeconds`, `idleSeconds` and `touches` are updated every 10 s, alongside the existing 10 s session write.
3. When `GameShell` unmounts with the row still open (browser back, an in-app navigation), the row becomes `interrupted` with `endedAt` = now.
4. When the page dies (tab closed, phone locked and the browser killed it, crash), the row stays `open`. On the next app start, every `open` row becomes `interrupted` with `endedAt = lastAliveAt`.

A row is never sent while `open`.

## 7. The outbox and sender

**One outbox for everything.** A new Dexie table `outbox` holds events to send: `{ eventId, name, time, userId, installId, props, sendState, attempts, nextAttemptAt, lastError, sentAt }`.
- A round's end writes its `roundLog` row and a `round_ended` outbox event in one Dexie transaction, with `eventId = roundId`.
- `track()` writes to the outbox instead of calling the SDK directly, stamping `time` when called. It becomes typed (section 8). `pendingEvents` is retired by the migration; what it holds is pre-launch test play (user, 2026-12-02) and is dropped, not sent.
- Every event follows the same rules as rounds: a level-jumper round's events are not sent, `localhost` and Preview go only to the test key, and test profiles are tagged.
- Picture Postcard's events (`pp_*`) are kept on the device and never sent (user, 2026-12-02).

**The sender** is a small module with no React in it:
- Runs on app start, on `online`, when the page becomes visible, after each round ends, and every 60 s while online.
- Only one sender at a time across tabs (`navigator.locks`; fall back to a Dexie lease row where unsupported).
- Takes the oldest due events in batches and hands them to the destination adapter.
- Marks events `sent` only on the adapter's confirmation.
- On a network error or a 5xx/429, retries the batch with exponential backoff, capped at 1 hour. Never deletes.
- On an event the tool rejects as invalid, marks that event `rejected` with the reason, keeps it, and carries on with the rest.

**Destination adapters.** One interface:

```ts
send(events: OutboxEvent[]): Promise<{ accepted: string[]; rejected: { eventId: string; reason: string }[]; retry: boolean }>
```

- Amplitude first, because it is already in the app and the user is on its free plan: HTTP V2 API, at most 2,000 events and under 1 MB per request, `insert_id = eventId`, `time = event time`, `device_id = installId`.
  - Amplitude ignores a repeat `insert_id` from the same `device_id` within 7 days ([HTTP V2 docs](https://amplitude.com/docs/apis/analytics/http-v2)). So `installId` must never change for an install, and repeats after 7 days are possible. Every chart and export also dedupes on the `round_id` event property.
  - A 200 response counts repeats it later ignores ([batching guide](https://amplitude.com/docs/apis/analytics/http-api-batching-retries)); on a 5xx or network error, resend with the same `insert_id`s.
  - Resident events always carry `user_id`. Device events (`app_opened` before sign-in, `device_status`, `app_error` before sign-in) carry no `user_id` and are told apart by `scope: 'device'`, so a shared device's history is never credited to a resident. The app never calls identify or alias.
  - User properties go in `user_properties`, not `event_properties`. They are "latest value" only; analysis uses the frozen copies on each event (section 8).
- PostHog is not in this work (my call): it is added once the user decides which tool holds what, using its batch capture endpoint, `uuid = eventId`, `timestamp = event time`, `distinct_id = userId`. The adapter interface is what makes that a small addition.
- This work ships one destination. Splitting events between tools by name comes with the PostHog adapter.
- Keys come from build-time env vars, with separate test keys for non-production hosts.

**Backlog visibility.** A `device_status` event goes out once a day and on app start, carrying unsent count, oldest unsent age, rejected count, app version and storage estimate.

**Keeping data on the device.** Call `navigator.storage.persist()` once (B12). Sent outbox events are pruned after 30 days; `roundLog` rows are kept, as scoring needs history.

## 8. Event names and fields

Added after an analytics-taxonomy review (2026-12-02). No dashboards exist yet, so the existing events are renamed now; after launch it would split the history.

**Conventions.** snake_case for event and property names. No `session_*` names, since both tools have their own meaning for "session". Every event is typed in one map from event name to properties, replacing `track(eventName: string, props: Record<string, unknown>)`; a unit test checks every payload against it.

**Event set.**

| Event | Fires when | Replaces |
|---|---|---|
| `app_opened` | App start, after boot | (new) |
| `profile_created` | Signup creates a profile | same name, fixed props |
| `signed_in` | A profile becomes active (signup or sign-in) | `session_started` |
| `category_started` | First credited second in the open category | (new) |
| `round_started` | `GameShell` mounts | `game_started` |
| `round_ended` | The round leaves `open` (section 6) | `level_completed`, `level_not_completed`, the shell's `session_interrupted` |
| `game_intro_exited` | Back from the intro or title screen | `session_interrupted` with `levelId: intro/title` |
| `category_completed` | The ledger completes a category; carries the skill scores shown on the scorecard and `scoring_version` | same name |
| `day_completed` | The third category completes, from the ledger | (new) |
| `unlock_seen`, `scorecard_viewed`, `summary_viewed` | Those screens show | `session_ended` (was the summary view) |
| `free_play_game_selected` | A Free Play tile is picked | (new) |
| `settings_changed`, `prescriber_changed` | As today | props renamed |
| `app_error` | `window.onerror`, `unhandledrejection`, a React error boundary | (new) |
| `device_status` | App start and daily (section 7) | (new) |

**On every event.** `event_schema_version`, `app_version`, `env`, `test_profile`, `ledger_date` (the app's day, which changes at 05:30 IST), `sent_at` (set by the sender, to spot wrong device clocks), `prescriber_id`, `language`, `scope` (`resident` or `device`).
- `careHomeId` holds the prescriber today (`SignupScreen.tsx:89`), so it becomes `prescriber_id`. `care_home_id` is left for the identity work.
- Day charts use `ledger_date`. Set the Amplitude project time zone to Asia/Kolkata for everything else.

**On `round_ended`, beyond section 4.** `round_id` (also the `insert_id`), `category_seconds_before`, `category_seconds_after`, `completed_category` (this round crossed 10:00, for the launch plan's Q5 overrun), `visit_id`, `round_in_visit`, `day_complete_at_start`, `metrics_version` (per game), and the metrics split in two:
- a small flat set of named number fields per game, the ones the 12 skills use, which chart directly;
- the full `metrics` as one JSON string, for re-deriving scores later.

**Versions.** `event_schema_version` (this taxonomy), a new `SCORING_VERSION` constant in `src/lib/scoring/`, `metrics_version` per game, plus the existing `ladderVersion` and app version.

**Identity rule for the future.** `user_id` stays the internal UUID for good. Study ID and care home arrive later as properties. Amplitude cannot re-key a user, so switching `user_id` at identity time would split every resident in two.

**Tracking plan.** A tracking plan in `docs/` lists each event with its trigger, properties, types, required flag, destination and version. It is generated from, or tested against, the typed map, so the two cannot drift.

**Volume.** Amplitude's free plan allows 2 million events a month ([pricing](https://amplitude.com/docs/en/pricing)). At 300 residents, around 20 rounds a day each, this set comes to roughly 0.5 million a month. The old set, with three events per round, would have been about double. `device_status` is the only timed event.

**For researcher exports.** Export with pseudonymous IDs, not the raw `user_id`: with few residents per home, a home and a date could identify someone.

## 9. Approaches considered

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | Our own outbox on the device; sender per tool; mark sent on confirmation | Most code (a few hundred lines plus tests). Confirmed delivery in both tools, backlog visible, tool-agnostic, no server |
| B | Hand rounds to the Amplitude or PostHog library and let its queue retry | Least code. Libraries give up after their retry limit, PostHog's gives no confirmation, backlog invisible, redone if the tool changes |
| C | Write to Firebase (offline queue built in), forward server-side | Central archive owned by us. Needs a server job, Firebase's paid plan and access rules; two systems three weeks before launch |

The user chose A. C remains the path if long-term retention in the analytics tool proves too short.

## 10. Constraints

- Works offline for days; nothing is lost when the browser is killed mid-round.
- Dexie schema changes only through a new `version()` block.
- Unit tests run in node with `fake-indexeddb` and no DOM: every rule (bucket, end state, recovery, migration, outbox states, adapter payloads) lives in plain modules with tests. React wiring is checked by hand.
- The day boundary stays the UTC date (B14 is separate).
- No names or typed text in events. `userId` is the internal UUID.
- The release protocol in `CLAUDE.md` applies: lint no new errors, tests, build, version bump (minor).

## 11. How we'll know it works

On the user's phone, against a test key:
1. Play rounds in all three categories plus Free Play, leave one round, close the app mid-round once.
2. Do it again with wifi and mobile data off, across a reload; turn the connection back on.
3. In the tool, every round appears once with the right bucket, end state, level, version and play time; the closed round shows as interrupted.
4. The scorecard and summary show the same numbers as before for the same play.
5. Every event in the tool matches the tracking plan; no old event names arrive; events from Preview reach only the test project.
6. Rounds played before and after 05:30 IST land on the right `ledger_date`.

## 12. Left to the builder

- Batch sizes and payload limits per tool.
- Exact backoff numbers within the 1-hour cap.
- How the touch counter attaches to the board (one listener on the play box is expected).
- File layout under `src/lib/` (suggested: `src/lib/outbox/`).

## 13. Changes made while building (v1.47.0)

- The scores the resident saw ride on `scorecard_viewed` and `summary_viewed`, where they are computed, not on `category_completed`: the store completes a category before the round log is read.
- No Dexie lease for the sender: Web Locks across tabs plus one run at a time in each page.
- No React error boundary: `window` error and `unhandledrejection` listeners catch React's uncaught errors in production builds.
- `ladder_version` is text (`'0.5'`), as the existing `LADDER_VERSION` constant is.
- A round the page died in reports `category_seconds_after` equal to `category_seconds_before`; its own time is in `board_seconds`.
- A failed send ends that run; the rest wait for the next one (at most a minute online).
- `summary.ts` ordered games by the old `at` field, which new rows lack; it now uses the round's end time.
- After the final review: on a 400 that names some events, those are rejected and the rest are resent at once (Amplitude stores none of a 400 batch); silenced events count as rejected; a 400 that names no event (such as a wrong key) is retried, never rejected.
- A round on screen holds the Web Lock `round:<id>`; start-up recovery skips rounds whose lock is held, so opening a second tab no longer interrupts a round in the first.
- `device_status` goes out on every app start as well as daily.
- A round keeps its own resident's prescriber and language, so one recovered while someone else is signed in is reported correctly.
- A round's board and idle seconds pause for the exit dialog, a hidden tab and the rotate screen. (The 10-minute clock pauses for the first two, not the rotate screen.)
- Idle pause (owner, 2026-12-03): 30 s without a touch stops the 10-minute clock and counts as an idle second, except in study phases (`idleClock.ts`). This replaces the 60 s in section 4.

## 14. Open, owned by the user

- Amplitude production and test keys (two projects), with the time zone set to Asia/Kolkata. Free plan (user, 2026-12-02).
- Amplitude's free-plan data retention and export limits: not found in its public pricing (2026-12-02); check in the account before researchers depend on it.
- PostHog: not registered yet. Which tool holds what is decided later; the PostHog adapter comes then.
- Which per-game number fields the researchers want flat (section 8). The builder starts with the inputs to the 12 skills in `src/lib/scoring/measures.ts`.
