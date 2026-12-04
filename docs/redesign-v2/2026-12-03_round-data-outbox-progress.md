# Round Data Outbox Progress

**Date**: 2026-12-03
**Content Type**: Progress report (discussion record)
**Branch**: `feat/app-flow-redesign` (v1.46.0 at the start; v1.47.0 now, uncommitted)
**Covers**: the 2026-12-02 and 2026-12-03 sessions that took the launch plan's "data core" from question to built code, then four launch blockers (section 5).

This file records how the work went and where it ended.
The decisions live in the docs below; if this file and they ever disagree, they win.

| Doc | What it holds |
|---|---|
| `docs/2026-12-01_launch-readiness-jan-1.md` | The launch plan; this work is its "data core" row (2-9 Dec) and blockers B1, B2, B7, B9, B10, B12, B13 |
| `docs/superpowers/specs/2026-12-02-round-data-outbox-design.md` | The design. Section 13 lists every change made while building |
| `docs/superpowers/plans/2026-12-03-round-data-outbox.md` | The build plan, 12 tasks |
| `docs/2026-12-03_tracking-plan.md` | Every event and property; a test keeps it in step with the code |

---

## 1. How the work went

1. **Questions to care homes.** Wrote the care-home question doc for the owner's boss (Claude Doc, 2026-12-02), then added sections on how the app tells residents apart, duplicate and similar names, someone playing as someone else, the effect on data, and the fixes.
   Finding: today a resident is found only by first name and prescriber on one tablet; the fix is a study ID, which waits on the care homes.
2. **Data core design.** Three approaches compared; the user chose A, an outbox on the device.
   A builder check raised five gaps; two went to the user, three were settled in the design.
3. **Taxonomy review.** An analytics specialist reviewed the design and found seven misses (misleading event names, shared-tablet identity, `careHomeId` holding the prescriber, the 05:30 IST day split, overstated dedupe, missing ops events, user vs event properties) and seven optimizations. All fourteen were folded in.
   Vendor facts checked: Amplitude free plan is 2 million events a month; it drops a repeated `insert_id` only from the same device within 7 days; batches are capped at 2,000 events and 1 MB.
4. **Build.** 12 tasks, test first, in this session. One scoring bug found on the way (summary ordered games by a field new rows lack) and fixed with a test.
5. **Final review.** An independent reviewer returned "with fixes": one critical (a 400 batch's valid events marked sent though Amplitude stored none), three important, eight minor. The critical, the important ones and three minors that produced wrong data were fixed with tests; five minors were deferred (section 4).

## 2. Decisions (user, 2026-12-02 and 2026-12-03)

- Data goes to Amplitude and/or PostHog; the team works from the dashboards and exports to researchers on request. Which tool holds what is decided later.
- Amplitude free plan now; PostHog not registered yet, so its adapter comes later.
- Approach A: every round saved on the device first, sent with confirmation.
- Every round carries level, versions and end state.
- Nobody outside the team has used the app yet, so everything already on devices is test play: kept, never sent.
- Test play is separated three ways: level-jumper rounds never sent; Preview and localhost only to a test key; test profiles tagged. Test profiles come from five taps on the Splash version label, not from a "Recommended by" option.
- Picture Postcard's events stay on the device.
- The user tests on a phone; there is no tablet yet.

## 3. Where things stand

**Built in v1.47.0 (uncommitted):**
- Round record from board mount to finished, left or interrupted, with bucket core, extra or test; recovery of rounds the page died in; a Web Lock per live round so a second tab cannot interrupt it.
- Typed `track()` writing to the `outbox`; a sender to Amplitude's HTTP V2 API with confirmation, backoff to an hour, partial-batch resend, and one sender across tabs.
- New event set (`round_started`, `round_ended`, `signed_in`, `category_completed`, `day_completed`, `app_opened`, `app_error`, `device_status` and others); `prescriber_id` replaces the mislabelled `careHomeId`; `ledger_date` on every event.
- Dexie version 6; `pendingEvents` retired; the Amplitude browser SDK removed.
- Scoring reads only finished core rounds and gives the same numbers as before.
- Test profiles; the level jumper and day shortcuts work only on them in a live build.

**Checks (after section 5):** 1,110 tests pass (the flaky Tiffin test was fixed, see section 5). Lint 29 problems (the baseline); build passes. Not yet run in a browser.

**Outstanding, owned by the user:**
1. Two Amplitude projects (live and test), time zone Asia/Kolkata; keys in Vercel as `VITE_AMPLITUDE_KEY` and `VITE_AMPLITUDE_TEST_KEY`. If "Promote to Production" does not rebuild, both keys must also be in the Preview scope (unverified).
2. Smoke test: finish a round, leave one, reload mid-round; check IndexedDB `outbox` and that the scorecard still shows scores. Then the phone test in design section 11 once a test key is set.
3. Commit v1.47.0 (done 2026-12-04, before the smoke test).

## 4. Deferred minors

- No rate limit on `app_error`; an error repeating very fast could fill the outbox and the Amplitude quota.
- `addRound` in `db.ts` is dead code.
- `dueBatch` reads the whole due backlog for each batch; fine at expected volumes.
- Any host other than `rapha-rx.vercel.app` counts as a test build; a custom domain would send residents' data to the test key until the code is changed.
- A pre-existing millisecond race between finishing a round and confirming exit.

## 5. Launch blockers fixed the same day (2026-12-03, also in v1.47.0)

| Blocker | Fix | Proof |
|---|---|---|
| B8 idle time counted toward the 10 minutes | 30 s without a touch stops the clock (owner's choice; I had suggested 60 s). Study phases are exempt: Shopping List's list, Station Master's signs and hold | `idleClock.test.ts`; GameShell wiring checked by type and build only |
| B3 signup and sign-in blocked offline | Firebase sign-in and the profile copy now run in the background (`profileMirror.ts`). Before: signup failed with "Something went wrong" and sign-in stuck on loading | `profileMirror.test.ts` |
| B15 deep links 404 on first open | `vercel.json` rewrites dotless paths to the app; files untouched | `vercelRewrites.test.ts` |
| B11 who can read resident data | `firestore.rules`: no reads, no deletes, only the app's own writes | **Untested**: needs the Firebase emulator (Java), not installed. Not deployed |

Second pass (2026-12-03, later), two holes closed:
- B8: the category clock kept counting under the rotate screen (the board and the round record paused, the clock did not; in a study phase it never stopped). The clock now uses the same `paused` flag. Checked by type and build only; GameShell has no unit tests.
- B3: if a device's very first anonymous sign-in failed offline, the profile never reached Firebase. Each profile is now kept pending in `meta` (`profileMirror:<userId>`) until a copy succeeds, and retried at start and on `online`. Tested in `profileMirror.test.ts`.

Flaky Tiffin test fixed (owner approved): `ServeTheGuests/__tests__/model.test.ts` checked every seated guest at every 0.1 s step; it now checks each guest once, when first seen. About 2.5 s down to 32 ms, same coverage.

Owner decisions: idle pause 30 s; names keep going to Firebase until the identity work (the signup promise stays untrue until then).
Watch in the pilot: Free Me and Spot Focus have no study phase, so a resident thinking for over 30 s without touching stops the clock. `idle_seconds` on each round shows how often.

## 6. Next steps

1. Keys, smoke test, commit and push; then promote once the Preview is checked.
   Smoke test also: sign up and sign in with mobile data and wifi off; open `/app/home` cold on the Preview; deploy and emulator-test `firestore.rules`.
2. Identity work (study IDs, care home field, no names in Firebase, offline signup), once the care homes answer questions 3, 4 and 9.
3. Dashboards from the tracking plan, once real events arrive.
