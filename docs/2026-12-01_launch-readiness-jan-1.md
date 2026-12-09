# Launch readiness: 1 January 2027, 200-300 residents

**Date**: 2026-12-01
**Content Type**: Report
**Basis**: code at `75a5bc1` (v1.46.0), FINAL_SPEC, the progress docs, Vercel's deployment list and the live production bundle.
Read from code unless a line says otherwise. The Firebase console, Vercel settings and Amplitude account were not opened.

## 1. Verdict

The games and the daily flow are mostly built.
The data side is not: if residents started today, the study would keep no central record of their play.
1 January is possible only if data work starts now, game features stop, and the decisions in section 6 arrive this week.

| Goal | Status | Evidence |
|---|---|---|
| Six games playable | Built, not live | Production is v1.35 (20 Oct). All v2 work, v1.36 to v1.46, is unreleased. v1.46.0 is not pushed |
| 10 minutes per category | Built, gaps | Ledger is tested; idle time counts (B8) |
| Core and extra data in separate buckets | Half | Core rounds are kept on the device. Extra rounds are not stored at all, and their analytics events carry no core/extra flag |
| Scores only from the 10 minutes | Built, with one rule to confirm | Extra rounds are excluded. The round that crosses 10:00 counts whole (Q5) |
| Scoring correct | Unproven, known defects | Section 4 |
| Tracking accurate | Not ready | B1 to B8 |
| Telemetry | Not working in production | B1 |
| Dashboards | Not started | No dashboard code; spec section 9 is TBD |
| Engagement and variety | Not measurable yet | No drop-off data. Nothing steers a resident to the second game of a category |
| Care-home rollout | Not started | B4, B5, no support or recovery process |

## 2. Blockers found in the code

| # | Problem | Effect |
|---|---|---|
| B1 | The live production bundle contains the Amplitude key `PLACEHOLDER_KEY`; the local `.env` has a placeholder too | The live build cannot deliver analytics to a real project |
| B2 | `roundLog` and `sessionState` are written to the tablet only. Nothing uploads them | No scores, minutes or rounds reach us. A lost, reset or cleared tablet loses them for good |
| B3 | Signup and sign-in `await` Firestore's `setDoc`, which does not resolve offline; anonymous sign-in also needs a connection the first time | Signup can hang or fail on bad care-home wifi. To reproduce on a device before fixing |
| B4 | The profile is found by first name on that tablet only. Same name and same recommender = same profile. Sign-in cannot find a resident on another tablet | Two residents merge into one, or one splits into several |
| B5 | Signup says the name "won't be stored for this study", but `firstName` and `nickname` are written to Firestore | The promise to residents is untrue. Needs fixing before any real signup; consent is an owner and legal matter |
| B6 | There is no care-home field. The list is "Recommended by": two real people and two placeholders | No per-home reporting |
| B7 | Analytics queued offline are sent with the flush time, under whoever is signed in then, and the queue is cleared without confirmation | Wrong day, wrong person, or lost, especially on a shared tablet |
| B8 | The clock counts idle time and the rotate screen | "10 minutes" can be a tablet left on a table |
| B9 | Abandoned rounds are not in the round log | Scores come only from rounds people finished. Free Me "leaving = unsolved" (spec 7.1a) is not scored |
| B10 | Round log rows lack level, ladder version, app version, start time and device | Scores at level 1 and level 20 cannot be told apart later |
| B11 | Firestore security rules are not in the repo, and every device signs in anonymously | Who can read resident data is unverified |
| B12 | No crash reporting, and no request for persistent browser storage | Failures are invisible; the browser may evict data |
| B13 | Developer shortcuts ship in production behind five taps on the version label | Someone can mark a day complete with no play |
| B14 | The day changes at 05:30 IST (UTC date) | Early-morning play lands on the previous day. Fixed in v1.50.0 (T1) |
| B15 | No SPA rewrite: `/app/home` returns 404 on a cold open (checked today) | Links and QR codes to anything but `/` fail the first time |

## 3. To-do list by state

**Built, waiting for your play test:** scorecard and summary (v1.40), Tiffin and Spot Focus ladders (v1.41), Station Master (v1.43), Baggage Sort (v1.44), sound (v1.45), Free Me (v1.46).
The 23 November verification list has no feedback recorded in it.

**Built, waiting for a decision:** Baggage Sort decisions 1 to 7, Spot Focus card size on phones, Replay after a second fail, three sound switches, weekly stars, Garden Keeper.

**Known and not fixed:** flaky Tiffin test, "Level n" untranslated, native Hindi and Kannada check, offline gaps in `.jpg` art, the fish's likeness to an existing film character, "Attention and Focus" splash on Free Me.

**Not started:** data upload, identity, extra-play bucket, dashboards, crash reporting, pilot, rollout kit.
Update 2026-12-08: identity and dashboards are dropped (owner; everyone gets Amplitude exports instead).

**To be built for January (TBD), from the care-home answers of 2026-12-08** (`docs/2026-12-08_care-home-follow-up-questions.md`):

| # | Feature | What the answers fixed | From | Status |
|---|---|---|---|---|
| T1 | Day changes at midnight India time | Always India time, whatever the phone's zone; a round counts for the day it started; week runs Monday to Sunday; every day may count | Q14, B4, B8, B9 | Built in v1.50.0 |
| T2 | Home-screen install flow | A step at signup: Android's install prompt, picture steps on iPhone, "open in your browser" inside WhatsApp and similar; works without knowing which phones residents have | E2, E1 | Built in v1.51.0; v1.51.1 live 2026-12-09. Android tested (S24+): the app installs but lands in the apps list, not the home screen; wording fix proposed. iPhone still to test. Progress: `docs/2026-12-09_home-screen-gate-progress.md` |
| T3 | Helper system | Hidden tap (4 taps top right) for staff or family; the level is reset and a fresh puzzle of the same level follows; helped time does not count toward the 10 minutes; the helped round is left out of the scores; each use goes to analytics | D1 to D6 | Built in v1.52.0 (trigger changed by the owner: 4 taps on the level plate, an H shows). Spec: `docs/superpowers/specs/2026-12-09-helper-system-design.md` |
| T4 | Tamil | Launch languages: English, Hindi, Kannada and Tamil; translations, a Tamil font, game text, native-speaker check | E3 | Settled |
| T5 | Reminder notifications | Separate feature; needs T2 on iPhones and something running on a server | B5, B6 | Built after the rest of the app is wrapped up (owner) |
| T6 | Inactivity alert | Our own analytics flag a resident who stops playing | B7 | Not designed |
| T7 | Data deletion | Delete in June 2030 (replaces June 2028); Amplitude keeps data that long (owner) | Q22, F1, F2 | Date settled |

**Can wait until after launch:** Shopping List crate count and twin closeness, study timer, recorded sounds, demographic comparison, weekly stars unless you want them for engagement.

## 4. Is the scoring right?

The formulas have unit tests. That shows they compute what was written, not that they measure the skill.

| # | Finding | Needs |
|---|---|---|
| S1 | Spot Focus selective attention ignores wrong taps, so tapping every card scores 100. A round over the wrong-tap limit fails but still scores | Research |
| S2 | Tiffin Sequencing has no data at level 1, where orders hold one dish; every resident restarts there daily | Research |
| S3 | Shopping List Retention exists only when Shopping List is the game that crosses 10 minutes, in a visit of two or more rounds | Research |
| S4 | Scores ignore difficulty while the ladder keeps difficulty near the resident's limit, so real improvement may not show | Research. Must log level now (B10) so it can be fixed later |
| S5 | Free Me Planning: code restarts the move count on a restart, as the spec says; the progress doc still lists it as open. Hints do not lower Planning | Confirm |
| S6 | A hinted Shopping List round scores half by the spec; the skill score does not apply it | Owner |
| S7 | Self-control rises when a full lane is retried (Baggage decision 2) | Owner |
| S8 | Spot Focus speed range (2 to 20 s) and the pass thresholds are provisional | Pilot data |
| S9 | Two fails down, one clear up settles near a 29% clear rate (Baggage report), hard on engagement | Owner, before the pilot |
| S10 | Memory always opens first, so residents who stop early never produce Attention or Planning data | Research |

**How to prove it:** scripted rounds with hand-worked answers for all 12 skills, played through the real games; then a pilot where staff note minutes and games on paper and we compare with the records.

## 5. Plan to 1 January

1 January is a Friday and a holiday. I suggest a build frozen on 23 December and first residents in one home on 1 January or Monday 4 January.

| Dates | Work | Done when |
|---|---|---|
| 1-4 Dec | Section 6 decisions. You play all six games. Set the Amplitude key, confirm Firestore rules | Decisions written down; game bugs listed |
| 2-9 Dec | Data core: every round logged with bucket (`core`, `extra`, `debug`), end state (finished, left, interrupted), level, versions, times, active and idle seconds; stored first, then uploaded with retry and no duplicates | Offline for a day, reconnect: every round arrives exactly once, with the right person and time |
| 4-11 Dec | Identity and privacy: study ID, care home, no names in the cloud, offline signup, access rules, developer shortcuts off | Two same-name residents on one tablet stay separate |
| 7-11 Dec | Scoring fixes and the hand-worked proof | All 12 skills match by hand |
| 9-15 Dec | Dashboards, variety nudge, crash reporting, SPA rewrite | Yesterday's play visible per home each morning |
| 14-18 Dec | Pilot: one home, 5 to 10 residents, real tablets | Paper notes match the records |
| 19-23 Dec | Fix pilot problems only. Native Hindi and Kannada check. Freeze | Production promoted and checked on real tablets |
| 24-31 Dec | Install and train staff; no code unless something is broken | |
| From 1 Jan | One home first, then the rest over about two weeks | Each step needs a clean data check |

The dates are estimates. The pilot is the part that should not be cut: it is the only proof that tracking is right.
If it slips, start with one home and delay the others.

**Minimum dashboards**

1. Daily operations: active residents per home, who has not played, tablets not seen for 24 hours, upload backlog, crashes.
2. Prescription: minutes per category per resident per day, days completed, core only.
3. Games: share trying each of the six, both games per category, rounds, early exits, level reached.
4. Extra play: minutes and games after the 10 minutes, kept apart.
5. Scores: the 12 skills over time, core only, with level.

**Engagement targets to agree before the pilot (proposed):** 70% of residents active 3 or more days a week; 70% of started categories completed; 80% try all six games in the first two weeks; early exits under 15% in every game.

## 6. Decisions needed from you, this week

| # | Question | Recommendation |
|---|---|---|
| Q1 | Shared tablets or one per resident, and which models? | Tell us the models; build for shared |
| Q2 | How is a resident identified? | Staff issue a study ID with a PIN or QR; names stay off the cloud |
| Q3 | Where does research data live, and who may see it? | Firestore for records, with a restricted dashboard. Amplitude for engagement only |
| Q4 | Is consent and ethics approval in place for January? | Must be answered before any real signup; the app has no consent screen |
| Q5 | The round that crosses 10:00: count whole, or only up to 10:00? | Count it whole (as built), and log the overrun |
| Q6 | Does idle time count? | Pause after 60 s without a touch, with study phases exempt |
| Q7 | How strongly do we push variety? | Recommend the game not played last; do not force it |
| Q8 | What is the target: daily, or 3 sessions a week? | Needed for the dashboards and stars |
| Q9 | Level 1 every day, and the clear-rate rule (S9)? | Start near yesterday's level; ask the owner |
| Q10 | Who from research can answer S1 to S4 by 7 December? | Name one person |

## 7. Most serious problems, in order

1. **Data can be lost for good** (B2): scores and minutes never leave the tablet.
2. **Residents can get mixed up** (B4): first name on one tablet is the only identity.
3. **The privacy promise is untrue** (B5): the name is written to Firestore. Fix before any real signup.
4. **Signup can hang or fail on bad wifi** (B3): found in the code, not reproduced on a device.
5. **Who can read resident data is unverified** (B11).
6. **Scoring has gaps** (S1, S2, B10): Spot Focus ignores wrong taps, Tiffin Sequencing has no data at level 1, and saved scores carry no level.

## 8. Next step

Proposed: write the design for saving and uploading every round, with the core, extra and debug buckets.
Most of it does not depend on section 6. Waiting for the user's go-ahead.

Needed first from section 6: Q1 (tablets), Q2 (identity), Q3 (data home), Q4 (consent), Q8 (daily or 3 a week), Q10 (research contact).
