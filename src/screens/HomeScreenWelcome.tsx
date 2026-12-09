import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import AppFrame from '../components/chrome/AppFrame';
import type { Launch } from '../lib/install/launchContext';
import { getPromptState, showInstallPrompt, subscribePromptState } from '../lib/install/installPrompt';
import { welcomeVariant } from '../lib/install/welcomeVariant';
import { track } from '../lib/analytics';

/**
 * The only page a phone or tablet browser tab shows (T2): it gets the resident to the
 * home-screen icon, where signup and the games live. Big type, one picture per step,
 * and the three app languages (Tamil joins with T4).
 */
const LANGS = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'kn', label: 'ಕನ್ನಡ' },
] as const;

export default function HomeScreenWelcome({ launch, onContinue }: { launch: Launch; onContinue: () => void }) {
  const { t, i18n } = useTranslation();
  const prompt = useSyncExternalStore(subscribePromptState, getPromptState);
  const alreadyAdded = useAlreadyAdded(launch.context === 'android-browser');
  const variant = welcomeVariant(launch, prompt, alreadyAdded);
  const browser = launch.os === 'ios' ? 'Safari' : 'Chrome';

  const onAdd = async () => {
    const outcome = await showInstallPrompt();
    void track('home_screen_prompt_result', { outcome });
  };

  let title = t('homeScreen.title', 'Add Rapha Rx to your home screen');
  let body: ReactNode;
  switch (variant) {
    case 'ios-steps': {
      // Safari's Share button is at the bottom on iPhone, at the top on iPad.
      const top = launch.iosBrowser === 'other' || launch.ipad;
      body = (
        <Steps>
          <Step n={1} icon={<ShareIcon />}>
            {t('homeScreen.iosShare', 'Tap the Share button {{where}}', {
              where: top
                ? t('homeScreen.iosShareTop', 'at the top of the screen')
                : t('homeScreen.iosShareBottom', 'at the bottom of the screen'),
            })}
            {!top && (
              <Note icon={<MoreIcon />}>{t('homeScreen.iosShareMore', 'If you see ••• instead, tap it first.')}</Note>
            )}
            <Note icon={<CompassIcon />}>
              {t('homeScreen.iosShareMissing', "Can't see the Share button? Tap the Safari icon first.")}
            </Note>
          </Step>
          <Step n={2} icon={<AddSquareIcon />}>
            {t('homeScreen.iosAdd', 'Scroll down and tap "Add to Home Screen"')}
          </Step>
          <Step n={3} icon={<TextChip>{t('homeScreen.addWord', 'Add')}</TextChip>}>
            {t('homeScreen.iosConfirm', 'Tap "Add"')}
          </Step>
          <Step n={4} icon={<AppIcon />}>{t('homeScreen.openIcon', 'Open Rapha Rx from your home screen')}</Step>
        </Steps>
      );
      break;
    }
    case 'android-prompt':
      body = (
        <button
          type="button"
          onClick={onAdd}
          className="w-full rounded-2xl bg-primary-blue text-white text-h3 font-semibold px-6"
          style={{ minHeight: 80 }}
        >
          {t('homeScreen.addButton', 'Add to home screen')}
        </button>
      );
      break;
    case 'android-menu':
      body = (
        <Steps>
          <Step n={1} icon={<DotsVerticalIcon />}>
            {t('homeScreen.androidMenu', 'Tap ⋮ at the top right')}
            <Note icon={<CompassIcon />}>
              {t('homeScreen.androidNoInstall', 'No "Install" or "Add to home screen"? Open this page in Chrome first.')}
            </Note>
          </Step>
          <Step n={2} icon={<AddSquareIcon />}>
            {t('homeScreen.androidAdd', 'Tap "Add to home screen" or "Install app"')}
          </Step>
          <Step n={3} icon={<TextChip>{t('homeScreen.installWord', 'Install')}</TextChip>}>
            {t('homeScreen.androidConfirm', 'Tap "Install", not "Create shortcut"')}
          </Step>
          <Step n={4} icon={<AppIcon />}>
            {t('homeScreen.openIconAndroid', 'Open Rapha Rx from your home screen or your apps')}
          </Step>
        </Steps>
      );
      break;
    case 'android-done':
      title = t('homeScreen.done', 'Done. Open Rapha Rx from your home screen or your apps.');
      body = <><BigIcon /><NotOnHome /></>;
      break;
    case 'already-added':
      title = t('homeScreen.alreadyAdded', 'Rapha Rx is on this phone. Open it from your home screen or your apps.');
      body = <><BigIcon /><NotOnHome /></>;
      break;
    case 'open-in-browser':
      title = t('homeScreen.inAppTitle', 'Open this page in {{browser}}', { browser });
      body = (
        <Steps>
          <Step n={1} icon={<MoreIcon />}>{t('homeScreen.inAppMenu', 'Tap the menu: ••• or ⋮')}</Step>
          <Step n={2} icon={<CompassIcon />}>
            {t('homeScreen.inAppOpen', 'Tap "Open in {{browser}}"', { browser })}
          </Step>
          {launch.os === 'android' && (
            // An Android intent link opens this address straight in Chrome, from any
            // other browser or app.
            <li className="list-none"><a
              href={`intent://${window.location.host}/#Intent;scheme=https;package=com.android.chrome;end`}
              className="w-full rounded-2xl bg-primary-blue text-white text-h3 font-semibold px-6 flex items-center justify-center"
              style={{ minHeight: 80 }}
            >
              {t('homeScreen.openChrome', 'Open in Chrome')}
            </a></li>
          )}
        </Steps>
      );
      break;
    case 'app':
      // HomeScreenGate never renders this page for the app; nothing to show.
      body = null;
      break;
  }

  const showOnce = variant !== 'android-done' && variant !== 'already-added';

  return (
    <AppFrame>
      <main className="flex-1 min-h-0 overflow-y-auto bg-white px-6 py-8 flex flex-col gap-6 text-body-text">
        <img src="/icons/icon-512.png" alt="" aria-hidden="true" className="self-center rounded-3xl shadow"
          style={{ width: 96, height: 96 }} />
        <header className="text-center flex flex-col gap-2">
          <h1 className="text-h2">{title}</h1>
          {showOnce && <p className="text-h3 text-caption-text">{t('homeScreen.once', 'You only do this once.')}</p>}
        </header>
        {body}
        {launch.context === 'android-browser' && (
          // Option B: Android's browser shares the icon app's data, so nobody is locked
          // out when the install fails or makes a shortcut. Not offered on iPhone.
          <p className="text-center text-h3 text-caption-text">
            {t('homeScreen.cantAdd', "Can't add it?")}{' '}
            <button type="button" onClick={onContinue} className="text-primary-blue underline font-semibold"
              style={{ minHeight: 80 }}>
              {t('homeScreen.continueInBrowser', 'Continue in the browser')}
            </button>
          </p>
        )}
        <nav className="mt-auto flex justify-center gap-3" aria-label="Language">
          {LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => void i18n.changeLanguage(l.code)}
              aria-pressed={i18n.resolvedLanguage === l.code}
              className={`rounded-xl px-4 text-h3 border-2 ${i18n.resolvedLanguage === l.code
                ? 'border-primary-blue text-primary-blue' : 'border-transparent text-caption-text'}`}
              style={{ minHeight: 80, minWidth: 80 }}
            >
              {l.label}
            </button>
          ))}
        </nav>
      </main>
    </AppFrame>
  );
}

/** Whether Android says the icon is already on the home screen (production only). */
function useAlreadyAdded(ask: boolean): boolean {
  const [added, setAdded] = useState(false);
  useEffect(() => {
    const nav = navigator as Navigator & { getInstalledRelatedApps?: () => Promise<unknown[]> };
    if (!ask || !nav.getInstalledRelatedApps) return;
    let live = true;
    nav.getInstalledRelatedApps().then((apps) => { if (live) setAdded(apps.length > 0); }).catch(() => {});
    return () => { live = false; };
  }, [ask]);
  return added;
}

function Steps({ children }: { children: ReactNode }) {
  return <ol className="flex flex-col gap-4">{children}</ol>;
}

function Step({ n, icon, children }: { n: number; icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-start gap-4 rounded-2xl bg-app-bg p-4">
      <span className="text-h2 text-primary-blue w-8 shrink-0 text-center" aria-hidden="true">{n}</span>
      <span className="shrink-0 flex items-center justify-center rounded-xl bg-white"
        style={{ width: 56, height: 56 }} aria-hidden="true">{icon}</span>
      <div className="text-h3 flex flex-col gap-2 pt-2">{children}</div>
    </li>
  );
}

function Note({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="flex items-center gap-2 text-body-md text-caption-text">
      <span aria-hidden="true" style={{ width: 28, height: 28 }} className="shrink-0">{icon}</span>
      {children}
    </span>
  );
}

/*
 * Some Android phones (the owner's Galaxy S24+, 2026-12-09) put an installed app in the
 * apps list only, never on the home screen, whatever the launcher setting says.
 */
function NotOnHome() {
  const { t } = useTranslation();
  return (
    <p className="text-body-md text-caption-text text-center">
      {t('homeScreen.notOnHome', 'Not on your home screen? Swipe up to see your apps, then hold Rapha Rx and drag it to the home screen.')}
    </p>
  );
}

function BigIcon() {
  return <img src="/icons/icon-512.png" alt="" aria-hidden="true" className="self-center rounded-3xl shadow"
    style={{ width: 160, height: 160 }} />;
}

function AppIcon() {
  return <img src="/icons/icon-192.png" alt="" style={{ width: 44, height: 44 }} className="rounded-lg shadow-sm" />;
}

function TextChip({ children }: { children: ReactNode }) {
  return <span className="text-btn text-primary-blue">{children}</span>;
}

/* Simple drawings of the real buttons (spec 4): they work in every language. */
const svg = { width: '100%', height: '100%', viewBox: '0 0 24 24', fill: 'none', stroke: '#2A66B8',
  strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

function ShareIcon() {
  return (
    <svg {...svg} style={{ width: 36, height: 36 }}>
      <path d="M12 3v12" /><path d="M8 7l4-4 4 4" /><path d="M6 11H5v10h14V11h-1" />
    </svg>
  );
}

function AddSquareIcon() {
  return (
    <svg {...svg} style={{ width: 36, height: 36 }}>
      <rect x="4" y="4" width="16" height="16" rx="3" /><path d="M12 8v8M8 12h8" />
    </svg>
  );
}

function DotsVerticalIcon() {
  return (
    <svg {...svg} fill="#2A66B8" stroke="none" style={{ width: 36, height: 36 }}>
      <circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" />
    </svg>
  );
}

function MoreIcon() {
  return (
    <svg {...svg} fill="#2A66B8" stroke="none" style={{ width: '100%', height: '100%', maxWidth: 36 }}>
      <circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" />
    </svg>
  );
}

function CompassIcon() {
  return (
    <svg {...svg} style={{ width: '100%', height: '100%', maxWidth: 36 }}>
      <circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" />
    </svg>
  );
}
