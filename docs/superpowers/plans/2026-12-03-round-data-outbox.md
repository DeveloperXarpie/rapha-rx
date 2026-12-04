# Round Data Outbox Implementation Plan

**Date**: 2026-12-03
**Content Type**: Implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every round and app event is saved on the device first and delivered to Amplitude exactly once, under one renamed, typed event set.

**Architecture:** Pure modules under `src/lib/telemetry/` hold every rule (environment, event catalogue, round record, outbox states, Amplitude payloads, sender). Dexie `version(6)` grows `roundLog`, adds `outbox` and `meta`, and retires `pendingEvents`. `track()` becomes a typed write to the outbox; a sender ships due events to Amplitude's HTTP V2 API and marks them sent only on confirmation. React files only call these modules.

**Tech Stack:** React 18, TypeScript, Dexie, Zustand, Vitest (node, `fake-indexeddb`), Amplitude HTTP V2 API via `fetch`.

**Spec:** `docs/superpowers/specs/2026-12-02-round-data-outbox-design.md`

## Global Constraints

- Baseline before this work: lint 29 problems (28 errors, 1 warning); tests 1,004 passing. Lint must not rise; all tests pass; `npm run build` passes.
- Dexie: add `version(6)` only; never edit versions 1-5.
- Tests live in `src/**/__tests__/**/*.test.ts`, node environment, no DOM. Dexie tests import `fake-indexeddb/auto`.
- Event and property names are snake_case. No event name starts with `session_`.
- No names or typed text in any event. `user_id` is the internal profile UUID.
- `installId` never changes for an install (Amplitude dedupes `insert_id` per `device_id` for 7 days).
- Amplitude limits: at most 2,000 events and under 1 MB per request; this plan uses batches of 200.
- Backoff on retry: `min(5 s × 2^attempts, 3600 s)`. Nothing is ever deleted unsent, except held rows older than 30 days.
- Scoring must give identical numbers for the same play: it reads only `bucket === 'core' && endState === 'finished'`.
- Production host is `rapha-rx.vercel.app`. Keys: `VITE_AMPLITUDE_KEY` (production), `VITE_AMPLITUDE_TEST_KEY` (preview and local). No key for the environment means events stay `unsent` and wait.
- Release: version 1.47.0 (minor). No commit unless the user asks (harness rule); the release protocol's checks still run.

## Review Focus

1. **A round that is still open when the page dies.** On next start it must become `interrupted` with `endedAt = lastAliveAt` and be sent once. Test in Task 7.
2. **A double tap on a round's end, or a finish followed by unmount.** The round closes once, with one outbox event. Test in Task 7 (`closeRound` is a no-op unless `open`).
3. **Amplitude rejects some events in a batch (400 with invalid indices) or the batch is too large (413).** Valid events are marked sent, invalid ones `rejected`, and a 413 halves the batch. Tests in Task 5 and Task 6.
4. **Two tabs or a resumed tab running the sender at once.** Only one sends. Test in Task 6 (single-flight).
5. **A test signup using a resident's name.** It must create a separate test profile, not sign in as the resident. Test in Task 11.

---

### Task 1: Environment, versions and install ID

**Files:**
- Create: `src/lib/telemetry/env.ts`
- Test: `src/lib/telemetry/__tests__/env.test.ts`
- Modify: `src/lib/db.ts` (only the `meta` table, which Task 3 declares; Task 1 may stub `getInstallId` against an in-memory fallback until Task 3 lands, or run after Task 3)

**Interfaces:**
- Produces:
  - `type AppEnv = 'production' | 'preview' | 'local'`
  - `detectEnv(hostname: string): AppEnv` — `rapha-rx.vercel.app` → production; `localhost`, `127.0.0.1`, `::1`, private LAN IPv4 (`10.*`, `192.168.*`, `172.16-31.*`) → local; anything else → preview.
  - `APP_VERSION: string` — from `package.json` (same import as `SettingsScreen.tsx`).
  - `getInstallId(): Promise<string>` — reads `meta` row `installId`, creates a UUID v4 once, caches it in the module.

- [ ] **Step 1: Write failing tests** — `detectEnv` cases above (one assertion each); `getInstallId` returns the same value on two calls and after clearing the module cache (re-reading Dexie).
- [ ] **Step 2: Run** `npx vitest run src/lib/telemetry/__tests__/env.test.ts` — expect FAIL (module missing).
- [ ] **Step 3: Implement** `env.ts`.
- [ ] **Step 4: Run** the same command — expect PASS.

### Task 2: Event catalogue and tracking plan

**Files:**
- Create: `src/lib/telemetry/events.ts`
- Create: `docs/2026-12-03_tracking-plan.md`
- Test: `src/lib/telemetry/__tests__/events.test.ts`

**Interfaces:**
- Produces:
  - `EVENT_SCHEMA_VERSION = 1`
  - `interface EventProps` — one key per event, values below. `type EventName = keyof EventProps`.
  - `EVENT_CATALOG: Record<EventName, { scope: 'resident' | 'device' | 'either'; send: boolean; description: string }>`
  - `interface CommonProps { event_schema_version: number; app_version: string; env: AppEnv; test_profile: boolean; ledger_date: string; prescriber_id: string | null; language: string | null; scope: 'resident' | 'device' }`
  - `buildCommonProps(ctx: TelemetryContext, scope: 'resident' | 'device'): CommonProps`
  - `interface TelemetryContext { userId: string | null; testProfile: boolean; prescriberId: string | null; language: string | null; ledgerDate: string; env: AppEnv }`

Event properties (snake_case):

| Event | Props | scope | send |
|---|---|---|---|
| `app_opened` | `{}` | either | yes |
| `profile_created` | `{ language }` | resident | yes |
| `signed_in` | `{ via: 'signup' \| 'signin' }` | resident | yes |
| `category_started` | `{ category }` | resident | yes |
| `round_started` | `{ round_id, game_id, category, bucket, ladder_level?, ladder_version?, difficulty_score?, score_level?, visit_id, round_in_visit, day_complete_at_start }` | resident | yes |
| `round_ended` | `RoundEndedProps` (Task 7) | resident | yes |
| `game_intro_exited` | `{ game_id, screen: 'intro' \| 'title' }` | resident | yes |
| `category_completed` | `{ category, seconds_in_category, games_played: string[] }` | resident | yes |
| `day_completed` | `{ games_played: string[] }` | resident | yes |
| `unlock_seen` | `{ category }` | resident | yes |
| `scorecard_viewed` | `{ game_id, category, scores: Record<string, number>, scoring_version }` | resident | yes |
| `summary_viewed` | `{ category, scores: Record<string, number>, scoring_version }` | resident | yes |
| `free_play_game_selected` | `{ game_id }` | resident | yes |
| `settings_changed` | `{ setting, new_value }` | resident | yes |
| `prescriber_changed` | `{ from, to }` | resident | yes |
| `app_error` | `{ message, source, stack_head }` (message and stack cut to 300 chars) | either | yes |
| `device_status` | `{ unsent, rejected, held, oldest_unsent_age_s, storage_used_mb, storage_quota_mb, persisted }` | device | yes |
| `pp_trial_completed`, `pp_trial_abandoned`, `pp_level_completed` | `Record<string, unknown>` | resident | **no** |

Deviation from the spec, recorded in Task 12: the scores the resident saw ride on `scorecard_viewed` and `summary_viewed`, where they are computed, not on `category_completed` (the store completes a category synchronously, before the round log is read).

- [ ] **Step 1: Write failing tests**
  - every key of `EVENT_CATALOG` matches `/^[a-z][a-z0-9_]*$/` and none starts with `session_`;
  - `buildCommonProps` returns `event_schema_version: 1`, the given `env`, `test_profile`, `ledger_date`, `scope`;
  - every event name in `EVENT_CATALOG` appears in `docs/2026-12-03_tracking-plan.md` (read with `node:fs`), and every event the doc lists in its table is in the catalogue.
- [ ] **Step 2: Run** `npx vitest run src/lib/telemetry/__tests__/events.test.ts` — expect FAIL.
- [ ] **Step 3: Implement** `events.ts` and write the tracking plan (header with Date and Content Type; one table: event, fires when, properties with types, required, scope, sent, version; the common props; the dedupe and day rules from spec section 8).
- [ ] **Step 4: Run** the same command — expect PASS.

### Task 3: Dexie version 6, migration and the scoring filter

**Files:**
- Modify: `src/lib/db.ts` (types `RoundRecord`, `UserProfile`; new `OutboxEvent`, `MetaRow`; `version(6)`; `getRounds`, `getPreviousSessionRounds`, `getRecentSessionRounds`; remove `PendingEvent`)
- Create: `src/lib/scoring/scored.ts`
- Test: `src/lib/__tests__/dbV6.test.ts`, `src/lib/scoring/__tests__/scored.test.ts`

**Interfaces:**
- Produces:
  - `RoundRecord` gains (all optional on the type so pre-v6 reads type-check): `roundId, testProfile, bucket: 'core' | 'extra' | 'test', endState: 'open' | 'finished' | 'left' | 'interrupted', completed, outcome, ladderLevel, ladderVersion, difficultyScore, scoreLevel, secondTrip, appVersion, env, installId, startedAt, endedAt, lastAliveAt, boardSeconds, idleSeconds, touches, categorySecondsBefore, categorySecondsAfter, completedCategory, visitId, roundInVisit, dayCompleteAtStart`. `at` stays for old rows.
  - `UserProfile.testProfile?: boolean`
  - `OutboxEvent { eventId: string; name: EventName; time: number; userId: string | null; deviceId: string; props: Record<string, unknown>; env: AppEnv; sendState: 'unsent' | 'sent' | 'rejected' | 'held'; attempts: number; nextAttemptAt: number; lastError: string | null; sentAt: number | null }`
  - `MetaRow { key: string; value: unknown }`
  - `isScoredRound(r: RoundRecord): boolean` in `scoring/scored.ts` — `(r.bucket ?? 'core') === 'core' && (r.endState ?? 'finished') === 'finished'`
- Schema `version(6)`: `roundLog: '++id, &roundId, userId, endState, [userId+date+category], [userId+category+date]'`, `outbox: 'eventId, sendState, [sendState+nextAttemptAt], sentAt'`, `meta: 'key'`, `pendingEvents: null`.
- Upgrade: each old `roundLog` row gets `roundId` (uuid v4), `bucket: 'core'`, `endState: 'finished'`, `endedAt: at`, `startedAt: at`. Old rows are not put in the outbox (spec: held, never sent; the round log itself keeps them for scoring).

- [ ] **Step 1: Write failing tests**
  - `scored.test.ts`: `isScoredRound` true for `{}` (old row) and `{bucket:'core', endState:'finished'}`; false for `extra`, `test`, `left`, `interrupted`, `open`.
  - `dbV6.test.ts`: open a raw `Dexie('BrainTrainingDB')` at version 5 with the v5 stores, add two `roundLog` rows and one `pendingEvents` row, close; open `appDb`; rows have unique `roundId`s, `bucket 'core'`, `endState 'finished'`, `endedAt === at`; `appDb.tables` has no `pendingEvents`; `outbox` is empty.
  - `getRounds` returns only scored rows when the table also holds an `extra` and a `left` row for the same user, date and category; `getPreviousSessionRounds` skips a later day that has only `extra` rounds.
- [ ] **Step 2: Run** `npx vitest run src/lib/__tests__/dbV6.test.ts src/lib/scoring/__tests__/scored.test.ts` — expect FAIL.
- [ ] **Step 3: Implement** the schema, upgrade and filters. `getPreviousSessionRounds` filters with `isScoredRound` before choosing the last day; `getRecentSessionRounds` filters inside its `until` walk so only scored days count toward `sessions`.
- [ ] **Step 4: Run** those tests, then `npx vitest run` — all pass (scoring suites unchanged).

### Task 4: Outbox store

**Files:**
- Create: `src/lib/telemetry/outbox.ts`
- Test: `src/lib/telemetry/__tests__/outbox.test.ts`

**Interfaces:**
- Consumes: `OutboxEvent`, `appDb.outbox` (Task 3)
- Produces:
  - `enqueue(e: Omit<OutboxEvent, 'sendState' | 'attempts' | 'nextAttemptAt' | 'lastError' | 'sentAt'>, opts?: { hold?: boolean }): Promise<void>` — `sendState: hold ? 'held' : 'unsent'`. Idempotent on `eventId` (a second enqueue of the same id leaves the first).
  - `dueBatch(now: number, env: AppEnv, limit = 200): Promise<OutboxEvent[]>` — `unsent`, `nextAttemptAt <= now`, matching `env`, oldest `time` first.
  - `markSent(ids: string[], now: number): Promise<void>`
  - `markRejected(rejects: { eventId: string; reason: string }[]): Promise<void>`
  - `markRetry(ids: string[], now: number, error: string): Promise<void>` — `attempts + 1`, `nextAttemptAt = now + backoffMs(attempts + 1)`.
  - `backoffMs(attempts: number): number` — `Math.min(5000 * 2 ** attempts, 3_600_000)`
  - `prune(now: number): Promise<void>` — deletes `sent` rows with `sentAt` and `held` rows with `time` older than 30 days.
  - `stats(now: number): Promise<{ unsent: number; rejected: number; held: number; oldestUnsentAgeS: number | null }>`

- [ ] **Step 1: Write failing tests** — enqueue twice with the same id keeps one row; `dueBatch` skips held, sent, rejected, future `nextAttemptAt` and other-env rows and orders by `time`; `markRetry` twice gives `nextAttemptAt = now + 20000` after the second; `backoffMs(20) === 3_600_000`; `prune` keeps a 29-day-old sent row, removes a 31-day-old one, never removes `unsent`; `stats` counts.
- [ ] **Step 2: Run** `npx vitest run src/lib/telemetry/__tests__/outbox.test.ts` — expect FAIL.
- [ ] **Step 3: Implement** `outbox.ts`.
- [ ] **Step 4: Run** — expect PASS.

### Task 5: Amplitude adapter

**Files:**
- Create: `src/lib/telemetry/amplitude.ts`
- Test: `src/lib/telemetry/__tests__/amplitude.test.ts`

**Interfaces:**
- Consumes: `OutboxEvent`
- Produces:
  - `interface SendResult { accepted: string[]; rejected: { eventId: string; reason: string }[]; retry: string[]; tooLarge: boolean; error: string | null }`
  - `interface Adapter { send(events: OutboxEvent[], sentAt: number): Promise<SendResult> }`
  - `toAmplitudeBody(events: OutboxEvent[], apiKey: string, sentAt: number): object` — `{ api_key, events: [...] }`, each `{ event_type: name, user_id?: userId, device_id: deviceId, time, insert_id: eventId, app_version, event_properties: { ...props, sent_at: sentAt }, user_properties?: { $set: { prescriber_id, language, test_profile, app_version } } }`. `user_id` and `user_properties` only when `userId` is set.
  - `classifyResponse(events: OutboxEvent[], status: number, body: unknown): SendResult` — 200 → all accepted; 400 → indices listed under `events_with_invalid_fields` / `events_with_missing_fields` (values are index arrays) rejected with the field name as reason, the rest accepted; 400 with no index lists → all rejected with the body's `error`; 413 → `tooLarge: true`, nothing marked; 429 and 5xx → all `retry`.
  - `amplitudeAdapter(apiKey: string, fetchImpl = fetch): Adapter` — POST `https://api2.amplitude.com/2/httpapi`, JSON; a thrown fetch → all `retry` with the message.

- [ ] **Step 1: Write failing tests** — body mapping for a resident event and a device event (no `user_id`, no `user_properties`, `device_id` as given); `sent_at` added; each status class in `classifyResponse` including a 400 that rejects index 1 of 3; adapter with a fake `fetchImpl` that throws gives `retry` for all ids.
- [ ] **Step 2: Run** `npx vitest run src/lib/telemetry/__tests__/amplitude.test.ts` — expect FAIL.
- [ ] **Step 3: Implement** `amplitude.ts`.
- [ ] **Step 4: Run** — expect PASS.

### Task 6: Sender

**Files:**
- Create: `src/lib/telemetry/sender.ts`
- Test: `src/lib/telemetry/__tests__/sender.test.ts`

**Interfaces:**
- Consumes: outbox functions (Task 4), `Adapter` (Task 5), `detectEnv`, `getInstallId` (Task 1)
- Produces:
  - `runSenderOnce(deps: { adapter: Adapter | null; env: AppEnv; now: () => number; onDeviceStatus?: () => Promise<void> }): Promise<{ sent: number; rejected: number; retried: number }>` — loops `dueBatch` → `adapter.send` → mark, until no due events; on `tooLarge` halves the batch size and retries the same events (a single event that is still too large is rejected with reason `too_large`); then `prune`. With `adapter === null` (no key) it sends nothing and returns zeros. Single-flight: a call while one is running returns the running promise.
  - `startSender(): void` — builds the adapter from the env's key, runs `runSenderOnce` now, on `online`, on `visibilitychange` to visible, every 60 s while `navigator.onLine`, and on `requestSend()`. Wraps each run in `navigator.locks.request('rapha-outbox', { ifAvailable: true }, ...)` when available (spec's Dexie-lease fallback dropped: in-module single-flight covers one tab, recorded in Task 12).
  - `requestSend(): void`
  - `maybeDeviceStatus(now: number): Promise<void>` — enqueues `device_status` when `meta.lastStatusAt` is unset or 24 h old; called at start and from each run.

- [ ] **Step 1: Write failing tests** (fake adapter, fake clock) — accepted ids become `sent` and a second run sends nothing; a `retry` result leaves rows `unsent` with `attempts 1` and they are not re-sent before `nextAttemptAt`; a 400 partial marks one `rejected`, two `sent`; `tooLarge` on 200 events leads to two sends of 100; `adapter: null` sends nothing and keeps rows `unsent`; two concurrent `runSenderOnce` calls call `adapter.send` once per batch; `maybeDeviceStatus` enqueues once within 24 h and again after.
- [ ] **Step 2: Run** `npx vitest run src/lib/telemetry/__tests__/sender.test.ts` — expect FAIL.
- [ ] **Step 3: Implement** `sender.ts`.
- [ ] **Step 4: Run** — expect PASS.

### Task 7: Round lifecycle

**Files:**
- Create: `src/lib/telemetry/rounds.ts`
- Test: `src/lib/telemetry/__tests__/rounds.test.ts`

**Interfaces:**
- Consumes: `RoundRecord`, `appDb`, `enqueue`, `buildCommonProps`, `countsForSession`
- Produces:
  - `roundBucket(args: { debug: boolean; gameCategory: GameCategory; completed: string[] }): 'core' | 'extra' | 'test'` — `test` if debug, else `core` if `countsForSession({ ..., debug: false })`, else `extra`.
  - `METRICS_VERSION: Record<string, number>` — every registered `gameId` at 1.
  - `SCORING_VERSION = 1` (in `src/lib/scoring/version.ts`, re-exported here).
  - `flattenMetrics(metrics: Record<string, unknown>): Record<string, number | boolean | string>` — top-level numbers, booleans and strings up to 64 chars, keys turned to snake_case and prefixed `m_` (`firstTryCorrect` → `m_first_try_correct`); arrays and objects left out.
  - `interface RoundStart { roundId; userId; testProfile; date; category; gameId; bucket; ladderLevel?; ladderVersion?; difficultyScore?; scoreLevel?; visitId; roundInVisit; dayCompleteAtStart; categorySecondsBefore; startedAt; env; installId; appVersion }`
  - `openRound(s: RoundStart, ctx: TelemetryContext): Promise<void>` — writes the row with `endState 'open'`, `lastAliveAt = startedAt`, zero counters; enqueues `round_started` (held when `bucket === 'test'`).
  - `heartbeat(roundId: string, p: { now: number; boardSeconds: number; idleSeconds: number; touches: number }): Promise<void>` — updates only while `open`.
  - `closeRound(roundId: string, end: { endState: 'finished' | 'left' | 'interrupted'; endedAt: number; completed?: boolean; outcome?: string; secondTrip?: boolean; metrics?: Record<string, unknown>; categorySecondsAfter: number; completedCategory: boolean; boardSeconds: number; idleSeconds: number; touches: number }, ctx: TelemetryContext): Promise<boolean>` — in one Dexie transaction over `roundLog` and `outbox`: returns false and does nothing unless the row is `open`; otherwise updates it and enqueues `round_ended` with `eventId = roundId` (held when `bucket === 'test'`).
  - `RoundEndedProps` = every `RoundRecord` analysis field in snake_case (`round_id, game_id, category, bucket, end_state, completed, outcome, ladder_level, ladder_version, difficulty_score, score_level, second_trip, started_at, ended_at, board_seconds, idle_seconds, touches, category_seconds_before, category_seconds_after, completed_category, visit_id, round_in_visit, day_complete_at_start, metrics_version, scoring_version, metrics_json`) plus `flattenMetrics(metrics)`. `ledger_date` in the common props is the round's `date`, not today's.
  - `recoverOpenRounds(ctx: TelemetryContext): Promise<number>` — every `open` row becomes `interrupted` with `endedAt = lastAliveAt` through `closeRound`; returns the count.

- [ ] **Step 1: Write failing tests**
  - `roundBucket`: debug → test; open category → core; completed category → extra; all three done → extra.
  - `flattenMetrics({ firstTryCorrect: 3, trains: [1], secondTrip: true, label: 'x', nested: {a:1} })` equals `{ m_first_try_correct: 3, m_second_trip: true, m_label: 'x' }`.
  - open then close `finished`: row updated, one `round_ended` outbox row with `eventId === roundId`, `props.end_state 'finished'`, `props.metrics_json` parses back to the metrics; closing again returns false and adds nothing (Review Focus 2).
  - a `test` bucket round's two events are `held`.
  - `recoverOpenRounds`: an open row with `lastAliveAt` 1000 becomes `interrupted`, `endedAt 1000`, one `round_ended` queued; a second call returns 0 (Review Focus 1).
  - `isScoredRound` is true only for the finished core round among them.
- [ ] **Step 2: Run** `npx vitest run src/lib/telemetry/__tests__/rounds.test.ts` — expect FAIL.
- [ ] **Step 3: Implement** `rounds.ts` and `scoring/version.ts`.
- [ ] **Step 4: Run** — expect PASS.

### Task 8: `track()` on the outbox, and app start

**Files:**
- Modify: `src/lib/analytics.ts` (rewrite), `src/main.tsx`, `package.json` (remove `@amplitude/analytics-browser` with `npm uninstall`)
- Test: `src/lib/__tests__/analytics.test.ts`

**Interfaces:**
- Consumes: Tasks 1, 2, 4, 6, 7
- Produces:
  - `setTelemetryContext(get: () => TelemetryContext): void` — registered once from `main.tsx` reading the store (avoids a store ↔ analytics import cycle).
  - `track<N extends EventName>(name: N, props: EventProps[N]): Promise<void>` — builds the event (`eventId` uuid, `time = Date.now()`, scope per catalogue: `either` → resident when a profile is active, else device; `deviceId = installId` for resident scope, `dev-${installId}` for device scope; `userId` only for resident scope), enqueues it (held when the catalogue says `send: false`), then `requestSend()`.
  - `setUserProperties` is removed; its callers drop the call.
- `main.tsx` start order: `setTelemetryContext`, `navigator.storage?.persist?.()`, `recoverOpenRounds(ctx)`, `track('app_opened', {})`, `startSender()`, and `window` listeners for `error` and `unhandledrejection` that call `track('app_error', ...)` (spec named an error boundary too; window listeners catch React's uncaught errors in production, so no boundary is added, recorded in Task 12).

- [ ] **Step 1: Write failing tests** — with a context that has no user: `track('app_opened', {})` queues one row, `userId null`, `deviceId` starting `dev-`, `props.scope 'device'`; with a user: `track('unlock_seen', { category: 'attention' })` has `userId`, `props.ledger_date`, `props.prescriber_id`; `track('pp_trial_completed', {...})` is `held`.
- [ ] **Step 2: Run** `npx vitest run src/lib/__tests__/analytics.test.ts` — expect FAIL.
- [ ] **Step 3: Implement**; uninstall the SDK; wire `main.tsx`.
- [ ] **Step 4: Run** `npx vitest run` and `npx tsc -p tsconfig.app.json --noEmit` (or `npm run build`) — the build lists every old `track(...)` call that no longer type-checks; Tasks 9 and 10 fix them.

### Task 9: GameShell wiring

**Files:**
- Modify: `src/components/GameShell.tsx`

**Interfaces:**
- Consumes: `openRound`, `heartbeat`, `closeRound`, `roundBucket`, `getInstallId`, `APP_VERSION`, `detectEnv` (Tasks 1, 7)

- [ ] **Step 1: Round start.** On mount (once per `GameShell`, which remounts per round): `roundId = uuidv4()` in a ref; snapshot the ledger; call `openRound` with `bucket = roundBucket(...)`, `date = snapshot.date`, `categorySecondsBefore = snapshot.secondsInCurrentCategory`, `dayCompleteAtStart = isDayComplete(...)`, the level fields as `game_started` sends them today, `visitId = visit?.id ?? roundId`, `roundInVisit = visit?.round ?? 0`. Remove `game_started` and the `beforeunload` `session_interrupted`.
- [ ] **Step 2: Counters.** `boardSeconds`, `idleSeconds`, `touches`, `lastTouchAt` (starts at mount) in refs. A `pointerdown` listener on the play box counts touches. The existing 1 s ticker adds a board second when the page is visible and the exit dialog is closed (debug rounds count too: their row is local only); a second is idle when `now - lastTouchAt > 60_000`. Every 10 board seconds, call `heartbeat`.
- [ ] **Step 3: Finished.** In `handleLevelComplete`, compute `crossed` with `shouldCompleteCategory` from the current ledger before anything is written; `await closeRound(..., { endState: 'finished', completed, outcome, secondTrip, metrics, categorySecondsAfter: ledger seconds now, completedCategory: crossed && !debug, ... })`; remove `level_completed` / `level_not_completed` and the `addRound` call (the round row is the log now). `finishLevel` reuses the computed `crossed`.
- [ ] **Step 4: Left.** In `confirmExit`, `void closeRound(..., { endState: 'left', outcome: leaveOutcome.current ?? undefined, ... })`; remove that `session_interrupted`.
- [ ] **Step 5: Interrupted.** On unmount, `void closeRound(..., { endState: 'interrupted', ... })` (a no-op after finished or left).
- [ ] **Step 6: Verify** `npm run build` has no errors from `GameShell.tsx`; `npx vitest run` passes.

### Task 10: The other events

**Files:**
- Modify: `src/store/index.ts`, `src/screens/SignupScreen.tsx`, `src/screens/SignInScreen.tsx`, `src/screens/SettingsScreen.tsx`, `src/screens/GameIntro.tsx`, `src/screens/GameTitleScreen.tsx`, `src/screens/FreePlayScreen.tsx`, `src/screens/ScoreCard.tsx`, `src/screens/CategorySummary.tsx`
- Test: `src/store/__tests__/` is not collected (store imports browser storage); the rules stay covered by `sessionLedger.test.ts`. Verify by build and the smoke test.

- [ ] **Step 1: Store.** `creditSecond`: when the credited second is the category's first (`prev.secondsInCurrentCategory === 0`), `track('category_started', { category })`. `completeActiveCategory`: `category_completed` with snake_case props, and `day_completed` when `isDayComplete(next.categoriesCompleted)`. `markUnlockSeen`: `track('unlock_seen', { category })`.
- [ ] **Step 2: Sign up and in.** `profile_created { language }`; `signed_in { via }`; drop `setUserProperties`.
- [ ] **Step 3: Screens.** `settings_changed { setting, new_value }`; `prescriber_changed { from, to }`; `game_intro_exited { game_id, screen }`; `free_play_game_selected { game_id }` (was `practice_game_started`); `ScoreCard` tracks `scorecard_viewed` once when its scores load (`scores` = card skill → score, `scoring_version`); `CategorySummary` tracks `summary_viewed` once when rings load and drops `session_ended`.
- [ ] **Step 4: Verify** `npm run build` passes with no `track` type errors; `grep -rn "session_started\|session_ended\|session_interrupted\|level_completed\|game_started\|careHomeId:" src --include=*.tsx --include=*.ts` finds no `track` call.

### Task 11: Test profiles

**Files:**
- Modify: `src/lib/profiles.ts`, `src/screens/SplashScreen.tsx`, `src/screens/SignupScreen.tsx`, `src/screens/SignInScreen.tsx`, `src/screens/HomeScreen.tsx`, `src/screens/GameRouter.tsx`, `src/screens/dev/DebugLevels.tsx` (or the route in `App.tsx`)
- Test: `src/lib/__tests__/profiles.test.ts`

**Interfaces:**
- Produces: `findOrCreateProfile(name: string, prescriberId: string, opts?: { testProfile?: boolean }): Promise<FindOrCreateResult>` — matches only profiles whose `testProfile` equals `opts.testProfile ?? false`; a created profile carries the flag.
- Produces: `debugAllowed(profile: UserProfile | null): boolean` in `src/lib/debugLevels.ts` — `import.meta.env.DEV || profile?.testProfile === true`.

- [ ] **Step 1: Write failing tests** — a test signup named like an existing resident under the same prescriber creates a new profile with `testProfile: true` (Review Focus 5); a second test signup with that name reuses the test profile; a resident signup with that name reuses the resident.
- [ ] **Step 2: Run** `npx vitest run src/lib/__tests__/profiles.test.ts` — expect FAIL.
- [ ] **Step 3: Implement** `findOrCreateProfile`, then the UI:
  - Splash shows `v{version}` small at the bottom; five taps reveal a "New test profile" button that goes to `/signup?test=1`.
  - Signup reads `test=1` and passes `testProfile: true`; its confirmation screen shows "TEST PROFILE".
  - Sign-in list shows a small "TEST" tag on test profiles.
  - Home's dev shortcuts render only when `debugAllowed(profile) && (import.meta.env.DEV || versionTaps >= 5)`.
  - `GameRouter` ignores `?debugLevel` unless `debugAllowed(profile)`; the debug levels route redirects to Home unless allowed.
- [ ] **Step 4: Run** the profiles test and `npx vitest run` — expect PASS.

### Task 12: Release checks and records

**Files:**
- Modify: `package.json` (version 1.47.0), `.env.example` (add `VITE_AMPLITUDE_TEST_KEY=`), `docs/superpowers/specs/2026-12-02-round-data-outbox-design.md` (deviations), `CLAUDE.md` (Persistence tables, analytics section)

- [ ] **Step 1: Record the deviations in the spec:** scores on `scorecard_viewed` / `summary_viewed`; no Dexie lease (Web Locks plus in-module single-flight); no React error boundary (window listeners); `round_started` sent for every non-test round.
- [ ] **Step 2: Update CLAUDE.md** — Persistence lists `roundLog` v6, `outbox`, `meta`; replace "Amplitude (analytics)" with the outbox and the tracking plan path.
- [ ] **Step 3: Checks** — `npm run lint` (≤ 29 problems), `npx vitest run` (all pass), `npm run build` (passes).
- [ ] **Step 4: Hand the smoke test to the user** (their standing preference: no agent browser-driving). On localhost without a key, events stay `unsent`: play a round to the end, leave one, reload mid-round; in DevTools → IndexedDB → `outbox` the rows match the tracking plan, the reloaded round is `interrupted`, and the scorecard still shows scores. Then the phone test in spec section 11 once a test key is set.
