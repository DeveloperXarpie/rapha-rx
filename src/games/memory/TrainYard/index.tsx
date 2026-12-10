import { useStudyPhase } from '../../../lib/idleClock';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import type { LevelResult } from '../../../components/GameShell';
import type { BoardChrome, GameVisit, LevelConfig } from '../../types';
import type { StationMasterParams } from '../../../lib/dynamicDifficulty';
import { ladderParams } from '../../../lib/ladders';
import { stationMasterOutcome } from '../../../lib/roundOutcome';
import { useReducedMotion } from '../../../lib/useReducedMotion';
import { useImagesReady } from '../../../lib/useImagesReady';
import { useStageScale } from '../../../hooks/useStageFit';
import { SOUND_DECISIONS } from '../../../lib/audio/decisions';
import { useGameSound } from '../../../lib/audio/useGameSound';
import { toggleSound, uiPress } from '../../../lib/audio/uiSound';
import { useAppStore } from '../../../store';
import StageBackdrop from '../../../components/chrome/StageBackdrop';

import FeedbackCard from './FeedbackCard';
import Header from './Header';
import RoundEndCard from './RoundEndCard';
import Tracks from './Tracks';
import { COLOUR_MARK, INK, KEYFRAMES } from './cardStyle';
import {
  CANVAS_H, CANVAS_W, ENGINE, GROUND, SAFE_X, SIGNALS, SPRITE_BELOW_MOUTH, STEM, WAIT_AT,
  engineRoute, slotBox, stationLayout, svgPath, type StationSlot,
} from './geometry';
import { entryFor, paletteFor, type PaletteEntry } from './palette';
import {
  createRound, isDone, roundMetrics, settle, startRound, tap,
  type RoundState, type StationColour,
} from './round';
import {
  BACKGROUND, SIGNAL_GREEN, SIGNAL_RED, STATION_GREY, engineSprite, roundSpriteUrls, stationSprite,
} from './sprites';
import { STATION_SOUNDS } from './sound';
import { useScheduler } from './useScheduler';
import { previousColours, rememberColours } from './visitMemory';
import RoundOverMark from '../../../components/RoundOverMark';

// ─── Timings (spec 9: the builder's call, "brief") ───────────────────────────

/** One committed frame at the start point before a new engine runs in. */
const ARM_MS = 50;
const ARRIVE_MS = 1000;
const RUN_MS = 1200;
const INTO_MS = 600;
const FEEDBACK_MS = 1700;
const BACK_MS = 1000;
/** Reduced motion: the engine jumps, and the card follows after this beat. */
const JUMP_MS = 250;
/** The round-end sound, after the stations' colours have come back. */
const END_SOUND_S = 0.5;

const STEM_D = svgPath(STEM);
const SIGNAL_SIZE = { w: 55, h: 124 };
const WRONG_GLOW = '#FF3B2F';

// ─── Types ───────────────────────────────────────────────────────────────────

type Phase = 'study' | 'hold' | 'dispatch' | 'roundEnd';
type EngineStatus = 'spawn' | 'arrive' | 'waiting' | 'run' | 'into' | 'back';

interface EngineState {
  /** Index into trainOrder; also the element key, so each train mounts fresh. */
  n: number;
  status: EngineStatus;
  /** The station it is running to or backing from. */
  target: number | null;
}

type Outcome = 'correct' | 'wrong';

interface StationMasterProps {
  levelConfig: LevelConfig;
  onLevelComplete: (result: LevelResult) => void;
  visit?: GameVisit;
  chrome?: BoardChrome;
}

// ─── Engine motion ───────────────────────────────────────────────────────────
//
// The engine rides a CSS motion path. Every route shares the stem, so the wait point is
// the same distance along all of them: swapping the path while the engine waits does
// not move it, and only `offset-distance` is ever transitioned.

function engineMotion(
  e: EngineState, slots: readonly StationSlot[], reduced: boolean,
): { d: string; at: number; ms: number; opacity: number } {
  const route = e.target !== null ? engineRoute(slots[e.target]) : null;
  const m = (() => {
    switch (e.status) {
      case 'spawn': return { d: STEM_D, at: 0, ms: 0, opacity: 1 };
      case 'arrive': return { d: STEM_D, at: WAIT_AT, ms: ARRIVE_MS, opacity: 1 };
      case 'waiting': return { d: STEM_D, at: WAIT_AT, ms: 0, opacity: 1 };
      case 'run': return { d: route!.d, at: route!.stopAt, ms: RUN_MS, opacity: 1 };
      case 'into': return { d: route!.d, at: route!.intoAt, ms: INTO_MS, opacity: 0 };
      case 'back': return { d: route!.d, at: WAIT_AT, ms: BACK_MS, opacity: 1 };
    }
  })();
  return reduced ? { ...m, ms: 0 } : m;
}

function Engine({ engine, entry, slots, reduced }: {
  engine: EngineState; entry: PaletteEntry; slots: readonly StationSlot[]; reduced: boolean;
}) {
  const m = engineMotion(engine, slots, reduced);
  const style: CSSProperties = {
    position: 'absolute', left: 0, top: 0, width: ENGINE.w, height: ENGINE.h, zIndex: 5,
    offsetPath: `path("${m.d}")`,
    offsetDistance: `${m.at}px`,
    offsetRotate: 'auto 90deg',
    opacity: m.opacity,
    transition: m.ms > 0
      ? `offset-distance ${m.ms}ms cubic-bezier(.45,.05,.35,1), opacity ${m.ms}ms linear`
      : 'none',
    filter: [entry.filter, 'drop-shadow(0 6px 6px rgba(0, 0, 0, .3))'].filter(Boolean).join(' '),
    pointerEvents: 'none',
  };
  return <img src={engineSprite(entry.base).src} alt="" draggable={false} style={style} />;
}

// ─── Board ───────────────────────────────────────────────────────────────────

export default function StationMaster({ levelConfig, onLevelComplete, visit, chrome }: StationMasterProps) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const soundOn = useAppStore((s) => s.settings.soundEnabled);
  const sound = useGameSound(STATION_SOUNDS);

  // The ladder's first rung fills anything the router did not pass.
  const params = useMemo<StationMasterParams>(() => ({
    ...(ladderParams('train-yard', 1) as StationMasterParams),
    ...(levelConfig.params as Partial<StationMasterParams>),
  }), [levelConfig.params]);
  const palette = useMemo(
    () => paletteFor(params.similarColours, params.stationCount),
    [params.similarColours, params.stationCount],
  );
  const slots = useMemo(() => stationLayout(params.stationCount), [params.stationCount]);
  const studyMs = params.stationCount * params.signMsPerStation;

  /** Frozen: a re-render must never reshuffle the round underneath the resident. */
  const [setup] = useState(() => createRound(
    params.stationCount, Math.random, previousColours(visit?.id), palette.map((e) => e.base),
  ));

  const [round, setRoundState] = useState<RoundState>(() => startRound(setup));
  const roundRef = useRef(round);
  const setRound = useCallback((next: RoundState) => {
    roundRef.current = next;
    setRoundState(next);
  }, []);

  const [phase, setPhase] = useState<Phase>('study');
  // Watching the signs and the hold are looking, not touching: no idle pause.
  useStudyPhase(phase === 'study' || phase === 'hold');
  const [engine, setEngine] = useState<EngineState | null>(null);
  const [signalGreen, setSignalGreen] = useState(false);
  const [flash, setFlash] = useState<{ station: number; kind: Outcome } | null>(null);
  const [card, setCard] = useState<{ kind: Outcome; colour: StationColour } | null>(null);

  const paused = chrome?.paused ?? false;
  const scheduler = useScheduler(paused);
  const later = scheduler.later;
  const committedRef = useRef(false);
  const mountedAt = useRef(0);
  useEffect(() => { mountedAt.current = Date.now(); }, []);

  /*
   * The timers hold on `paused` (useScheduler); this holds what is already moving: an
   * engine's CSS transition and the cards' and stations' CSS animations. Only the ones
   * running at the pause are resumed, because play() on a finished one replays it.
   */
  const boardRef = useRef<HTMLDivElement | null>(null);
  const frozen = useRef<Animation[]>([]);
  useEffect(() => {
    const board = boardRef.current;
    if (!board) return;
    if (paused) {
      frozen.current = board.getAnimations({ subtree: true }).filter((a) => a.playState === 'running');
      frozen.current.forEach((a) => a.pause());
    } else {
      frozen.current.forEach((a) => a.play());
      frozen.current = [];
    }
  }, [paused]);

  const spriteUrls = useMemo(() => roundSpriteUrls(setup.stationColours), [setup]);
  const imagesReady = useImagesReady(spriteUrls);

  const colourName = useCallback((c: StationColour) => {
    const id = entryFor(palette, c).id;
    return t(`sm.colour.${id}`, id.charAt(0).toUpperCase() + id.slice(1));
  }, [palette, t]);

  // ─── Phases ────────────────────────────────────────────────────────────────

  /** Puts train `n` on the stem and runs it in from the bottom edge to the signals. */
  const bringIn = useCallback((n: number) => {
    // The first train runs in during the memory hold, which stays quiet (decision Q1).
    if (n > 0 || SOUND_DECISIONS.memoryStudySound) {
      if (!reduced) sound.play('arrive', { delay: ARM_MS / 1000 });
      sound.play('brake', { delay: reduced ? 0 : (ARM_MS + ARRIVE_MS) / 1000 });
    }
    if (reduced) {
      setEngine({ n, status: 'waiting', target: null });
      return;
    }
    setEngine({ n, status: 'spawn', target: null });
    const step = (status: EngineStatus) =>
      setEngine((e) => (e && e.n === n ? { ...e, status } : e));
    later(() => step('arrive'), ARM_MS);
    later(() => step('waiting'), ARM_MS + ARRIVE_MS);
  }, [later, reduced, sound]);

  // Study opens only once every sprite is decoded: a decode inside the window shortens it.
  useEffect(() => {
    if (!imagesReady || phase !== 'study') return;
    sound.play('study');
    return later(() => {
      sound.play('shutter');
      setPhase('hold');
      bringIn(0);
      later(() => setPhase('dispatch'), params.retentionHoldMs);
    }, studyMs);
  }, [imagesReady, phase, later, bringIn, studyMs, params.retentionHoldMs, sound]);

  const finish = useCallback(() => {
    rememberColours(visit?.id, setup.stationColours);
    sound.play('home');
    sound.play(stationMasterOutcome(roundMetrics(roundRef.current)), { delay: END_SOUND_S });
    setEngine(null);
    setPhase('roundEnd');
  }, [visit?.id, setup.stationColours, sound]);

  // "Your turn": the taps have opened, at the start and after a wrong station.
  const yourTurn = phase === 'dispatch' && engine?.status === 'waiting' && !round.busy;
  useEffect(() => {
    if (yourTurn) sound.play('whistle');
  }, [yourTurn, sound]);

  function handleTap(position: number) {
    if (paused || phase === 'roundEnd') return;
    if (phase !== 'dispatch' || engine?.status !== 'waiting') {
      sound.play('dull');
      return;
    }
    const before = roundRef.current;
    const { state: next, result } = tap(before, position);
    if (result === 'ignored') {
      sound.play('dull');
      return;
    }

    const colour = before.setup.trainOrder[before.current];
    const n = engine.n;
    const run = reduced ? JUMP_MS : RUN_MS;
    setRound(next);
    sound.play('tap');
    sound.play('lever', { delay: 0.12 });
    if (!reduced) sound.play('run', { delay: 0.12 });
    setSignalGreen(true);
    setEngine({ n, status: 'run', target: position });

    later(() => {
      setFlash({ station: position, kind: result });
      setCard({ kind: result, colour });
      // By train, so the chime climbs through the round.
      sound.play(result === 'correct' ? 'chime' : 'wrong', { n: n + 1 });
      if (result === 'correct' && !reduced) sound.play('into');
      if (result === 'correct') setEngine((e) => (e ? { ...e, status: 'into' } : e));
    }, run);

    if (result === 'correct') {
      later(() => {
        setFlash(null);
        setCard(null);
        sound.play('lever', { k: 0.5 });
        setSignalGreen(false);
        const settled = settle(roundRef.current);
        setRound(settled);
        if (isDone(settled)) finish();
        else bringIn(n + 1);
      }, run + FEEDBACK_MS);
      return;
    }

    const back = reduced ? 0 : BACK_MS;
    later(() => {
      setFlash(null);
      setCard(null);
      if (!reduced) sound.play('back');
      setEngine((e) => (e ? { ...e, status: 'back' } : e));
    }, run + FEEDBACK_MS);
    later(() => {
      sound.play('lever', { k: 0.5 });
      setSignalGreen(false);
      setRound(settle(roundRef.current));
      setEngine((e) => (e ? { ...e, status: 'waiting' } : e));
    }, run + FEEDBACK_MS + back);
  }

  function commit() {
    if (committedRef.current) return;
    committedRef.current = true;
    uiPress();
    const metrics = roundMetrics(roundRef.current);
    const outcome = stationMasterOutcome(metrics);
    onLevelComplete({
      levelId: levelConfig.id,
      durationSeconds: Math.round((Date.now() - mountedAt.current) / 1000),
      completed: outcome !== 'fail',
      metrics: { outcome, ...metrics, studyMs, holdMs: params.retentionHoldMs },
    });
  }

  // ─── Presentation ──────────────────────────────────────────────────────────

  const [stageRef, stage] = useStageScale(CANVAS_W, CANVAS_H, { safe: SAFE_X, ground: GROUND });

  // Nothing while the images load: the study window has not opened yet. The hold line is
  // neutral because taps are ignored until the hold ends.
  const instruction = !imagesReady
    ? ''
    : phase === 'study'
      ? t('sm.instruction.study', 'Remember the Station Colours')
      : phase === 'hold'
        ? t('sm.instruction.hold', 'Here comes a train...')
        : phase === 'roundEnd'
          ? t('sm.instruction.end', 'Every train is home!')
          : t('sm.instruction.dispatch', 'Tap the station for this train');
  const revealAll = phase === 'study' || phase === 'roundEnd';
  const canTap = !paused && phase === 'dispatch' && engine?.status === 'waiting' && !round.busy;
  const lit = engine && engine.target !== null && (engine.status === 'run' || engine.status === 'into' || engine.status === 'back')
    ? engine.target
    : null;

  const metrics = phase === 'roundEnd' ? roundMetrics(round) : null;
  const outcome = metrics ? stationMasterOutcome(metrics) : null;

  return (
    <div
      ref={stageRef}
      className="w-full h-full overflow-hidden"
      style={{
        display: 'flex', justifyContent: 'center', alignItems: 'flex-start',
        background: stage.ground, position: 'relative',
      }}
    >
      <style>{KEYFRAMES}</style>
      <StageBackdrop src={BACKGROUND.src} />
      {/*
        A phone taller than the board leaves height over. The board's top edge is sky and
        its bottom edge is grass, so the bands wear those colours: the blurred backdrop
        alone reads as a green smear above the sky.
      */}
      {stage.offsetY > 0.5 && (
        <>
          <div
            aria-hidden
            style={{
              position: 'absolute', left: 0, top: 0, width: '100%', height: Math.ceil(stage.offsetY),
              zIndex: 0, pointerEvents: 'none', background: GROUND.top,
            }}
          />
          <div
            aria-hidden
            style={{
              position: 'absolute', left: 0, bottom: 0, width: '100%', top: Math.floor(stage.offsetY + stage.height),
              zIndex: 0, pointerEvents: 'none', background: GROUND.bottom,
            }}
          />
        </>
      )}
      <div
        ref={boardRef}
        data-board
        style={{
          width: CANVAS_W, height: CANVAS_H, flex: '0 0 auto', zIndex: 1,
          marginTop: stage.offsetY,
          transform: `scale(${stage.scale})`, transformOrigin: 'top center',
          position: 'relative', overflow: 'hidden',
          fontFamily: "'Baloo 2', sans-serif", userSelect: 'none',
        }}
      >
        <img
          src={BACKGROUND.src}
          alt=""
          draggable={false}
          style={{ position: 'absolute', inset: 0, width: CANVAS_W, height: CANVAS_H, pointerEvents: 'none' }}
        />

        <Header
          instruction={instruction}
          levelLabel={chrome?.levelLabel ?? ''}
          soundOn={soundOn}
          backLabel={t('btn.exit', 'Exit')}
          soundLabel={t('sm.sound', 'Sound')}
          onBack={() => chrome?.requestExit()}
          backDisabled={chrome?.roundOver ?? false}
          onToggleSound={toggleSound}
        />

        {!imagesReady ? (
          <p
            style={{
              position: 'absolute', left: 0, right: 0, top: CANVAS_H / 2 - 40, textAlign: 'center',
              fontSize: 48, fontWeight: 700, color: INK,
            }}
          >
            {t('sm.loading', 'Loading…')}
          </p>
        ) : (
          <>
            <Tracks slots={slots} lit={lit} />

            {SIGNALS.map((s, i) => {
              const sprite = signalGreen ? SIGNAL_GREEN : SIGNAL_RED;
              return (
                <img
                  key={i}
                  src={sprite.src}
                  alt=""
                  draggable={false}
                  style={{
                    position: 'absolute', zIndex: 3, pointerEvents: 'none',
                    left: s.x - SIGNAL_SIZE.w / 2, top: s.y - SIGNAL_SIZE.h / 2,
                    width: SIGNAL_SIZE.w, height: SIGNAL_SIZE.h,
                    filter: 'drop-shadow(0 5px 4px rgba(0, 0, 0, .3))',
                  }}
                />
              );
            })}

            {engine && (
              <Engine
                key={engine.n}
                engine={engine}
                entry={entryFor(palette, setup.trainOrder[engine.n])}
                slots={slots}
                reduced={reduced}
              />
            )}

            {slots.map((s, i) => {
              const colour = setup.stationColours[i];
              const entry = entryFor(palette, colour);
              const mine = flash?.station === i ? flash.kind : null;
              const coloured = revealAll || mine === 'correct';
              const sprite = coloured ? stationSprite(colour) : STATION_GREY;
              const glow = mine === 'correct' ? entry.hex : mine === 'wrong' ? WRONG_GLOW : null;
              const box = slotBox(s);
              const filter = [
                coloured ? entry.filter : '',
                glow ? `drop-shadow(0 0 14px ${glow}) drop-shadow(0 0 30px ${glow})` : 'drop-shadow(0 6px 6px rgba(0, 0, 0, .22))',
              ].filter(Boolean).join(' ');
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={t('sm.station', 'Station {{n}}', { n: i + 1 })}
                  aria-disabled={!canTap}
                  onClick={() => handleTap(i)}
                  style={{
                    position: 'absolute', left: box.left, top: box.top, width: box.width, height: box.height,
                    zIndex: 10, background: 'none', border: 'none', padding: 0, margin: 0,
                    cursor: canTap ? 'pointer' : 'default', WebkitTapHighlightColor: 'transparent',
                  }}
                >
                  <img
                    src={sprite.src}
                    alt=""
                    draggable={false}
                    style={{
                      position: 'absolute', pointerEvents: 'none',
                      left: s.x - sprite.w / 2 - box.left,
                      top: s.y + SPRITE_BELOW_MOUTH - sprite.h - box.top,
                      width: sprite.w, height: sprite.h, filter,
                      animation: mine && !reduced ? 'sm-pulse 600ms ease-out both' : undefined,
                    }}
                  />
                </button>
              );
            })}

            {card && (
              <FeedbackCard
                key={`${card.kind}-${round.current}-${round.wrongTaps}`}
                kind={card.kind}
                title={card.kind === 'correct' ? t('sm.correct', 'Correct!') : t('sm.oops', 'Oops!')}
                sentence={card.kind === 'correct'
                  ? t('sm.correct.body', 'The {{colour}} train reached the {{colour}} station!', { colour: COLOUR_MARK })
                  : t('sm.oops.body', 'The {{colour}} train reached the wrong station!', { colour: COLOUR_MARK })}
                colourName={colourName(card.colour)}
                reduced={reduced}
              />
            )}

          </>
        )}
      </div>

      {/*
        The round-end layer: the board's twin, scaled and placed the same, but not clipped
        to the canvas, so its dimming reaches the whole play box (the stage clips it).
      */}
      {metrics && outcome && <RoundOverMark />}
      {metrics && outcome && (
        <div
          style={{
            position: 'absolute', left: '50%', top: stage.offsetY, width: CANVAS_W, height: CANVAS_H,
            transform: `translateX(-50%) scale(${stage.scale})`, transformOrigin: 'top center',
            zIndex: 2, pointerEvents: 'none',
            fontFamily: "'Baloo 2', sans-serif", userSelect: 'none',
          }}
        >
          <RoundEndCard
            title={outcome === 'clear'
              ? t('sm.end.clear', 'Great memory!')
              : outcome === 'hold'
                ? t('sm.end.hold', 'Good effort!')
                : t('sm.end.fail', "Let's try that again")}
            body={t('sm.end.body', '{{first}} of {{total}} trains went to the right station first time.', {
              first: metrics.firstTryCorrect, total: metrics.totalTrains,
            })}
            action={outcome === 'fail' ? t('sm.replay', 'Replay') : t('sm.next', 'Next')}
            reduced={reduced}
            onAction={commit}
          />
        </div>
      )}
    </div>
  );
}
