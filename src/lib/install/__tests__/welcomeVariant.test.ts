import { describe, expect, it } from 'vitest';
import { gateOn, welcomeVariant } from '../welcomeVariant';
import type { Launch, LaunchContext } from '../launchContext';

const at = (context: LaunchContext, os: Launch['os'] = 'android'): Launch => ({ context, os, iosBrowser: 'safari', ipad: false });

describe('welcomeVariant', () => {
  it.each(['icon', 'computer'] as const)('%s gets the app', (c) => {
    expect(welcomeVariant(at(c), 'available', false)).toBe('app');
  });

  it('an in-app browser is sent to the real browser', () => {
    expect(welcomeVariant(at('in-app', 'ios'), 'waiting', false)).toBe('open-in-browser');
  });

  it('an iPhone browser tab gets the picture steps', () => {
    expect(welcomeVariant(at('ios-browser', 'ios'), 'waiting', false)).toBe('ios-steps');
  });

  it('Android with the pop-up on offer gets the button', () => {
    expect(welcomeVariant(at('android-browser'), 'available', false)).toBe('android-prompt');
  });

  it.each(['waiting', 'dismissed'] as const)('Android with the pop-up %s gets the browser-menu pictures', (p) => {
    expect(welcomeVariant(at('android-browser'), p, false)).toBe('android-menu');
  });

  it.each(['accepted', 'installed'] as const)('Android after the pop-up was %s says open the icon', (p) => {
    expect(welcomeVariant(at('android-browser'), p, false)).toBe('android-done');
  });

  it('Android with the icon already added says open it, even with the pop-up on offer', () => {
    expect(welcomeVariant(at('android-browser'), 'available', true)).toBe('already-added');
  });
});

describe('gateOn', () => {
  it('gates an Android browser tab', () => expect(gateOn(at('android-browser'), false, '', false)).toBe(true));
  it('never gates the icon app or a computer', () => {
    expect(gateOn(at('icon'), false, '', false)).toBe(false);
    expect(gateOn(at('computer', 'other'), false, '', false)).toBe(false);
  });
  it('ignores ?gate=off in a deployed build', () => expect(gateOn(at('android-browser'), false, '?gate=off', false)).toBe(true));
  it('honours ?gate=off in a local dev build', () => expect(gateOn(at('android-browser'), true, '?gate=off', false)).toBe(false));

  /* Owner, 2026-12-10: iOS is not gated (a QA iPhone could not get past the steps). */
  it.each(['ios-browser', 'in-app'] as const)('never gates an iOS %s', (c) => {
    expect(gateOn(at(c, 'ios'), false, '', false)).toBe(false);
  });

  /*
   * Option B (owner, 2026-12-08): on Android the browser and the icon app share their
   * data, so a resident whose install fails may continue in the browser.
   */
  it('lets an Android browser in once the resident chose to continue there', () => {
    expect(gateOn(at('android-browser'), false, '', true)).toBe(false);
  });
  it('lets a touch tablet sent the desktop site in once the resident chose to continue', () => {
    expect(gateOn(at('android-browser', 'other'), false, '', true)).toBe(false);
  });
  it('never lets an Android in-app browser in (its data is not the browser data)', () => {
    expect(gateOn(at('in-app'), false, '', true)).toBe(true);
  });
});
