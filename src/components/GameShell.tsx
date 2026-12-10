import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSessionContext } from '../session/SessionManager';
import { adjustDifficulty, scoreLevelLabel, scoreToLevel } from '../lib/dynamicDifficulty';
import { recordLastLevel } from '../lib/lastLevel';
import { rotateGateShown, subscribeRotateGate } from '../lib/rotateGate';
import { getGame } from '../lib/gameCatalog';
import { UI_CLOSE_X } from '../lib/uiKit';
import { BoardPaused } from '../lib/boardPaused';
import { IdleTimer, StudyPhase, boardClockRuns } from '../lib/idleClock';
import { HelpMode } from '../lib/helpMode';
import { registerHelpTap } from '../lib/helpTap';
import HelpPlate from './HelpPlate';
import { LeaveOutcome } from '../lib/leaveOutcome';
import { uiPress } from '../lib/audio/uiSound';
import SoundButton from './chrome/SoundButton';
import { useAppStore } from '../store';
import { CATEGORY_SESSION_SECONDS, creditsTime, shouldCompleteCategory } from '../lib/sessionLedger';
import { isDecisionLogEnabled, logDecision, setLive } from '../lib/dev/decisionLog';
import { explainNoMove, explainOutcome } from '../lib/dev/explain';
import { getDifficultyState } from '../lib/db';
import { shouldAdjustDifficulty, type RoundOutcome } from '../lib/roundOutcome';
import { isLadderGame, ladderLength, LADDER_VERSION } from '../lib/ladders';
import { shouldMoveLadder } from '../lib/ladders/movement';
import { advanceLadder } from '../lib/ladders/store';
import { useRoundRecord } from './useRoundRecord';
import Popup from './chrome/Popup';
import type { BoardChrome, GameVisit, LevelConfig } from '../games/types';
import { needsSecondTrip, requestSecondTrip } from '../games/memory/MarketMemory/secondTrip';
import { gardenKeeperPerformance } from '../games/attention/GardenKeeper/model';
import { marketMemoryPerformance } from '../games/memory/MarketMemory/performance';
import { spotFocusPerformance } from '../games/attention/SpotFocus/timing';
import { RoundOver } from '../lib/roundOver';

export interface LevelResult {
  levelId: string;
  durationSeconds: number;
  completed: boolean;
  metrics: Record<string, unknown>;
  newDifficultyScore?: number;
  /** A ladder game's level after this round (plan 3a). */
  newLevel?: number;
}

interface GameShellProps {
  gameId: string;
  gameCategory: 'memory' | 'attention' | 'executive';
  levelConfig: LevelConfig;
  difficultyScore?: number;
  onLevelComplete: (result: LevelResult) => void;
  onExit: () => void;
  children: React.ReactNode;
  /**
   * This round was reached through the debug level jumper, so it is a probe and
   * not a resident's play. It leaves the difficulty score and the "Last time"
   * label alone, and it earns no board time. Analytics still fire, tagged, so the
   * jumper can be used to check instrumentation rather than hiding it.
   */
  debug?: boolean;
  /** This round's place in the visit (GameRouter). */
  visit?: GameVisit;
  /** A ladder game's level (plan 3a); the plate shows it instead of the score's band. */
  ladderLevel?: number;
}

interface Anchor { top: number; left: number; right: number }

/**
 * Where the overlay chrome sits: the corners of the BOARD, not of the play box.
 *
 * The six rotation games letterbox a fixed design canvas into the box, so the box
 * corners are out in the margin beside the artwork - the level badge and the exit
 * visibly floated off the board's edge. Each of those games marks its rendered board
 * with `data-board`; everything else has no such element and keeps the box corners,
 * which is right for a game that fills the box with flow layout.
 *
 * Measured rather than computed, because the canvas size and the fit live inside each
 * game and the shell has no business duplicating either.
 */
function useBoardAnchor(enabled: boolean, gameId: string): [(el: HTMLDivElement | null) => void, Anchor | null] {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [anchor, setAnchor] = useState<Anchor | null>(null);

  const measure = useCallback(() => {
    const box = boxRef.current;
    if (!box) return;
    const board = box.querySelector('[data-board]');
    if (!board) { setAnchor(null); return; }
    const b = board.getBoundingClientRect();
    const p = box.getBoundingClientRect();
    if (b.width <= 0 || b.height <= 0) return;
    /*
     * Clamped at zero: a board that has been given a croppable margin (geometry's SAFE_X)
     * can be drawn wider than the box, and a negative inset would park the level badge and
     * the exit off the side of the screen. The chrome belongs to the box, not the canvas.
     */
    const next = {
      top: Math.max(0, b.top - p.top),
      left: Math.max(0, b.left - p.left),
      right: Math.max(0, p.right - b.right),
    };
    // Sub-pixel equality, or the observer and this state trade updates forever.
    setAnchor((prev) =>
      prev && Math.abs(prev.top - next.top) < 0.5
        && Math.abs(prev.left - next.left) < 0.5
        && Math.abs(prev.right - next.right) < 0.5
        ? prev
        : next);
  }, []);

  const ref = useCallback((el: HTMLDivElement | null) => {
    boxRef.current = el;
    if (el && enabled) measure();
  }, [enabled, measure]);

  useEffect(() => {
    const box = boxRef.current;
    if (!enabled || !box) return;
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    // The board mounts after its sprites decode, and its transform changes on every
    // refit; neither is a resize of the box, so the observer alone would miss both.
    const mo = new MutationObserver(measure);
    mo.observe(box, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'data-board'] });
    /*
     * Both observers fire on connect for the case that matters (the board is already
     * laid out), and the ref callback measures on mount for the case where it is not.
     * Measuring synchronously here as well only added a second render on every mount.
     */
    return () => { ro.disconnect(); mo.disconnect(); };
  }, [enabled, gameId, measure]);

  return [ref, anchor];
}

/**
 * Games that draw their own header, exit and level (Station Master follows its own art,
 * revamp spec 5.1). The shell shows neither its exit nor its level plate for them, and
 * hands the game `chrome` instead, so there is still one way out and one level label, and
 * tells it when to freeze (`chrome.paused`).
 */
const OWN_CHROME_GAMES = new Set(['train-yard', 'baggage-sort']);

/**
 * Games with sound and no button of their own for it. Free Me has sound too, but its board
 * reaches the corner the button takes, so its button is in its own row of controls.
 */
const SOUND_BUTTON_GAMES = new Set(['market-memory', 'spot-focus', 'serve-guests']);

function subscribeVisibility(onChange: () => void) {
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
}
const tabHidden = () => document.visibilityState === 'hidden';


export default function GameShell({
  gameId,
  gameCategory,
  levelConfig,
  difficultyScore,
  onLevelComplete,
  onExit,
  children,
  debug = false,
  visit,
  ladderLevel,
}: GameShellProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { sessionComplete } = useSessionContext();
  const profile = useAppStore((s) => s.activeProfile);
  const creditSecond = useAppStore((s) => s.creditSecond);
  const completeActiveCategory = useAppStore((s) => s.completeActiveCategory);

  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const hidden = useSyncExternalStore(subscribeVisibility, tabHidden, () => false);
  const rotated = useSyncExternalStore(subscribeRotateGate, rotateGateShown, () => false);
  const completedRef = useRef(false);

  /*
   * The category clock. Only board time counts toward a category's ten minutes
   * (FINAL_SPEC Q2, owner decision 2026-11-18): this shell is mounted only while a
   * board is on screen, and the clock also stops for the exit dialog, a hidden tab,
   * the rotate screen, a debug probe and a helped round from the helper's tap
   * (T3; boardClockRuns). Change the rule here.
   *
   * Idle pause (owner, 2026-12-03, launch plan B8): a second also does not count when
   * nobody has touched the board for 30 seconds, unless the game is in a study phase
   * (idleClock.ts).
   *
   * GameShell remounts every round (GameRouter keys it), so each round drops the
   * fraction of a second already counted - up to 1 s per round, accepted.
   *
   * Keep the dependencies to these primitives and the stable store action. The
   * shell re-renders often, and an unstable dependency would restart the
   * interval before it ever fired.
   */
  // One idle measure for the clock and the round record (idleClock.ts, QC bug 1).
  const [idle] = useState(() => new IdleTimer());
  const reportStudy = useCallback((active: boolean) => { idle.setStudying(active, Date.now()); }, [idle]);
  useEffect(() => { idle.touch(Date.now()); }, [idle]);
  // `paused` is the board's own pause (exit dialog, hidden tab, rotate screen), so the
  // clock and the round record stop together.
  const paused = showExitConfirm || hidden || rotated;
  /*
   * The helper system (T3, docs/superpowers/specs/2026-12-09-helper-system-design.md):
   * 4 quick taps on the level plate hand the rest of this round to a helper. The state
   * draws the H; the ref is what the round's end reads, so it is never a render behind.
   */
  const [helped, setHelped] = useState(false);
  const helpedRef = useRef(false);
  const helpTaps = useRef<number[]>([]);
  /*
   * The dev decision panel (docs/superpowers/specs/2026-12-09-dev-decision-panel-design.md):
   * why the clock is or is not counting, logged only when the reason changes. A no-op
   * outside dev mode. Per round, so a new round logs its first reason again.
   */
  const clockReason = useRef<string | null>(null);
  const reportClock = useCallback((reason: string) => {
    setLive({ clock: reason });
    if (reason === clockReason.current) return;
    clockReason.current = reason;
    logDecision('clock', `${gameId}: ${reason}`);
  }, [gameId]);
  const runningReason = useCallback((): string => {
    if (!creditsTime(gameCategory, useAppStore.getState().currentSession.categoriesCompleted)) {
      return `no credit: ${gameCategory} is not the open category`;
    }
    if (idle.isIdle(Date.now())) return 'paused: idle 30 s without a touch';
    return idle.isStudying() ? 'counting (study phase)' : 'counting';
  }, [gameCategory, idle]);
  // A pause (exit dialog, hidden tab, rotate screen) is not the resident ignoring the
  // board: the 30 s start again when it ends. Before the clock's effect, so
  // the clock reads the restarted timer.
  const wasPaused = useRef(paused);
  useEffect(() => {
    if (wasPaused.current && !paused) idle.resume(Date.now());
    wasPaused.current = paused;
  }, [paused, idle]);
  useEffect(() => {
    if (!boardClockRuns({ debug, paused, helped })) {
      reportClock(debug ? 'no credit: level jumper round'
        : helped ? 'no credit: helped round'
          : showExitConfirm ? 'paused: exit dialog'
            : hidden ? 'paused: hidden tab'
              : 'paused: rotate screen');
      return;
    }
    reportClock(runningReason());
    const id = setInterval(() => {
      reportClock(runningReason());
      if (idle.isIdle(Date.now())) return;
      creditSecond(gameId, gameCategory);
    }, 1000);
    return () => clearInterval(id);
  }, [debug, paused, helped, showExitConfirm, hidden, gameId, gameCategory, creditSecond, reportClock, runningReason, idle]);
  // The day this round belongs to, for its level move: the visit's day, which
  // GameRouter's holdDay keeps past midnight.
  const roundDate = useRef(useAppStore.getState().currentSession.date);
  const startedAt = useRef<number>(Date.now());

  // Only the six games the daily session draws from carry a `data-board`; the other
  // nine are left exactly as they were.
  const isRotationGame = getGame(gameId)?.marquee === true;
  const ownChrome = OWN_CHROME_GAMES.has(gameId);
  const [playBoxRef, anchor] = useBoardAnchor(isRotationGame, gameId);

  // The panel's live strip: this round's game, level and today's fail streak (dev only).
  useEffect(() => {
    setLive({ game: gameId, level: ladderLevel !== undefined ? `ladder ${ladderLevel}` : difficultyScore !== undefined ? `score ${difficultyScore.toFixed(3)}` : undefined, failStreak: undefined });
    const userId = useAppStore.getState().activeProfile?.userId;
    if (isDecisionLogEnabled() && userId && ladderLevel !== undefined) {
      void getDifficultyState(userId, gameId, roundDate.current)
        .then((row) => setLive({ failStreak: row?.failStreak ?? 0 }))
        .catch(() => {});
    }
    return () => setLive({ clock: 'no board' });
  }, [gameId, ladderLevel, difficultyScore]);

  const levelLabel = ladderLevel !== undefined
    ? `Level ${ladderLevel}`
    : difficultyScore !== undefined
      ? scoreLevelLabel(difficultyScore)
      : t(`level.${levelConfig.id}`);

  // The round's own record: opened now, closed as finished, left or interrupted.
  const round = useRoundRecord({
    gameId, gameCategory, debug, ladderLevel, ladderVersion: LADDER_VERSION, difficultyScore, visit,
    // The same pause as the board: exit dialog, hidden tab, rotate screen.
    paused,
    idle,
  });
  const { countTouch, markHelped } = round;
  const onTouch = useCallback((e: React.PointerEvent) => {
    // A helper's taps on the level plate are not the resident's touches.
    if (e.target instanceof Element && e.target.closest('[data-help-plate]')) return;
    idle.touch(Date.now());
    countTouch();
  }, [countTouch, idle]);

  /** A tap on the level plate. Once the round has ended, taps no longer count. */
  const onPlateTap = useCallback(() => {
    if (helpedRef.current || completedRef.current) return;
    const next = registerHelpTap(helpTaps.current, Date.now());
    helpTaps.current = next.taps;
    if (!next.fire) return;
    helpedRef.current = true;
    setHelped(true);
    markHelped();
    logDecision('help', `${gameId}: help on about ${Math.round((Date.now() - startedAt.current) / 1000)} s into the round; no more credit, no level move, not scored`);
  }, [markHelped, gameId]);

  async function handleLevelComplete(result: LevelResult) {
    /*
     * Once per round. Not every game guards its own end button, and a double tap would
     * otherwise run two ladder or score steps for one round. GameShell remounts each
     * round, so the guard resets with it.
     */
    if (completedRef.current) return;
    completedRef.current = true;
    // First, so the judgment reads before the ladder line advanceLadder writes.
    logDecision('round', `${gameId}: ${explainOutcome(gameId, result.metrics)}`);
    const noMove = gameId === 'picture-postcard' ? 'postcard' as const
      : debug ? 'debug' as const
        : result.metrics.secondTrip === true ? 'secondTrip' as const
          : helpedRef.current ? 'helped' as const : null;
    if (noMove) logDecision('ladder', `${gameId}: ${explainNoMove(noMove)}`);
    const userId = profile?.userId;
    let newDifficultyScore: number | undefined;

    // Adjust dynamic difficulty score. Picture Postcard is exempt: its own
    // ladder engine is the adaptive authority and already wrote the derived
    // DifficultyState row inside commitTrial (spec SS2.4). A debug round is
    // exempt too - it is a probe at a level someone picked, and letting it move
    // the score would both corrupt the resident's progression and mean the next
    // jump started from wherever the last probe pushed it rather than from the
    // level asked for.
    let newLevel: number | undefined;
    const secondTrip = result.metrics.secondTrip === true;
    const outcome = result.metrics.outcome as RoundOutcome | undefined;

    /*
     * A ladder game (plan 3a) moves on its ladder instead: up on a clear, down after two
     * fails in a row (ladders/movement.ts). Branching here, before the score path, is
     * what lets a fail or a hold reach the ladder at all - the score path below moves
     * these games only on a clear.
     */
    if (ladderLevel !== undefined && isLadderGame(gameId)) {
      if (userId && outcome && shouldMoveLadder({ debug, secondTrip, helped: helpedRef.current })) {
        newLevel = await advanceLadder(userId, gameId, outcome, ladderLength(gameId), roundDate.current);
        // The level just played, which is what "Level n reached" should mean.
        void recordLastLevel(userId, gameId, ladderLevel);
      }
    }

    // A plan-2 game moves its level only on a clear (a hold or a fail repeats it), and
    // Shopping List's second trip never moves it (roundOutcome.ts).
    const adjust = !isLadderGame(gameId) && shouldAdjustDifficulty({
      gameId,
      completed: result.completed,
      outcome: result.metrics.outcome as RoundOutcome | undefined,
      secondTrip: result.metrics.secondTrip === true,
      helped: helpedRef.current,
    });
    if (userId && gameId !== 'picture-postcard' && !debug && adjust) {
      // Calculate performance ratio from metrics
      const performanceRatio = computePerformanceRatio(gameId, result);
      const updated = await adjustDifficulty(userId, gameId, {
        completed: result.completed,
        performanceRatio,
      }, roundDate.current);
      newDifficultyScore = updated.score;

      /*
       * Keep Home's "Last time: level n" in step with the difficulty system
       * without reading through getTodayDifficulty, which writes on a cache
       * miss and on a fresh day returns a warm-up-decayed score rather than
       * the level actually reached.
       *
       * Fire and forget, like the analytics and Firestore writes around it: a
       * failed write costs a level label, not a round. Picture Postcard is
       * outside this branch for the same reason it is exempt above - its ladder
       * runs 1-100 and scoreToLevel's 1-10 would be a different number.
       */
      void recordLastLevel(userId, gameId, scoreToLevel(updated.score));
    }

    /*
     * The round record (spec 2026-12-02): every round is logged with its bucket, end state,
     * level and times, and queued to send. Awaited, because the score card reads the log
     * the moment it opens. Whether this round takes the category past ten minutes is read
     * here, before anything completes it, and finishLevel acts on the same answer.
     */
    const crossed = willComplete();
    if (!debug && creditsTime(gameCategory, useAppStore.getState().currentSession.categoriesCompleted)) {
      const secs = useAppStore.getState().currentSession.secondsInCurrentCategory;
      logDecision('category', `${gameCategory} at round end: ${secs} / ${CATEGORY_SESSION_SECONDS} s → ${crossed ? 'completes now' : 'next round'}`);
    }
    await round.finish({
      completed: result.completed,
      outcome: result.metrics.outcome as string | undefined,
      secondTrip: result.metrics.secondTrip === true,
      metrics: result.metrics,
      // Shopping List's second trip, when one is due, is the round that completes.
      completedCategory: crossed && !secondTripDue(result),
    });

    finishLevel({ ...result, newDifficultyScore, newLevel }, crossed);
  }

  /**
   * Shopping List's second trip (FINAL_SPEC 7.1a): when Memory completes during a
   * visit of two or more rounds, one extra round asks for the first list again before
   * the score card. That round crosses again with `secondTrip` set and completes.
   */
  function secondTripDue(result: LevelResult): boolean {
    return gameId === 'market-memory' && !!visit
      && result.metrics.secondTrip !== true
      && needsSecondTrip({ visitId: visit.id, round: visit.round, secondTripDone: false });
  }

  /** This round takes the open category past its ten minutes. A debug round never does. */
  function willComplete(): boolean {
    // Read the ledger now, not from render: the closure can be a second stale.
    const { categoriesCompleted, secondsInCurrentCategory } = useAppStore.getState().currentSession;
    return !debug && shouldCompleteCategory({
      gameCategory, completed: categoriesCompleted, seconds: secondsInCurrentCategory,
    });
  }

  function finishLevel(result: LevelResult, crossed: boolean) {
    /*
     * A level past the category's ten minutes completes it (D4: the level finishes
     * first) and shows the score card; otherwise the next round starts here. The
     * ledger only completes the open category, so a long round in a completed one
     * or in free play just carries on. A debug round never completes anything.
     * A level left with the X past the threshold does not complete the category:
     * the next finished level will.
     */
    if (crossed && visit && secondTripDue(result)) {
      requestSecondTrip(visit.id);
      onLevelComplete(result);
    } else if (crossed) {
      completeActiveCategory(gameCategory);
      navigate(`/app/game/${gameId}/score`);
    } else {
      onLevelComplete(result);
    }
  }

  // The round-end card is up (RoundOverMark): no exit until Continue or Replay.
  const [roundOver, setRoundOver] = useState(false);

  function handleExit() {
    if (roundOver) return;
    uiPress();
    setShowExitConfirm(true);
  }

  const helpMode = useMemo(() => ({ helped, tap: onPlateTap }), [helped, onPlateTap]);

  const leaveOutcome = useRef<RoundOutcome | null>(null);
  const reportLeave = useCallback((o: RoundOutcome | null) => { leaveOutcome.current = o; }, []);

  function confirmExit() {
    uiPress();
    // Once a round: finishing one already moved the ladder.
    const left = leaveOutcome.current;
    if (!completedRef.current) {
      logDecision('round', `${gameId}: left with the X; ${left ? `counts as ${left.toUpperCase()} (game reported it)` : 'no outcome, no level move'}${left && helpedRef.current ? ', but helped: no level move' : ''}`);
    }
    if (left && profile && isLadderGame(gameId) && !completedRef.current
      && shouldMoveLadder({ debug, secondTrip: false, helped: helpedRef.current })) {
      completedRef.current = true;
      void advanceLadder(profile.userId, gameId, left, ladderLength(gameId), roundDate.current);
    }
    round.leave(left ?? undefined);
    // A round played after the day's session is free play, so leaving it goes
    // back to the library rather than Home.
    navigate(sessionComplete ? '/app/free-play' : '/app/home');
  }

  return (
    <div className="flex flex-col h-full">
      {/* Game content */}
      {/*
        The play box, which is now the whole route. The chrome bar that used to sit above
        it - game name, category tag, level tag and exit - is gone; the level and the exit
        survive as overlays inside this box, so they cost the board no height at all and
        every game grew by the bar's ~56px. The six games on useStageFit take that up on
        their own, because they measure this box rather than the window.

        It has a real height, because every level above it does, so a game can measure this
        box instead of reaching for `window.innerHeight` and subtracting a guess at the
        chrome. `overflow-hidden` is the contract: a game fits or it scales down, it never
        scrolls.

        `data-testid` is not decoration - scripts/portrait-smoke.mjs asserts against this
        exact element, and a structural selector would silently start matching the wrong
        node the next time anyone adds a div here.
      */}
      <div
        ref={playBoxRef}
        data-testid="play-box"
        onPointerDownCapture={onTouch}
        /*
         * No padding for a rotation game. Those six letterbox a fixed canvas, so the
         * padding was 32px of white frame around artwork that was already margined by
         * its own fit - it bought nothing and cost the board a slice of both axes.
         * The other nine lay out in flow and still want the gutter.
         */
        className={`relative flex-1 min-h-0 overflow-hidden flex flex-col ${isRotationGame ? '' : 'p-4'}`}
      >
        {/* Around the overlay plate too, not only the board: the shell's plate reads it. */}
        <HelpMode.Provider value={helpMode}>
        <RoundOver.Provider value={setRoundOver}>
        <LeaveOutcome.Provider value={reportLeave}>
        <StudyPhase.Provider value={reportStudy}>
        <BoardPaused.Provider value={paused}>
        {React.Children.map(children, (child) => {
          if (React.isValidElement(child)) {
            return React.cloneElement(child as React.ReactElement<{
              onLevelComplete?: (result: LevelResult) => void;
              levelConfig?: LevelConfig;
              chrome?: BoardChrome;
            }>, {
              onLevelComplete: handleLevelComplete,
              levelConfig,
              /*
               * `paused`: the exit dialog is open, the tab is hidden or the rotate gate covers
               * the board. An own-chrome game
               * freezes its round on it, so study time does not run out and no train moves
               * behind the dialog, and the round resumes where it was on cancel.
               */
              ...(ownChrome
                ? { chrome: { requestExit: handleExit, levelLabel, paused, roundOver } }
                : {}),
            });
          }
          return child;
        })}
        </BoardPaused.Provider>
        </StudyPhase.Provider>
        </LeaveOutcome.Provider>
        </RoundOver.Provider>

        {/*
          Overlay chrome, declared after the board so it paints above it without a z-index
          race. Picture Postcard renders its own 1-100 ladder level; showing the 0-1
          score's 1-10 label beside it would be two conflicting level numbers.
        */}
        {gameId !== 'picture-postcard' && !ownChrome && (
          /*
           * Centred over the board, per the Sep-9 review. A full-width row rather than
           * `left: 50%` + a transform, because the board is only centred in the box when
           * its fit leaves equal margins; spanning the measured edges centres the plate
           * on the ARTWORK even when it does not.
           *
           * The row stops short of the exit button's column on both sides, so a long
           * translated label runs out of room before it runs underneath the exit.
           */
          <div
            className="absolute z-20 flex justify-center"
            style={{
              // Inset from the board's own corner when there is one, else the box's, and
              // never above a camera cutout: the board's art may run under one, but a
              // control that sits there is unreadable and on some devices untappable.
              top: `max(${(anchor?.top ?? 0) + 8}px, calc(var(--safe-top, 0px) + 8px))`,
              left: (anchor?.left ?? 0) + 60,
              right: (anchor?.right ?? 0) + 60,
              // Never eats a tap meant for the board underneath it.
              pointerEvents: 'none',
            }}
          >
            <HelpPlate><span className="shell-tag-plate">{levelLabel}</span></HelpPlate>
          </div>
        )}

        {SOUND_BUTTON_GAMES.has(gameId) && (
          <SoundButton
            className="absolute z-20"
            style={{
              top: `max(${anchor?.top ?? 0}px, var(--safe-top, 0px))`,
              left: anchor?.left ?? 0,
            }}
          />
        )}

        {!ownChrome && (
          <button
            onClick={handleExit}
            disabled={roundOver}
            /*
             * 44x44 rather than 48x48. Above the WCAG 2.5.5 minimum but deliberately below
             * this app's own 80px touch-min token: exit ends a round, and it should not be
             * easy to hit by accident. This exception applies to exit and nothing else.
             */
            className="absolute z-20 w-11 h-11 shrink-0 rounded-full flex items-center justify-center transition-transform active:scale-95"
            style={{
              top: `max(${(anchor?.top ?? 0) + 8}px, calc(var(--safe-top, 0px) + 8px))`,
              right: (anchor?.right ?? 0) + 8,
              // The kit's art carries the whole button, so no border or fill of our own.
              background: 'none', border: 'none', padding: 0,
              filter: 'drop-shadow(0 3px 6px rgba(0, 0, 0, 0.35))',
              opacity: roundOver ? 0.4 : 1,
            }}
            aria-label={t('btn.exit')}
          >
            <img src={UI_CLOSE_X} alt="" aria-hidden="true" className="w-full h-full" draggable={false} />
          </button>
        )}
        </HelpMode.Provider>
      </div>

      {/* Exit confirmation dialog */}
      {showExitConfirm && (
        <Popup
          title={t('game.exit.confirm.title')}
          message={t('game.exit.confirm.message')}
          actions={[
            { label: t('game.exit.confirm.yes'), onClick: confirmExit },
            { label: t('game.exit.confirm.no'), onClick: () => { uiPress(); setShowExitConfirm(false); }, variant: 'secondary' },
          ]}
        />
      )}
    </div>
  );
}

// ── Performance ratio computation ────────────────────────────────────────────

function computePerformanceRatio(gameId: string, result: LevelResult): number {
  const m = result.metrics;

  if (gameId === 'remember-match') {
    const quizCorrect = (m.quizCorrect as number) ?? 0;
    const quizTotal = (m.quizTotal as number) ?? 1;
    const flipAttempts = (m.flipAttempts as number) ?? 0;
    // Perfect = quizTotal * 2 flips (one for each pair's two cards)
    const optimalFlips = (quizTotal > 0 ? quizTotal : 3) * 2;
    const flipRatio = Math.min(1, optimalFlips / Math.max(1, flipAttempts));
    const quizRatio = quizCorrect / Math.max(1, quizTotal);
    return (flipRatio + quizRatio) / 2;
  }

  if (gameId === 'picture-postcard') {
    const correct = m.correct === true ? 1 : 0;
    const distPenalty = typeof m.errorDistanceNorm === 'number' ? Math.min(0.3, m.errorDistanceNorm) : 0;
    const hintPenalty = 0.1 * ((m.hintsUsed as number) ?? 0);
    return Math.max(0, Math.min(1, correct - distPenalty - hintPenalty));
  }

  if (gameId === 'spot-focus') {
    return spotFocusPerformance({
      found: (m.differencesFound as number) ?? 0,
      total: (m.totalDifferences as number) ?? 1,
      falseTaps: (m.falseTaps as number) ?? 0,
    });
  }

  if (gameId === 'morning-routine-quest') {
    const firstAttempt = (m.firstAttemptPlacements as number) ?? 0;
    const totalCards = (m.totalCards as number) ?? 4;
    const decisionCorrect = m.decisionCorrect;
    let ratio = firstAttempt / Math.max(1, totalCards);
    if (decisionCorrect === false) ratio *= 0.7;
    return ratio;
  }

  if (gameId === 'word-search') {
    const wordsFound  = (m.wordsFound  as number) ?? 0;
    const totalWords  = (m.totalWords  as number) ?? 1;
    const falseDrags  = (m.falseDrags  as number) ?? 0;
    const foundRatio    = wordsFound / Math.max(1, totalWords);
    const accuracyRatio = Math.max(0, 1 - falseDrags / Math.max(1, totalWords * 3));
    return (foundRatio + accuracyRatio) / 2;
  }

  if (gameId === 'shopping-list-recall') {
    const recalled       = (m.itemsRecalled   as number) ?? 0;
    const total          = (m.totalItems      as number) ?? 1;
    const falsePositives = (m.falsePositives  as number) ?? 0;
    const recallRatio   = recalled / Math.max(1, total);
    const precisionRatio = Math.max(0, 1 - falsePositives / Math.max(1, total));
    return (recallRatio + precisionRatio) / 2;
  }

  if (gameId === 'recipe-builder') {
    const firstCorrect   = (m.firstChoiceCorrect as number) ?? 0;
    const totalSteps     = (m.totalSteps         as number) ?? 4;
    const ingCorrect     = m.ingredientDecisionCorrect;
    let ratio = firstCorrect / Math.max(1, totalSteps);
    if (ingCorrect === false) ratio *= 0.8;
    if (ingCorrect === true)  ratio = Math.min(1, ratio * 1.1);
    return ratio;
  }

  if (gameId === 'sequence-repeat') {
    const peak   = (m.peakSequenceLength as number) ?? 0;
    const max    = (m.maxLength          as number) ?? Math.max(1, peak);
    const errors = (m.totalErrors        as number) ?? 0;
    const lengthRatio = Math.min(1, peak / Math.max(1, max));
    const errorPenalty = Math.max(0, 1 - errors * 0.1);
    return (lengthRatio + errorPenalty) / 2;
  }

  if (gameId === 'focus-filter') {
    const firstCorrect = (m.firstAttemptCorrect as number) ?? 0;
    const total        = (m.totalQuestions      as number) ?? 1;
    return firstCorrect / Math.max(1, total);
  }

  if (gameId === 'garden-sequencer') {
    const firstCorrect = (m.firstAttemptCorrect as number) ?? 0;
    const resets       = (m.resetCount          as number) ?? 0;
    // 4 slots total; each reset penalises 10%
    let ratio = firstCorrect / 4;
    ratio = Math.max(0, ratio - resets * 0.1);
    return Math.min(1, ratio);
  }

  if (gameId === 'serve-guests') {
    // Items rather than guests, so the ratio is granular enough to grade a clear; the
    // fail/hold decision itself is serveGuestsOutcome's (roundOutcome.ts).
    const itemsServed    = (m.itemsServed    as number) ?? 0;
    const itemsRequested = (m.itemsRequested as number) ?? 1;
    const dishesBurnt    = (m.dishesBurnt    as number) ?? 0;
    const serveRatio  = itemsServed / Math.max(1, itemsRequested);
    const wastePenalty = Math.min(0.3, dishesBurnt * 0.05);
    return Math.max(0, Math.min(1, serveRatio - wastePenalty));
  }

  if (gameId === 'clear-the-way') {
    // Move efficiency is the whole reading: the puzzle has no fail state and no clock, so
    // a player who thrashes and a player who plans both finish, and only the move count
    // separates them.
    const movesUsed = (m.movesUsed as number) ?? 1;
    const minMoves  = (m.minMoves  as number) ?? 1;
    const resets    = (m.resets    as number) ?? 0;
    const hintsUsed = (m.hintsUsed as number) ?? 0;
    const efficiency = minMoves / Math.max(1, movesUsed);
    return Math.max(0, Math.min(1, efficiency - resets * 0.1 - hintsUsed * 0.15));
  }

  if (gameId === 'garden-keeper') {
    // A deliberate divergence from the house pattern of inlining each game's ratio: this
    // maths is unit-tested against the round model, and a second copy here would drift.
    return gardenKeeperPerformance({
      watered: (m.watered as number) ?? 0,
      targetCount: (m.targetCount as number) ?? 1,
      falseTaps: (m.falseTaps as number) ?? 0,
    });
  }

  if (gameId === 'market-memory') {
    // Wrong picks are penalised harder than misses: picking a twin is the specific
    // failure this game measures, whereas a miss is ordinary forgetting.
    const correct    = (m.correct    as number) ?? 0;
    const wrong      = (m.wrong      as number) ?? 0;
    const listLength = (m.listLength as number) ?? 4;
    const hintsUsed  = (m.hintsUsed  as number) ?? 0;
    return marketMemoryPerformance({ correct, listLength, wrong, hintsUsed });
  }

  // Default for non-dynamic games
  return result.completed ? 0.7 : 0.3;
}
