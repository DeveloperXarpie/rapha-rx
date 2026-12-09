import { StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import './lib/i18n';
import { startTelemetry } from './lib/telemetry/start';
import { registerAppUpdates } from './lib/appUpdate';
import { startProfileMirror } from './lib/profileMirror';
import { captureInstallPrompt } from './lib/install/installPrompt';
import { track } from './lib/analytics';
import App from './App';
import AppBootGate from './components/AppBootGate';
import HomeScreenGate from './components/HomeScreenGate';
import DecisionPanel from './components/dev/DecisionPanel';
import { useAppStore } from './store';
import { debugAllowed } from './lib/debugLevels';
import { setDecisionLogEnabled } from './lib/dev/decisionLog';

// Apply stored text size preference before paint
const stored = localStorage.getItem('brain-training-store');
if (stored) {
  try {
    const state = JSON.parse(stored);
    const textSize = state?.state?.settings?.textSize ?? 'normal';
    document.documentElement.classList.add(`text-size-${textSize}`);
  } catch {
    document.documentElement.classList.add('text-size-normal');
  }
} else {
  document.documentElement.classList.add('text-size-normal');
}

startTelemetry();
// Before React mounts: Chrome offers the add-to-home-screen pop-up once, early.
captureInstallPrompt(window, () => void track('app_installed', {}));
registerAppUpdates();
startProfileMirror();

// The dev decision panel's log: on before the first render, so the app's first decisions
// are kept, and following the signed-in profile (a test profile turns it on in any build).
setDecisionLogEnabled(debugAllowed(useAppStore.getState().activeProfile));
useAppStore.subscribe((s, prev) => {
  if (s.activeProfile !== prev.activeProfile) setDecisionLogEnabled(debugAllowed(s.activeProfile));
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={
      <div className="h-full bg-app-bg flex items-center justify-center">
        <p className="text-h3 text-caption-text">Loading...</p>
      </div>
    }>
      <AppBootGate>
        <HomeScreenGate>
          <App />
        </HomeScreenGate>
      </AppBootGate>
      <DecisionPanel />
    </Suspense>
  </StrictMode>,
);
