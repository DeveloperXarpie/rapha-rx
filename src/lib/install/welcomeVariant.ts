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
 * shares, so a failed install or a shortcut never locks anyone out. An iPhone stays
 * strict: there the icon keeps its own data, and the browser would be a second resident.
 */
export function gateOn(launch: Launch, dev: boolean, search: string, continued: boolean): boolean {
  if (launch.context === 'icon' || launch.context === 'computer') return false;
  if (continued && launch.context === 'android-browser') return false;
  return !(dev && new URLSearchParams(search).get('gate') === 'off');
}

/** Where this phone's browser remembers the resident chose to continue there. */
export const CONTINUE_IN_BROWSER_KEY = 'rapha-continue-in-browser';
