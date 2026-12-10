import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../store';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import * as fullscreen from '../lib/fullscreen';
import RotateDevice from './RotateDevice';
import AppFrame from './chrome/AppFrame';

export default function AppShell() {
  const { t } = useTranslation();
  const settings = useAppStore((s) => s.settings);
  const isOnline = useOnlineStatus();

  /*
   * Full-bleed routes paint to the edges and own their own scrolling: the game
   * board, the game title art, and the category intro. useMatch is exact, so
   * '/app/game/:gameId' would not have covered '/app/game/:gameId/title' and the
   * title art would have inherited the scroll container and the offline banner.
   *
   * The app header that used to live here is gone with the redesign. Home now
   * carries its own, and every other screen is full-bleed. Language switching
   * moved with it - it already exists in Settings.
   */
  const { pathname } = useLocation();
  const fullBleed = /^\/app\/(game|intro)\//.test(pathname);

  useEffect(() => {
    const html = document.documentElement;
    html.className = html.className.replace(/\btext-size-\w+\b/g, '').trim();
    html.classList.add(`text-size-${settings.textSize}`);
  }, [settings.textSize]);

  /*
   * Fullscreen re-entry. Home arms this when the resident starts, resumes or free-plays;
   * from then on a session runs with no browser chrome.
   *
   * No browser lets a page hold fullscreen - Escape and an Android swipe-from-top always
   * let go - so instead of trying to prevent that, we quietly take it back on the next
   * tap. The listeners are on capture so they run before anything calls stopPropagation,
   * and `isFullscreen` is a property read, so the ordinary case costs nothing.
   *
   * Both pointerdown and pointerup are heard because a browser grants fullscreen on a
   * mouse's pointerdown but a finger's pointerup (`grantsActivation`); a request from a
   * finger's pointerdown is refused, so on the tablet re-entry never happened.
   *
   * Unmounting means the resident left /app entirely (sign out, back to the splash), so
   * the chrome goes back to them rather than stranding them in a fullscreen page.
   */
  useEffect(() => {
    function reenter(e: PointerEvent) {
      if (!fullscreen.grantsActivation(e)) return;
      if (fullscreen.isArmed() && !fullscreen.isFullscreen()) void fullscreen.enter();
    }
    document.addEventListener('pointerdown', reenter, true);
    document.addEventListener('pointerup', reenter, true);
    return () => {
      document.removeEventListener('pointerdown', reenter, true);
      document.removeEventListener('pointerup', reenter, true);
      fullscreen.disarm();
      void fullscreen.exit();
    };
  }, []);


  return (
    <AppFrame>
      {/* Offline banner. Also hidden in a game: it carries no action, and it is visible
          on Home before the round starts. */}
      {!isOnline && !fullBleed && (
        <div
          className="bg-accent-amber/20 border-b border-accent-amber flex-none px-6 py-3 text-center"
          // The banner is the one piece of chrome above the screens, so it clears the
          // cutout itself - `.app-root` no longer pads the top for everything.
          style={{ paddingTop: 'calc(0.75rem + var(--safe-top, 0px))' }}
          role="status"
        >
          <p className="text-body-md text-amber-800 font-medium">{t('offline.banner')}</p>
        </div>
      )}

      {/* Main content */}
      {/*
        `min-h-0` is load-bearing. A flex child defaults to `min-height: auto`, which lets
        its content push it taller than its parent - the same content-sizing bug the play
        box exists to kill, one level up.

        The scroll lives here rather than on the document, because .app-root is a fixed
        height box now: without it, a screen taller than the viewport (Settings is 1322px
        at 360px wide) simply paints below the fold with no way to reach it. Task 5 makes
        this conditional, so a game route gets `overflow-hidden` instead.
      */}
      <main
        className={`flex-1 min-h-0 flex flex-col ${fullBleed ? 'overflow-hidden' : 'overflow-y-auto'}`}
        role="main"
      >
        <Outlet />
      </main>

      {/* A cover, not a replacement: the app above stays mounted and keeps its state, so
          tilting a tablet mid-round does not cost the resident the round. */}
      <RotateDevice />
    </AppFrame>
  );
}
