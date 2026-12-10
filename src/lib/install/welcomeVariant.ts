import type { Launch } from './launchContext';
import type { PromptState } from './installPrompt';

/* What the welcome page shows (T2). 'app' means no welcome page at all. */
export type WelcomeVariant =
  | 'app'
  | 'ios-steps'
  | 'android-prompt'
  | 'android-menu'
  | 'android-done'
  | 'already-added'
  | 'open-in-browser';

export function welcomeVariant(launch: Launch, prompt: PromptState, alreadyAdded: boolean): WelcomeVariant {
  switch (launch.context) {
    case 'icon':
    case 'computer':
      return 'app';
    case 'in-app':
      return 'open-in-browser';
    case 'ios-browser':
      return 'ios-steps';
    case 'android-browser':
      if (alreadyAdded) return 'already-added';
      if (prompt === 'accepted' || prompt === 'installed') return 'android-done';
      if (prompt === 'available') return 'android-prompt';
      // Not offered yet, or dismissed: the browser's own menu still works. If the
      // pop-up arrives later, the page re-renders with the button.
      return 'android-menu';
  }
}

/**
 * Whether the welcome page replaces the app. `?gate=off` works only in `npm run dev`, for
 * phone emulation on a computer.
 *
 * `continued`: the resident tapped "Continue in the browser" on this phone (option B,
 * owner 2026-12-08). Honoured only in an Android-type browser, whose data the icon app
 * shares, so a failed install or a shortcut never locks anyone out.
 *
 * iOS is not gated at all (owner, 2026-12-10): a QA iPhone could not get past the
 * add-to-home-screen steps. The cost is known: on iOS the icon keeps its own data apart
 * from Safari's, so a resident who uses both a tab and the icon is two residents.
 */
export function gateOn(launch: Launch, dev: boolean, search: string, continued: boolean): boolean {
  if (launch.context === 'icon' || launch.context === 'computer') return false;
  if (launch.os === 'ios') return false;
  if (continued && launch.context === 'android-browser') return false;
  return !(dev && new URLSearchParams(search).get('gate') === 'off');
}

/** Where this phone's browser remembers the resident chose to continue there. */
export const CONTINUE_IN_BROWSER_KEY = 'rapha-continue-in-browser';
