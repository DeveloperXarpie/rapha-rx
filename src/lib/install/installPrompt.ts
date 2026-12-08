/*
 * Android's add-to-home-screen pop-up (T2). Chrome fires `beforeinstallprompt` once,
 * early, often before React has mounted, so main.tsx captures it at start and the
 * welcome page reads it from here. A kept event can be shown once.
 */
export type PromptState = 'waiting' | 'available' | 'accepted' | 'dismissed' | 'installed';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let state: PromptState = 'waiting';
let kept: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function setState(next: PromptState): void {
  state = next;
  listeners.forEach((cb) => cb());
}

export function captureInstallPrompt(target: EventTarget, onInstalled: () => void): void {
  target.addEventListener('beforeinstallprompt', (e) => {
    // Without this Chrome shows its own small banner, which a resident could miss.
    e.preventDefault();
    kept = e as BeforeInstallPromptEvent;
    setState('available');
  });
  target.addEventListener('appinstalled', () => {
    kept = null;
    setState('installed');
    onInstalled();
  });
}

export function getPromptState(): PromptState {
  return state;
}

export function subscribePromptState(cb: () => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

export async function showInstallPrompt(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  const e = kept;
  if (!e) return 'unavailable';
  kept = null;
  await e.prompt();
  const { outcome } = await e.userChoice;
  setState(outcome);
  return outcome;
}

export function resetInstallPromptForTests(): void {
  state = 'waiting';
  kept = null;
  listeners.clear();
}
