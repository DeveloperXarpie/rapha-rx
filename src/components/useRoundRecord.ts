import { useCallback, useEffect, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { useAppStore } from '../store';
import { getTelemetryContext } from '../lib/analytics';
import { APP_VERSION, getInstallId } from '../lib/telemetry/env';
import { closeRound, heartbeat, markRoundHelped, openRound, roundBucket, type RoundEnd } from '../lib/telemetry/rounds';
import { isDayComplete } from '../lib/sessionLedger';
import { isIdleSecond } from '../lib/idleClock';
import { scoreToLevel } from '../lib/dynamicDifficulty';
import type { GameCategory } from '../styles/tokens';
import type { GameVisit } from '../games/types';

/**
 * Holds the Web Lock `round:<id>` until `released` settles. A lock outlives nothing:
 * the browser frees it when the page dies, so start-up recovery in another tab can
 * tell a round still on a board (lock held) from one whose page died (start.ts).
 */
function holdRoundLock(roundId: string, released: Promise<void>): void {
  const locks = (navigator as Navigator & { locks?: LockManager }).locks;
  void locks?.request(`round:${roundId}`, () => released).catch(() => {});
}

const HEARTBEAT_EVERY_S = 10;

interface Args {
  gameId: string;
  gameCategory: GameCategory;
  debug: boolean;
  ladderLevel?: number;
  ladderVersion?: string;
  difficultyScore?: number;
  visit?: GameVisit;
  /** The board is not being played: exit dialog, hidden tab or rotate screen. */
  paused: boolean;
  /** The game is in a study phase, where not touching is expected (idleClock.ts). */
  isStudying: () => boolean;
}

type Ending = Omit<RoundEnd, 'endedAt' | 'categorySecondsAfter' | 'boardSeconds' | 'idleSeconds' | 'touches' | 'helped' | 'helpedAtS'>;

/**
 * Records one round (GameShell remounts per round): opens it when the board mounts,
 * counts board seconds, idle seconds and touches, and closes it as finished, left or,
 * when the board goes away any other way, interrupted. Recording never blocks play.
 */
export function useRoundRecord(a: Args) {
  const roundId = useRef(uuidv4());
  const opened = useRef<Promise<void> | null>(null);
  // lastTouch is set when the board mounts; the first seconds of a round are not idle.
  const counters = useRef({ board: 0, idle: 0, touches: 0, lastTouch: 0 });
  const pausedRef = useRef(a.paused);
  const pendingInterrupt = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Calling this lets go of the round's Web Lock (see holdRoundLock).
  const releaseLock = useRef<() => void>(() => {});
  const args = useRef(a);
  // The helper's tap (T3): the board second it came at, and the write that marks the row.
  const helpedAt = useRef<number | null>(null);
  const helpMarked = useRef<Promise<unknown>>(Promise.resolve());

  // Declared before the effect that opens the round, so it runs first and that effect
  // and the ticker read this render's values.
  useEffect(() => {
    pausedRef.current = a.paused;
    args.current = a;
  });

  const end = useCallback(async (e: Ending) => {
    if (!opened.current) return;
    await opened.current;
    await helpMarked.current;
    const c = counters.current;
    const atS = helpedAt.current;
    await closeRound(roundId.current, {
      ...e,
      endedAt: Date.now(),
      categorySecondsAfter: useAppStore.getState().currentSession.secondsInCurrentCategory,
      boardSeconds: c.board,
      idleSeconds: c.idle,
      touches: c.touches,
      helped: atS !== null,
      helpedAtS: atS ?? undefined,
    }, getTelemetryContext()).catch(() => false);
    releaseLock.current();
  }, []);

  useEffect(() => {
    // React's development double mount: the cleanup below ran and is about to close
    // the round as interrupted. This is the same round coming back, so keep it open.
    if (pendingInterrupt.current) {
      clearTimeout(pendingInterrupt.current);
      pendingInterrupt.current = null;
    }
    if (!opened.current) {
      counters.current.lastTouch = Date.now();
      const { activeProfile, currentSession } = useAppStore.getState();
      const x = args.current;
      if (activeProfile) {
        const ctx = getTelemetryContext();
        opened.current = getInstallId().then((installId) => openRound({
          roundId: roundId.current,
          userId: activeProfile.userId,
          testProfile: activeProfile.testProfile === true,
          date: currentSession.date,
          category: x.gameCategory,
          gameId: x.gameId,
          bucket: roundBucket({ debug: x.debug, gameCategory: x.gameCategory, completed: currentSession.categoriesCompleted }),
          ladderLevel: x.ladderLevel,
          ladderVersion: x.ladderLevel !== undefined ? x.ladderVersion : undefined,
          difficultyScore: x.ladderLevel === undefined ? x.difficultyScore : undefined,
          scoreLevel: x.ladderLevel === undefined && x.difficultyScore !== undefined ? scoreToLevel(x.difficultyScore) : undefined,
          visitId: x.visit?.id ?? roundId.current,
          roundInVisit: x.visit?.round ?? 0,
          dayCompleteAtStart: isDayComplete(currentSession.categoriesCompleted),
          categorySecondsBefore: currentSession.secondsInCurrentCategory,
          startedAt: Date.now(),
          env: ctx.env,
          installId,
          appVersion: APP_VERSION,
          prescriberId: activeProfile.careHomeId ?? null,
          language: activeProfile.language ?? null,
        }, ctx)).catch(() => {});
        holdRoundLock(roundId.current, new Promise<void>((r) => { releaseLock.current = r; }));
      }
    }

    const tick = setInterval(() => {
      if (pausedRef.current || document.visibilityState !== 'visible') return;
      const c = counters.current;
      c.board += 1;
      if (isIdleSecond(Date.now() - c.lastTouch, args.current.isStudying())) c.idle += 1;
      if (c.board % HEARTBEAT_EVERY_S === 0) {
        void heartbeat(roundId.current, { now: Date.now(), boardSeconds: c.board, idleSeconds: c.idle, touches: c.touches })
          .catch(() => {});
      }
    }, 1000);

    return () => {
      clearInterval(tick);
      pendingInterrupt.current = setTimeout(() => {
        pendingInterrupt.current = null;
        void end({ endState: 'interrupted', completedCategory: false });
      }, 0);
    };
  }, [end]);

  const countTouch = useCallback(() => {
    counters.current.touches += 1;
    counters.current.lastTouch = Date.now();
  }, []);

  /**
   * A helper took over (T3). Marks the round once, at this board second; waits for the row
   * to exist, so taps in the round's first moments still mark it.
   */
  const markHelped = useCallback(() => {
    if (helpedAt.current !== null || !opened.current) return;
    const atS = counters.current.board;
    helpedAt.current = atS;
    helpMarked.current = opened.current
      .then(() => markRoundHelped(roundId.current, atS, getTelemetryContext()))
      .catch(() => false);
  }, []);

  /** The round ended normally. Awaited: the score card reads the round log next. */
  const finish = useCallback((e: Omit<Ending, 'endState'>) => end({ ...e, endState: 'finished' }), [end]);

  /** The resident confirmed the exit. */
  const leave = useCallback((outcome?: string) => {
    void end({ endState: 'left', outcome, completedCategory: false });
  }, [end]);

  return { countTouch, finish, leave, markHelped };
}
