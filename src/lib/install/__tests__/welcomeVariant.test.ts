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
  it('gates a phone browser tab', () => expect(gateOn(at('ios-browser', 'ios'), false, '')).toBe(true));
  it('never gates the icon app or a computer', () => {
    expect(gateOn(at('icon'), false, '')).toBe(false);
    expect(gateOn(at('computer', 'other'), false, '')).toBe(false);
  });
  it('ignores ?gate=off in a deployed build', () => expect(gateOn(at('ios-browser', 'ios'), false, '?gate=off')).toBe(true));
  it('honours ?gate=off in a local dev build', () => expect(gateOn(at('ios-browser', 'ios'), true, '?gate=off')).toBe(false));
});
