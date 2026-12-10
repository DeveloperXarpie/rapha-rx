import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { detectLaunch, readLaunchInput } from '../lib/install/launchContext';
import { CONTINUE_IN_BROWSER_KEY, gateOn } from '../lib/install/welcomeVariant';
import { applyUpdate, isUpdateReady, subscribeUpdateReady } from '../lib/appUpdate';
import { track } from '../lib/analytics';
import HomeScreenWelcome from '../screens/HomeScreenWelcome';

/**
 * T2 (docs/superpowers/specs/2026-12-08-home-screen-gate-design.md): on a phone or
 * tablet, Rapha Rx runs only from its home-screen icon. A browser tab gets the welcome
 * page on every path, so no profile can be made outside the icon app. iOS is the
 * exception: it is not gated (gateOn, owner 2026-12-10).
 *
 * Decided once, synchronously, on the first render: the app never flashes first.
 */
export default function HomeScreenGate({ children }: { children: ReactNode }) {
  const [launch] = useState(() => detectLaunch(readLaunchInput()));
  const [continued, setContinued] = useState(() => readContinued());
  const gated = gateOn(launch, import.meta.env.DEV, window.location.search, continued);

  if (!gated) return <>{children}</>;
  const onContinue = () => {
    try { localStorage.setItem(CONTINUE_IN_BROWSER_KEY, '1'); } catch { /* still lets them in now */ }
    void track('home_screen_continue_in_browser', {});
    setContinued(true);
  };
  return <GatedPage launch={launch} onContinue={onContinue} />;
}

function readContinued(): boolean {
  try { return localStorage.getItem(CONTINUE_IN_BROWSER_KEY) === '1'; } catch { return false; }
}

function GatedPage({ launch, onContinue }: { launch: ReturnType<typeof detectLaunch>; onContinue: () => void }) {
  const updateReady = useSyncExternalStore(subscribeUpdateReady, isUpdateReady);
  useEffect(() => {
    if (launch.context === 'icon' || launch.context === 'computer') return;
    void track('home_screen_gate_shown', { context: launch.context });
  }, [launch.context]);

  // A waiting update takes over here at once: nothing on this page can be lost, and a
  // phone stuck on this page must be able to receive the fix (owner's S24+ test,
  // 2026-12-08: without this it kept showing the old page). AppUpdater lives inside the
  // router, which is not mounted here. On Android this tab shares its service worker
  // with the icon app; Home in any tab already does the same, so this adds no new risk.
  useEffect(() => {
    if (updateReady) applyUpdate();
  }, [updateReady]);

  return <HomeScreenWelcome launch={launch} onContinue={onContinue} />;
}
