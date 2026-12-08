import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  captureInstallPrompt, getPromptState, resetInstallPromptForTests, showInstallPrompt, subscribePromptState,
} from '../installPrompt';

const promptEvent = (outcome: 'accepted' | 'dismissed') =>
  Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: vi.fn(async () => {}),
    userChoice: Promise.resolve({ outcome }),
  });

describe('install prompt', () => {
  let target: EventTarget;
  let onInstalled: ReturnType<typeof vi.fn<() => void>>;
  beforeEach(() => {
    resetInstallPromptForTests();
    target = new EventTarget();
    onInstalled = vi.fn<() => void>();
    captureInstallPrompt(target, onInstalled);
  });

  it('starts waiting', () => expect(getPromptState()).toBe('waiting'));

  it('keeps an event that fires before anything listens (before React mounts)', () => {
    const e = promptEvent('accepted');
    target.dispatchEvent(e);
    expect(getPromptState()).toBe('available');
    expect(e.defaultPrevented).toBe(true);
  });

  it('has nothing to show before the browser offers it', async () => {
    expect(await showInstallPrompt()).toBe('unavailable');
  });

  it('reports an accepted pop-up', async () => {
    const e = promptEvent('accepted');
    target.dispatchEvent(e);
    expect(await showInstallPrompt()).toBe('accepted');
    expect(e.prompt).toHaveBeenCalledTimes(1);
    expect(getPromptState()).toBe('accepted');
  });

  it('reports a dismissed pop-up, which cannot be shown again', async () => {
    target.dispatchEvent(promptEvent('dismissed'));
    expect(await showInstallPrompt()).toBe('dismissed');
    expect(getPromptState()).toBe('dismissed');
    expect(await showInstallPrompt()).toBe('unavailable');
  });

  it('knows when the icon was added', () => {
    target.dispatchEvent(new Event('appinstalled'));
    expect(getPromptState()).toBe('installed');
    expect(onInstalled).toHaveBeenCalledTimes(1);
  });

  it('tells subscribers each time the state changes', async () => {
    const cb = vi.fn();
    const off = subscribePromptState(cb);
    target.dispatchEvent(promptEvent('accepted'));
    await showInstallPrompt();
    expect(cb).toHaveBeenCalledTimes(2);
    off();
    target.dispatchEvent(new Event('appinstalled'));
    expect(cb).toHaveBeenCalledTimes(2);
  });
});
