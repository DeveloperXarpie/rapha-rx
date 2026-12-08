import { describe, it, expect } from 'vitest';
import { detectLaunch, type LaunchInput } from '../launchContext';

/* Real user-agent strings, so a change in how a browser identifies itself shows up here. */
const UA = {
  iphoneSafari17: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  iphoneChrome17: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0.6478.54 Mobile/15E148 Safari/604.1',
  iphoneChrome15: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/109.0.5414.83 Mobile/15E148 Safari/604.1',
  iphoneFacebook: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/21F79 [FBAN/FBIOS;FBAV/470.0.0.40.109;FBBV/618459914;FBDV/iPhone14,5;FBMD/iPhone;FBSN/iOS;FBSV/17.5;FBSS/3;FBCR/;FBID/phone;FBLC/en_US;FBOP/80]',
  iphoneInstagram: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/21F79 Instagram 337.0.3.23.54 (iPhone14,5; iOS 17_5; en_US; en; scale=3.00; 1170x2532; 614383063)',
  ipadDesktopMode: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
  androidChrome: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.6478.71 Mobile Safari/537.36',
  samsungInternet: 'Mozilla/5.0 (Linux; Android 13; SM-A536E) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36',
  androidWebView: 'Mozilla/5.0 (Linux; Android 13; SM-A536E Build/TP1A.220624.014; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0.6478.71 Mobile Safari/537.36',
  androidInstagram: 'Mozilla/5.0 (Linux; Android 14; Pixel 7 Build/AP2A.240605.024; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/126.0.6478.71 Mobile Safari/537.36 Instagram 337.0.0.35.102 Android',
  androidTabletDesktopMode: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  miBrowser: 'Mozilla/5.0 (Linux; U; Android 13; en-in; 2201117TI Build/TKQ1.221114.001) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/112.0.5615.136 Mobile Safari/537.36 XiaoMi/MiuiBrowser/14.4.0-g',
  operaAndroid: 'Mozilla/5.0 (Linux; Android 13; SM-A536E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36 OPR/83.0.4388.80741',
  ucAndroid: 'Mozilla/5.0 (Linux; U; Android 11; en-US; RMX2195 Build/RP1A.200720.011) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/100.0.4896.58 UCBrowser/13.4.0.1306 Mobile Safari/537.36',
  edgeAndroid: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36 EdgA/126.0.2592.80',
  ipadSafari: 'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  windowsChrome: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
};

const input = (over: Partial<LaunchInput>): LaunchInput => ({
  userAgent: UA.windowsChrome, platform: 'Win32', maxTouchPoints: 0,
  standaloneMedia: false, navigatorStandalone: undefined, coarsePointer: false, ...over,
});
const phone = (userAgent: string, platform = 'iPhone') =>
  input({ userAgent, platform, maxTouchPoints: 5, coarsePointer: true });

describe('detectLaunch', () => {
  it('iPhone Safari is an iPhone browser tab', () => {
    expect(detectLaunch(phone(UA.iphoneSafari17))).toEqual({ context: 'ios-browser', os: 'ios', iosBrowser: 'safari', ipad: false });
  });

  it('Chrome on iOS 17 can add to the home screen, with its own share button', () => {
    expect(detectLaunch(phone(UA.iphoneChrome17))).toMatchObject({ context: 'ios-browser', os: 'ios', iosBrowser: 'other' });
  });

  it('Chrome on iOS 15 cannot add to the home screen, so it is sent to Safari', () => {
    expect(detectLaunch(phone(UA.iphoneChrome15)).context).toBe('in-app');
  });

  it('iPadOS in desktop mode, reporting a Mac, is still an iPhone-style browser tab', () => {
    expect(detectLaunch(phone(UA.ipadDesktopMode, 'MacIntel'))).toMatchObject({ context: 'ios-browser', os: 'ios', iosBrowser: 'safari' });
  });

  it.each([['Facebook', UA.iphoneFacebook], ['Instagram', UA.iphoneInstagram]])(
    'the %s in-app browser on iPhone is in-app',
    (_, ua) => expect(detectLaunch(phone(ua))).toMatchObject({ context: 'in-app', os: 'ios' }),
  );

  it('the icon app on iPhone is the app, though its user agent is still an iPhone', () => {
    expect(detectLaunch({ ...phone(UA.iphoneSafari17), navigatorStandalone: true }).context).toBe('icon');
  });

  it.each([['Chrome', UA.androidChrome], ['Samsung Internet', UA.samsungInternet]])(
    'Android %s is an Android browser tab',
    (_, ua) => expect(detectLaunch(phone(ua, 'Linux armv81'))).toMatchObject({ context: 'android-browser', os: 'android' }),
  );

  it.each([['WebView', UA.androidWebView], ['Instagram', UA.androidInstagram]])(
    'an Android %s is in-app',
    (_, ua) => expect(detectLaunch(phone(ua, 'Linux armv81'))).toMatchObject({ context: 'in-app', os: 'android' }),
  );

  it('the icon app on Android is the app', () => {
    expect(detectLaunch({ ...phone(UA.androidChrome, 'Linux armv81'), standaloneMedia: true }).context).toBe('icon');
  });

  it('a large Android tablet sent the desktop site is treated as an Android browser tab', () => {
    expect(detectLaunch(phone(UA.androidTabletDesktopMode, 'Linux x86_64')))
      .toMatchObject({ context: 'android-browser', os: 'other' });
  });

  it.each([['Mi Browser', UA.miBrowser], ['Opera', UA.operaAndroid], ['UC Browser', UA.ucAndroid]])(
    'Android %s cannot install the app, so it is sent to Chrome',
    (_, ua) => expect(detectLaunch(phone(ua, 'Linux armv81'))).toMatchObject({ context: 'in-app', os: 'android' }),
  );

  it('Edge on Android can install the app', () => {
    expect(detectLaunch(phone(UA.edgeAndroid, 'Linux armv81')).context).toBe('android-browser');
  });

  it('an iPhone has the Share button at the bottom', () => {
    expect(detectLaunch(phone(UA.iphoneSafari17)).ipad).toBe(false);
  });

  it.each([['iPad', UA.ipadSafari, 'iPad'], ['iPad in desktop mode', UA.ipadDesktopMode, 'MacIntel']])(
    'an %s is known as an iPad (Share button at the top)',
    (_, ua, platform) => expect(detectLaunch(phone(ua, platform)).ipad).toBe(true),
  );

  it('a Windows computer with a mouse is a computer', () => {
    expect(detectLaunch(input({})).context).toBe('computer');
  });

  it('a Mac with no touch screen is a computer', () => {
    expect(detectLaunch(input({ userAgent: UA.ipadDesktopMode, platform: 'MacIntel', maxTouchPoints: 0 })).context)
      .toBe('computer');
  });
});
