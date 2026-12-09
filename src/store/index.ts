import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserProfile, SessionState } from '../lib/db';
import { upsertSessionState, upsertUserProfile, getSessionState } from '../lib/db';
import type { GameCategory, Language, TextSize } from '../styles/tokens';
import { todayISO } from '../lib/dates';
import { track } from '../lib/analytics';
import { logDecision } from '../lib/dev/decisionLog';
import {
  CATEGORY_ORDER, activeCategory, completeCategory, creditsTime, freshSession, isDayComplete,
  normalizeSession, rolloverDue, type LedgerSession,
} from '../lib/sessionLedger';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface UserSettings {
  language: Language;
  textSize: TextSize;
  soundEnabled: boolean;
}

/** The day's ledger. The rules that read and change it live in sessionLedger.ts. */
export type CurrentSession = LedgerSession;

interface AppState {
  // User slice
  activeProfile: UserProfile | null;
  setActiveProfile: (profile: UserProfile) => void;
  clearProfile: () => void;

  // Session slice
  currentSession: CurrentSession;
  /**
   * Rolls the ledger over to a fresh day when its date is stale (D2), unless a game
   * visit holds the day (rolloverDue).
   */
  ensureToday: () => void;
  /** True from a game's board until Home or Free Play. Never persisted. */
  dayHeld: boolean;
  /**
   * Starts a game visit: catches up a stale day first, then holds it, so every round,
   * the score card and the summary of the visit share one day. Holding twice is one hold.
   */
  holdDay: () => void;
  /** Ends the visit's hold (Home, Free Play) and starts a new day if one began meanwhile. */
  releaseDay: () => void;
  /** One second of board time. Credits nothing outside the open category (D3). */
  creditSecond: (gameId: string, gameCategory: GameCategory) => void;
  /** Completes the open category if `gameCategory` is it; otherwise does nothing. */
  completeActiveCategory: (gameCategory: GameCategory) => void;
  markUnlockSeen: (category: GameCategory) => void;
  markEducationSeen: () => void;
  setCurrentGame: (gameId: string) => void;

  // Session shortcuts. Shown outright in dev; in a production build HomeScreen
  // keeps them hidden until the version label is tapped five times, so they ship
  // in the bundle but stay out of a resident's way.
  devCompleteCategory: () => Promise<void>;
  devCompleteToday: () => Promise<void>;
  devResetToday: () => Promise<void>;

  // Settings slice
  settings: UserSettings;
  updateSetting: <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => void;
}

const defaultSettings: UserSettings = {
  language: 'en',
  textSize: 'normal',
  soundEnabled: true,
};

/** Board seconds between Dexie writes; localStorage (Zustand persist) gets every tick. */
const PERSIST_EVERY_SECONDS = 10;

/** The dev decision log says a held day once per hold (ensureToday runs every second). */
let heldLogged = false;

// Helper — persist session to Dexie (called from actions, not part of interface)
// Returns the write promise so callers that need the write to land before reading
// back (the dev helpers) can await it. Normal actions ignore it.
function persistSession(userId: string | undefined, state: CurrentSession): Promise<void> {
  if (!userId) return Promise.resolve();
  const dbState: SessionState = {
    userId,
    // This literal hand-copies every field. Anything missing from it is
    // silently dropped on every write, and a refresh would then lose it.
    date: state.date,
    categoriesCompleted: state.categoriesCompleted,
    currentCategory: state.currentCategory,
    currentGameId: state.currentGameId,
    secondsInCurrentCategory: state.secondsInCurrentCategory,
    sessionStartedAt: state.sessionStartedAt,
    gamesPlayed: state.gamesPlayed,
    unlocksSeen: state.unlocksSeen,
    educationSeen: state.educationSeen,
  };
  return upsertSessionState(dbState).catch(() => {});
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => {
      /** Sets the session and writes it to Dexie. */
      const commit = (updated: CurrentSession) => {
        set({ currentSession: updated });
        return persistSession(get().activeProfile?.userId, updated);
      };

      /** The session with the open category completed, or null when nothing changes. */
      const withCompleted = (prev: CurrentSession, category: GameCategory): CurrentSession | null => {
        const completed = completeCategory(prev.categoriesCompleted, category);
        if (completed === prev.categoriesCompleted) return null;
        const opens = activeCategory(completed);
        logDecision('category', `${category} completed at ${prev.secondsInCurrentCategory} s; ${opens ? `${opens} unlocked` : 'day complete'}`);
        return {
          ...prev,
          categoriesCompleted: completed,
          currentCategory: activeCategory(completed),
          secondsInCurrentCategory: 0,
        };
      };

      return {
      // User slice
      activeProfile: null,

      setActiveProfile: async (profile) => {
        set({ activeProfile: profile });
        set({
          settings: {
            language: profile.language ?? 'en',
            textSize: profile.textSize ?? 'normal',
            soundEnabled: profile.soundEnabled ?? true,
          },
        });

        const today = todayISO();
        const before = get().currentSession.date;
        const existing = await getSessionState(profile.userId, today);
        set({ currentSession: normalizeSession(existing, today) });
        if (before !== today) logDecision('day', `signed in: day ${before} → ${today}`);
      },

      clearProfile: () => {
        set({ activeProfile: null, currentSession: freshSession(todayISO()) });
      },

      // Session slice
      currentSession: freshSession(todayISO()),

      ensureToday: () => {
        const today = todayISO();
        const date = get().currentSession.date;
        if (rolloverDue(date, today, get().dayHeld)) {
          logDecision('day', `new day ${date} → ${today}: fresh session, Memory open`);
          void commit(freshSession(today));
        } else if (date !== today && get().dayHeld && !heldLogged) {
          // Runs every credited second, so said once per hold.
          heldLogged = true;
          logDecision('day', `midnight passed (${today}); a game visit holds ${date} until Home`);
        }
      },

      dayHeld: false,

      holdDay: () => {
        if (get().dayHeld) return;
        get().ensureToday();
        set({ dayHeld: true });
      },

      releaseDay: () => {
        heldLogged = false;
        set({ dayHeld: false });
        get().ensureToday();
      },

      creditSecond: (gameId, gameCategory) => {
        // A game visit holds the day (holdDay), so every second of it credits the day
        // the visit started, even past midnight.
        get().ensureToday();
        const prev = get().currentSession;
        if (!creditsTime(gameCategory, prev.categoriesCompleted)) return;
        if (prev.secondsInCurrentCategory === 0) void track('category_started', { category: gameCategory });
        const firstPlay = !prev.gamesPlayed.includes(gameId);
        const updated: CurrentSession = {
          ...prev,
          secondsInCurrentCategory: prev.secondsInCurrentCategory + 1,
          gamesPlayed: firstPlay ? [...prev.gamesPlayed, gameId] : prev.gamesPlayed,
          sessionStartedAt: prev.sessionStartedAt ?? Date.now(),
        };
        if (firstPlay || updated.secondsInCurrentCategory % PERSIST_EVERY_SECONDS === 0) {
          void commit(updated);
        } else {
          set({ currentSession: updated });
        }
      },

      completeActiveCategory: (gameCategory) => {
        const prev = get().currentSession;
        const next = withCompleted(prev, gameCategory);
        if (!next) return;
        // Was `category_rotated`, fired from GameIntro on every intro; with free
        // choice of game that logged a fake rotation per tile tap.
        void track('category_completed', {
          category: gameCategory,
          seconds_in_category: prev.secondsInCurrentCategory,
          games_played: prev.gamesPlayed,
        });
        if (isDayComplete(next.categoriesCompleted)) void track('day_completed', { games_played: prev.gamesPlayed });
        void commit(next);
      },

      markUnlockSeen: (category) => {
        const prev = get().currentSession;
        if (prev.unlocksSeen.includes(category)) return;
        void track('unlock_seen', { category });
        void commit({ ...prev, unlocksSeen: [...prev.unlocksSeen, category] });
      },

      markEducationSeen: () => {
        const prev = get().currentSession;
        if (prev.educationSeen) return;
        void commit({ ...prev, educationSeen: true });
      },

      setCurrentGame: (gameId) => {
        void commit({ ...get().currentSession, currentGameId: gameId });
      },

      // ─── Session shortcuts ─────────────────────────────────────────────────
      // Each awaits the Dexie write, because the store rehydrates from Dexie on
      // profile load and a state-only change would not survive a refresh.

      /** Completes the open category without playing ten minutes. */
      devCompleteCategory: async () => {
        const prev = get().currentSession;
        const active = activeCategory(prev.categoriesCompleted);
        const next = active ? withCompleted(prev, active) : null;
        if (next) await commit(next);
      },

      // Marks today as fully done so Home shows Free Play without playing.
      devCompleteToday: async () => {
        await commit({
          ...freshSession(todayISO()),
          categoriesCompleted: [...CATEGORY_ORDER],
          currentCategory: null,
          unlocksSeen: [...CATEGORY_ORDER],
          educationSeen: true,
          sessionStartedAt: Date.now(),
        });
      },

      // The inverse, so a fresh day stays testable after devCompleteToday.
      devResetToday: async () => {
        await commit(freshSession(todayISO()));
      },

// Settings slice
      settings: { ...defaultSettings },

      updateSetting: (key, value) => {
        const updated = { ...get().settings, [key]: value };
        set({ settings: updated });

        const profile = get().activeProfile;
        if (profile) {
          const updatedProfile: UserProfile = {
            ...profile,
            language: updated.language,
            textSize: updated.textSize,
            soundEnabled: updated.soundEnabled,
          };
          set({ activeProfile: updatedProfile });
          upsertUserProfile(updatedProfile).catch(() => {});
        }
      },
      };
    },
    {
      name: 'brain-training-store',
      partialize: (state) => ({
        activeProfile: state.activeProfile,
        settings: state.settings,
        currentSession: state.currentSession,
      }),
      /*
       * A reload restores the profile from here, so setActiveProfile never runs and
       * this is the only normalisation a saved session gets before Home renders.
       * Without it a v1.35 session (no unlocksSeen) crashes Home's first render,
       * and yesterday's session flashes up before any effect could reset it.
       */
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AppState>;
        const saved = p.currentSession?.date;
        if (saved && saved !== todayISO()) logDecision('day', `app opened: saved day ${saved} → ${todayISO()}, fresh session`);
        return {
          ...current,
          ...p,
          currentSession: normalizeSession(p.currentSession, todayISO()),
        };
      },
    },
  ),
);
