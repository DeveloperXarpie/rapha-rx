/*
 * Where the app is open (T2, docs/superpowers/specs/2026-12-08-home-screen-gate-design.md).
 *
 * On phones and tablets the app runs only from its home-screen icon: on iPhone the icon
 * keeps its own data apart from Safari's, so a profile made in a browser tab would be a
 * second, separate resident. Everything here is pure; readLaunchInput() is the only part
 * that touches the browser.
 */
export type LaunchContext = 'icon' | 'computer' | 'ios-browser' | 'android-browser' | 'in-app';
export type LaunchOs = 'ios' | 'android' | 'other';

export interface LaunchInput {
  userAgent: string;
  platform: string;
  maxTouchPoints: number;
  /** matchMedia('(display-mode: standalone)') */
  standaloneMedia: boolean;
  /** iOS Safari's own flag for a home-screen app */
  navigatorStandalone: boolean | undefined;
  /** matchMedia('(pointer: coarse)'): a touch-first device */
  coarsePointer: boolean;
}

export interface Launch {
  context: LaunchContext;
  os: LaunchOs;
  /** On iOS: Safari, or another browser whose Share button sits at the top. */
  iosBrowser: 'safari' | 'other';
  /** An iPad: Safari's Share button sits at the top there too. */
  ipad: boolean;
}

/** Browsers inside other apps, which cannot add to the home screen. */
const IN_APP = /FBAN|FBAV|Instagram|Line\/|WhatsApp|GSA\//;
const IOS_OTHER_BROWSER = /CriOS|FxiOS|EdgiOS/;

/*
 * Android browsers that install a real app (it opens full screen, as `standalone`).
 * Others (Mi Browser, Opera, UC, phone makers' browsers, Firefox) add a bookmark that
 * opens in a browser tab, which would only show this welcome page again: they are
 * sent to Chrome. Genuine Chrome's user agent ends at "Safari/537.36"; forks append
 * their own name after it or before it.
 */
const ANDROID_FORK = /OPR\/|UCBrowser|MiuiBrowser|HeyTapBrowser|VivoBrowser|YaBrowser|Firefox/;
function androidCanInstall(ua: string): boolean {
  if (/SamsungBrowser\/|EdgA\//.test(ua)) return true;
  return /Chrome\/[\d.]+ (Mobile )?Safari\/[\d.]+$/.test(ua) && !ANDROID_FORK.test(ua);
}

/** Other iOS browsers can add to the home screen only from iOS 16.4. */
function iosBefore16_4(userAgent: string): boolean {
  const m = userAgent.match(/OS (\d+)_(\d+)/);
  if (!m) return false;
  const [major, minor] = [Number(m[1]), Number(m[2])];
  return major < 16 || (major === 16 && minor < 4);
}

export function detectLaunch(input: LaunchInput): Launch {
  const { userAgent: ua } = input;
  const iosBrowser = IOS_OTHER_BROWSER.test(ua) ? 'other' : 'safari';
  const ipad = /iPad/.test(ua) || (input.platform === 'MacIntel' && input.maxTouchPoints > 1);
  const base = { iosBrowser, ipad } as const;
  if (input.standaloneMedia || input.navigatorStandalone === true) {
    return { context: 'icon', os: osOf(input), ...base };
  }

  if (isIos(input)) {
    const cannotAdd = IN_APP.test(ua) || (iosBrowser === 'other' && iosBefore16_4(ua));
    return { context: cannotAdd ? 'in-app' : 'ios-browser', os: 'ios', ...base };
  }

  if (/Android/.test(ua)) {
    const inApp = IN_APP.test(ua) || /; wv\)/.test(ua) || !androidCanInstall(ua);
    return { context: inApp ? 'in-app' : 'android-browser', os: 'android', ...base };
  }

  // A touch-first device that is neither: Android tablets sent the desktop site, touch
  // tablets. They get the Android page: the button if the browser offers one, the
  // browser-menu pictures if not, and never a browser profile.
  if (input.coarsePointer) return { context: 'android-browser', os: 'other', ...base };

  return { context: 'computer', os: 'other', ...base };
}

function isIos(input: LaunchInput): boolean {
  // iPadOS Safari asks for the desktop site by default and reports a Mac; only touch tells.
  return /iPhone|iPad|iPod/.test(input.userAgent) || (input.platform === 'MacIntel' && input.maxTouchPoints > 1);
}

function osOf(input: LaunchInput): LaunchOs {
  if (isIos(input)) return 'ios';
  return /Android/.test(input.userAgent) ? 'android' : 'other';
}

export function readLaunchInput(): LaunchInput {
  const media = (q: string) => typeof window.matchMedia === 'function' && window.matchMedia(q).matches;
  return {
    userAgent: navigator.userAgent,
    platform: navigator.platform ?? '',
    maxTouchPoints: navigator.maxTouchPoints ?? 0,
    // The manifest asks for standalone; some Android installs report minimal-ui or
    // fullscreen instead. All three mean the icon app, which must never be gated.
    standaloneMedia: ['standalone', 'fullscreen', 'minimal-ui'].some((m) => media(`(display-mode: ${m})`)),
    navigatorStandalone: (navigator as Navigator & { standalone?: boolean }).standalone,
    coarsePointer: media('(pointer: coarse)'),
  };
}
