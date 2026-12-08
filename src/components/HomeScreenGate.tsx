import { useEffect, useState, type ReactNode } from 'react';
import { detectLaunch, readLaunchInput } from '../lib/install/launchContext';
import { gateOn } from '../lib/install/welcomeVariant';
import { track } from '../lib/analytics';
import HomeScreenWelcome from '../screens/HomeScreenWelcome';

/**
 * T2 (docs/superpowers/specs/2026-12-08-home-screen-gate-design.md): on a phone or
 * tablet, Rapha Rx runs only from its home-screen icon. A browser tab gets the welcome
 * page on every path, so no profile can be made outside the icon app.
 *
 * Decided once, synchronously, on the first render: the app never flashes first.
 */
export default function HomeScreenGate({ children }: { children: ReactNode }) {
  const [launch] = useState(() => detectLaunch(readLaunchInput()));
  const gated = gateOn(launch, import.meta.env.DEV, window.location.search);

  if (!gated) return <>{children}</>;
  return <GatedPage launch={launch} />;
}

function GatedPage({ launch }: { launch: ReturnType<typeof detectLaunch> }) {
  useEffect(() => {
    if (launch.context === 'icon' || launch.context === 'computer') return;
    void track('home_screen_gate_shown', { context: launch.context });
  }, [launch.context]);

  // No update is applied from here. On Android this tab shares its service worker with
  // the icon app, which may be mid-round; the icon app's own AppUpdater decides.

  return <HomeScreenWelcome launch={launch} />;
}
