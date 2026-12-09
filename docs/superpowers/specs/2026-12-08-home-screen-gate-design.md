# T2: Rapha Rx lives on the home screen

**Date**: 2026-12-08
**Content Type**: Design
**Source**: care-home answer E2 (`docs/2026-12-08_care-home-follow-up-questions.md`); owner decisions in conversation, 2026-12-08.
**List**: T2 in `docs/2026-12-01_launch-readiness-jan-1.md` section 3.

## Intent

Residents use their own phones and tablets, of makes nobody knows yet (E1).
On iPhone and iPad, a website's data can be deleted after 7 days without use, and a home-screen icon keeps its own data apart from Safari's, so a resident who signs up in Safari and adds the icon later opens an empty app.
On Android the icon and the browser share data, but reminders (T5) will need the icon too.
The owner wants one flow everywhere: the resident adds Rapha Rx to the home screen first, then signs up and plays only from the icon.
The website in a phone's browser therefore becomes a single welcome page that leads to the icon.

## Decided (owner, 2026-12-08)

- The icon is labelled **Rapha Rx** and shows **icon A**: the blue tree from `public/brand/logo-blue.png` on white (preview approved).
- **Same flow on every phone and tablet: add to home screen before signup.**
- **Option A, prevent rather than sync:** signup, sign-in and the games are never offered in a phone or tablet browser tab, only in the app opened from the icon. No profile sync is built (that is the identity work, deferred).
- No resident uses an iPhone or iPad yet, so no existing Safari profile is stranded by the change.
- The gate is on in every deployed build, Previews and Production alike, with no bypass. A tester on a phone adds the icon for each Preview and makes a new test profile there.
- The Android phones using v1.49.1 in a browser today are test devices only: no heads-up, staff step or "your progress is kept" copy is needed.
- **Option B (owner, after testing on a Galaxy S24+):** an install that failed left the owner in a loop (a shortcut reopens the welcome page). On Android, the welcome page now offers "Can't add it? Continue in the browser", remembered on that phone (`rapha-continue-in-browser` in localStorage). Android's browser and icon app share data, so this makes no second resident. iPhone and in-app browsers stay strict. Event: `home_screen_continue_in_browser`.

## Goals, non-goals, anti-goals

- Goal: on phones and tablets, every profile is created and used in the icon app, so a resident has exactly one copy of their data.
- Goal: as few taps as the platform allows (Android 3, iPhone 4 to 5, plus 1 to 2 when opened inside WhatsApp or similar).
- Goal: the welcome page works for a resident alone, in their language, with large text and pictures.
- Non-goal: syncing between the browser and the icon, or between phones.
- Non-goal: reminders (T5), Tamil translations (T4; the copy is written so Tamil can be added there).
- Anti-goal: a resident stuck on the welcome page with no way forward (every browser gets either a button or pictures).
- Anti-goal: blocking developers and testers on a computer.

## Approaches

| Approach | Trade-off | Chosen |
|---|---|---|
| A. Gate: phone or tablet browser tabs show only the welcome page; everything else happens in the icon app | No two copies can exist; costs one screen and a few taps up front | **Yes (owner)** |
| B. Sync through an online account (profile and progress in Firestore, a personal code to sign in anywhere) | Real fix, also covers lost phones; it is the deferred identity work, about the size of the round-data work | No, later |
| C. Let the browser carry on with a warning | Least friction, but brings back two residents per person on iPhone | No |

## Design

### 1. The icon and the app's name

- A script cuts the icon from `public/brand/logo-blue.png` (the tree only, above the wordmark), the way `scripts/prepare-brand-assets.mjs` derives other art with `sharp`, and writes `public/icons/`:
  `icon-192.png`, `icon-512.png` (blue tree on white, about 70% of the square), `icon-maskable-512.png` (same art inside the 80% safe zone), `apple-touch-icon.png` (180 x 180, opaque white, no transparency: iOS fills transparency with black).
  The files are committed; the script is re-runnable (`npm run icons`).
- Manifest (`vite.config.ts`): `name` and `short_name` "Rapha Rx", the icons above with `purpose: 'any'` and `'maskable'`, `id: '/'`, `start_url: '/'`, `display: 'standalone'` (kept), description updated.
- `index.html`: `apple-mobile-web-app-title` "Rapha Rx", `<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">`, `<title>Rapha Rx</title>`.
- Today the manifest names `/icons/icon-192.png` and `/icons/icon-512.png`, which do not exist, so Android never offers to install. This fixes that.

### 2. Where the app is open: `launchContext`

A pure, tested module `src/lib/install/launchContext.ts` turns what the browser reports into one of:

| Context | How it is told | Result |
|---|---|---|
| `icon` | `matchMedia('(display-mode: standalone)')` or `navigator.standalone === true` | The app as today |
| `computer` | Not a touch-first device: `(pointer: coarse)` false and not an iPad | The app as today |
| `ios-browser` | iPhone, iPod, or iPad (including iPadOS reporting "MacIntel" with touch points) in a browser tab | Welcome page, iPhone variant; Chrome (`CriOS`) and others get their own share-button picture |
| `android-browser` | Android in a browser tab | Welcome page, Android variant |
| `in-app` | User agent of a known in-app browser (Facebook, Instagram, LINE, WhatsApp where detectable, Android WebView `wv`) | Welcome page, "open in your browser" variant |

Inputs are passed in (user agent, `userAgentData.platform` where present, platform, touch points, the two media queries, `navigator.standalone`), so every row is a unit test with real user-agent strings.

My calls (from the builder check):
- **Unknown touch-first devices go to the Android variant.** Recent Chrome shows large Android tablets the desktop site, so their user agent says "X11; Linux" rather than "Android"; Windows and ChromeOS touch tablets are in the same position. A touch-first device that is not iOS goes to `android-browser`: it gets the button if the browser fires `beforeinstallprompt`, the browser-menu pictures if not. Nobody is let through to a browser profile and nobody is left without a way forward. Cost if wrong: a touch laptop user sees the welcome page; the DEV bypass and a mouse-first `computer` check keep developers through.
- **iOS before 16.4 in Chrome, Firefox or Edge** cannot add to the home screen, so it gets the in-app variant's "Open this page in Safari". No minimum iOS version.
- **From the final review:**
  - Only Android browsers that install a real app (Chrome, Samsung Internet, Edge) get the add-to-home-screen steps. Others (Mi Browser, Opera, UC, phone makers' browsers, Firefox) only add a bookmark that reopens this page, so they get "Open this page in Chrome" with a button that opens Chrome directly.
  - The welcome page applies no app update: on Android it shares its service worker with the icon app, which may be mid-round.
  - The icon app is recognised by display mode `standalone`, `fullscreen` or `minimal-ui`.
  - iPad Safari's Share button is at the top.

### 3. The gate

- A `HomeScreenGate` wraps the whole router (inside `AppBootGate`, around `App`).
- In `icon` and `computer` contexts it renders the app unchanged.
- In the three browser contexts it renders only the welcome page, on every path, including deep links; the address is left as it is.
- No bypass in any deployed build (owner). `?gate=off` works only in a local DEV build (`npm run dev`), for touch emulation in browser dev tools; `import.meta.env.DEV` is false in every Vercel build. Playwright smoke scripts run as `computer` (no touch emulation), so they are unaffected.
- `updatePolicy.ts`: an update may take over while the welcome page is showing (nothing to lose there).

### 4. The welcome page (three variants)

Common: the Rapha Rx icon, the heading "Add Rapha Rx to your home screen", "You only do this once.", numbered steps with a picture each, large text, the app's tokens and 80 px touch targets, a language switch (English, Hindi, Kannada now; Tamil with T4) that defaults to the phone's language.

- **Android:** the app keeps the browser's `beforeinstallprompt` event (captured in `main.tsx` before React mounts, since it fires once and early). The page shows one big "Add to home screen" button that calls `prompt()`. On `appinstalled` (or an accepted prompt) the page changes to "Done. Open Rapha Rx from your home screen." If the event never arrives (an unsupported browser, or the resident dismissed it before), the page shows pictures of the browser's own menu: "⋮", then "Add to home screen" / "Install app".
- **Android, already added:** the manifest lists the app itself in `related_applications` (`platform: 'webapp'`, the manifest URL) so `navigator.getInstalledRelatedApps()` can tell a browser tab that the icon exists. The page then says "Open Rapha Rx from your home screen" instead of add-to-home-screen steps (my call; links opened from WhatsApp now and reminders later land here).
- **iPhone / iPad:** pictures for Share, then "Add to Home Screen", then "Add", then open the icon. Safari on recent iOS hides Share behind "..." in the compact toolbar, so step 1 shows both. A line under step 1: "Can't see the Share button? Tap the Safari icon first" (for WhatsApp's in-app view, which looks like Safari).
- **In-app browser:** "Open this page in Chrome" (Android) or "in Safari" (iPhone), with a picture of the "..." menu and its "Open in" item.

Pictures are drawn as simple inline SVG of the real buttons (share symbol, "⋮", "+" square) beside the words, not screenshots, so they work in every language and need no device to make.
They are checked against real phones before launch and replaced with screenshots if residents cannot match them.

### 5. Analytics

Device-scope events (no resident yet), added to `telemetry/events.ts` and `docs/2026-12-03_tracking-plan.md`:
- `home_screen_gate_shown` `{ context: 'ios-browser' | 'android-browser' | 'in-app' }`
- `home_screen_prompt_result` `{ outcome: 'accepted' | 'dismissed' | 'unavailable' }`
- `app_installed` `{}` (Android's `appinstalled`)

They show how many people stop at the welcome page and where.

### 6. What does not change

- Splash, signup, sign-in and everything after them, inside the icon app.
- Computers.
- Data: nothing is migrated; no iPhone or iPad resident exists yet.

## Constraints

- No em dashes in copy or comments.
- Every string through `t('key', 'English fallback')`; keys in `public/locales/{en,hi,kn}/common.json`.
- Minimum touch target 80 px; app typography tokens.
- The gate must not flash the app before deciding: it decides synchronously on first render.

## Tests

- `launchContext`: one case per row above with real user-agent strings, including iPadOS desktop mode, Chrome on iOS, Samsung Internet, Android WebView, a Facebook in-app UA, and the standalone flags.
- The gate's choice of variant from a context (pure function).
- The icon script's outputs: sizes, opaque apple-touch-icon (no alpha), manifest entries point at files that exist (`vercelRewrites`-style test over `vite.config.ts` and `public/`).
- `updatePolicy`: the welcome page allows an update.
- Manual: Android Chrome and an iPhone, start to finish, before launch.

## Left to the builder

- The exact SVG drawings and layout of the welcome page, within the app's chrome style.
- The list of in-app user-agent tokens beyond the ones named.
- Copy wording in Hindi and Kannada (machine draft, then the native-speaker check already on the list).
