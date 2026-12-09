# Home-screen gate (T2): progress

**Date**: 2026-12-09
**Content Type**: Progress report
**Branch**: `feat/app-flow-redesign`
**Spec**: `docs/superpowers/specs/2026-12-08-home-screen-gate-design.md`
**Plan**: `docs/superpowers/plans/2026-12-08-home-screen-gate.md`

## 1. Where it stands

| Version | What | State |
|---|---|---|
| v1.51.0 (`9ecea39`) | Phones and tablets run the app only from the home-screen icon; a browser tab shows the welcome page | Pushed; never on Production |
| v1.51.1 (`08c4b55`) | Option B: Android can "Continue in the browser" (remembered on the phone); a waiting update takes over on the welcome page | **Live on Production 2026-12-09** |
| v1.53.1 | Android wording: "open it from your home screen or your apps", plus a drag hint | Built (owner go-ahead 2026-12-09); not yet pushed |

## 2. What the owner's tests on a Galaxy S24+ showed (2026-12-08 and 2026-12-09)

1. **v1.51.0 on a Preview: install made a shortcut and looped.**
   Cause: the Preview's Vercel login. Chrome fetches the manifest without cookies, gets the login redirect, cannot build an app and makes a plain home-screen shortcut.
   The shortcut opens a browser tab, which shows the welcome page again.
   Evidence: the manifest and icons answer 302 on the Preview without the login; Chrome's own manifest request was logged redirecting to `vercel.com/sso-api`.
   **A Preview cannot be installed; install tests are done on Production.**
2. **"Continue in the browser" (v1.51.1)** works on the phone (local network test): it opens the app, and the next visit goes straight in.
3. **First visit to Production after the promote:** the phone showed the cached v1.49.1 Splash with Chrome's "Install Brain Training" banner, then reloaded itself into v1.51.1's welcome page.
   This is the update mechanism working (Splash is a screen where an update may take over). Expected once per phone on an older build.
4. **Install button:** after an uninstall Chrome did not offer it again. After "Delete data and reset permissions" for the site, the welcome page showed "Add to home screen" and the install worked.
   Chrome offers its install button only after a tap and about 30 seconds on the page, and may hold it back after an uninstall.
   When it is not offered, the page shows the menu steps, which still install the same app.
5. **Installed app is in the app drawer and Settings > Apps, not on the home screen.**
   It is a real app (opens full screen), not a shortcut.
   Checked: every home-screen page; "Add new apps to Home screen" is on; "Lock Home screen layout" is off.
   Control: Squoosh (https://squoosh.app), installed from Chrome the same way, also landed only in the drawer.
   Conclusion: this phone places no home-screen icon for any app Chrome installs; nothing in Rapha Rx or the web platform can change it.
   Why the first try did land on the home screen: it was a shortcut (point 1), and shortcuts always go there.

## 3. Open

- **Wording fix (built in v1.53.1, was proposed as v1.51.2):** on Android the done message, the "already added" message and step 4 of the menu steps all say "open it from your home screen", which is wrong on phones like the S24+.
  Proposed: "Done. Open Rapha Rx from your home screen or your apps.", "Rapha Rx is on this phone. Open it from your home screen or your apps.", step 4 "Open Rapha Rx from your home screen or your apps", and a hint "Not on your home screen? Swipe up to see your apps, then hold Rapha Rx and drag it to the home screen."
  Android only; iPhone always puts the icon on the home screen. Hindi and Kannada as drafts for the native-speaker check.
- **Staff setup guide:** after installing, drag Rapha Rx from the apps list to the home screen. There is no staff guide in the repo yet; this step goes in it when one is written.
- **Option for later: an Android wrapper (Trusted Web Activity).** The same site full screen, installed like a store app, so the launcher may place the icon by itself (unconfirmed).
  Costs a Google Play developer account and listing, or an APK installed by hand, and a store release when the wrapper changes. Consider if staff setup is a problem in the pilot.
- **Still to test:** the whole flow on a real iPhone; the update taking over on the welcome page, on a real phone.
- **Separate issue:** the first visit pre-downloads about 23 MB (1134 files), heavy for a phone on mobile data.
- **Unexplained:** why Samsung's "Add new apps to Home screen" does not cover Chrome installs. A guess, unconfirmed: it covers only Play Store and Galaxy Store installs.
