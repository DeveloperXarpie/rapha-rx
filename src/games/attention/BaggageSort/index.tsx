import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { LevelResult } from '../../../components/GameShell';
import type { BoardChrome, LevelConfig } from '../../types';
import type { BaggageSortParams } from '../../../lib/dynamicDifficulty';
import { ladderParams } from '../../../lib/ladders';
import { baggageSortOutcome } from '../../../lib/roundOutcome';
import { useReducedMotion } from '../../../lib/useReducedMotion';
import { useImagesReady } from '../../../lib/useImagesReady';
import { useStageScale } from '../../../hooks/useStageFit';
import { useAppStore } from '../../../store';
import StageBackdrop from '../../../components/chrome/StageBackdrop';
import { useScheduler } from '../../memory/TrainYard/useScheduler';

import Belts from './Belts';
import Header from './Header';
import RoundEndCard from './RoundEndCard';
import { INK, KEYFRAMES } from './boardStyle';
import { BAG_PX, CANVAS_H, CANVAS_W, GROUND, SAFE_X, SIZE_NAMES, type Size } from './geometry';
import { MAX_CAPACITY } from './lanes';
import { LIVES, SIZES_IN_PLAY, dealSchedule, progress } from './round';
import { createSim, type Sim } from './sim';
import { BOARD_SRC, bagSrc, roundSpriteUrls } from './sprites';
import { useBaggageSound } from './useBaggageSound';
import RoundOverMark from '../../../components/RoundOverMark';

const MESSAGE_MS = 1800;
const END_SOUND_MS = 500;
const END_CARD_MS = 900;
/** The app's smallest touch target, CSS px. */
const MIN_TOUCH = 80;

const SIZE_LABEL = ['Tiny', 'Small', 'Medium', 'Large'] as const;

/** What the React layer shows. The bags and belts move outside React, every frame. */
interface View {
  lives: number;
  progress: number;
  counts: number[];
  anyLapped: boolean;
}

const START: View = { lives: LIVES, progress: 0, counts: [0, 0, 0, 0], anyLapped: false };

function viewOf(sim: Sim): View {
  return {
    lives: sim.round.lives,
    progress: progress(sim.round),
    counts: sim.lanes.map((l) => l.length),
    anyLapped: sim.round.laps.some((n) => n > 0),
  };
}

interface BaggageSortProps {
  levelConfig: LevelConfig;
  onLevelComplete: (result: LevelResult) => void;
  chrome?: BoardChrome;
}

export default function BaggageSort({ levelConfig, onLevelComplete, chrome }: BaggageSortProps) {
  const { t } = useTranslation();
  const reducedNow = useReducedMotion();
  const soundOn = useAppStore((s) => s.settings.soundEnabled);
  const updateSetting = useAppStore((s) => s.updateSetting);
  const paused = chrome?.paused ?? false;

  /*
   * All frozen at mount: a re-render must never deal another round underneath the
   * resident. The ladder's first rung fills anything the router did not pass.
   */
  const [params] = useState<BaggageSortParams>(() => ({
    ...(ladderParams('baggage-sort', 1) as BaggageSortParams),
    ...(levelConfig.params as Partial<BaggageSortParams>),
  }));
  const [schedule] = useState(() => dealSchedule(params, Math.random));
  const [reduced] = useState(reducedNow);
  const urls = useMemo(() => roundSpriteUrls(schedule), [schedule]);
  const imagesReady = useImagesReady(urls);

  const sound = useBaggageSound(soundOn, paused);
  const { later } = useScheduler(paused);
  const [stageRef, stage] = useStageScale(CANVAS_W, CANVAS_H, { safe: SAFE_X, ground: GROUND });

  const [view, setView] = useState<View>(START);
  const [aim, setAim] = useState<Size | null>(null);
  const [message, setMessage] = useState<{ kind: 'wrong' | 'full'; lane: Size; n: number } | null>(null);
  const [ended, setEnded] = useState(false);

  const simRef = useRef<Sim | null>(null);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const beltsRef = useRef<HTMLDivElement | null>(null);
  const bagEls = useRef<(HTMLDivElement | null)[]>([]);
  const pointerRef = useRef<number | null>(null);
  const committedRef = useRef(false);

  // ─── The round ─────────────────────────────────────────────────────────────

  useEffect(() => {
    if (!imagesReady) return;
    const say = (kind: 'wrong' | 'full', lane: Size) =>
      setMessage((m) => ({ kind, lane, n: Math.abs(m?.n ?? 0) + 1 }));
    const sim: Sim = createSim(params, schedule, {
      tick: () => sound.tick(),
      pick: () => sound.pick(),
      whoosh: () => sound.whoosh(),
      thud: (size, k, rattle) => sound.thud(size, k, rattle),
      bin: (size, k) => sound.bin(size, k),
      chime: (n) => sound.chime(n),
      full: (lane) => { sound.full(); say('full', lane); },
      wrong: (lane) => { sound.lifeLost(); say('wrong', lane); },
      over: (how) => {
        sound.motor(false, 0);
        later(() => (how === 'done' ? sound.fanfare() : sound.roundLost()), END_SOUND_MS);
        later(() => setEnded(true), END_CARD_MS);
      },
      changed: () => setView(viewOf(sim)),
    }, reduced);
    simRef.current = sim;
    sound.motor(true, params.beltSpeed);
    return () => {
      sound.motor(false, 0);
      simRef.current = null;
    };
  }, [imagesReady, params, schedule, reduced, sound, later]);

  useEffect(() => {
    if (!message || message.n < 0) return;
    return later(() => setMessage((m) => (m?.n === message.n ? { ...m, n: -m.n } : m)), MESSAGE_MS);
  }, [message, later]);

  // ─── The frame loop: stops dead while paused ───────────────────────────────

  useEffect(() => {
    if (!imagesReady) return;
    if (paused) {
      // A bag in the hand goes back to the belt: the release may never reach us.
      pointerRef.current = null;
      simRef.current?.cancel();
      return;
    }
    let frame = 0;
    let last: number | null = null;
    const tick = (now: number) => {
      const sim = simRef.current;
      if (sim) {
        sim.advance(last === null ? 0 : (now - last) / 1000);
        draw(sim, bagEls.current, beltsRef.current);
        setAim(sim.aim());
      }
      last = now;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [imagesReady, paused]);

  // ─── The hand ──────────────────────────────────────────────────────────────

  function toStage(e: PointerEvent) {
    const r = boardRef.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / stage.scale, y: (e.clientY - r.top) / stage.scale };
  }

  function grab(e: PointerEvent, bag: number) {
    if (paused || pointerRef.current !== null) return;
    const p = toStage(e);
    if (!simRef.current?.grab(bag, p.x, p.y)) return;
    e.preventDefault();
    pointerRef.current = e.pointerId;
    try {
      boardRef.current?.setPointerCapture(e.pointerId);
    } catch {
      // The finger is already gone, so no release will ever come.
      letGo(e, false);
    }
  }

  function drag(e: PointerEvent) {
    if (e.pointerId !== pointerRef.current) return;
    const p = toStage(e);
    simRef.current?.moveTo(p.x, p.y);
  }

  function letGo(e: PointerEvent, dropped: boolean) {
    if (e.pointerId !== pointerRef.current) return;
    pointerRef.current = null;
    if (dropped) {
      drag(e);
      simRef.current?.release();
    } else {
      simRef.current?.cancel();
    }
  }

  function commit() {
    const sim = simRef.current;
    if (committedRef.current || !sim) return;
    committedRef.current = true;
    const metrics = sim.metrics();
    const outcome = baggageSortOutcome(metrics);
    onLevelComplete({
      levelId: levelConfig.id,
      durationSeconds: metrics.durationSeconds,
      completed: outcome !== 'fail',
      metrics: { outcome, ...metrics, params },
    });
  }

  // ─── Presentation ──────────────────────────────────────────────────────────

  const inPlay = SIZES_IN_PLAY[params.sizes];
  const laneName = (s: Size) => t(`bs.lane.${SIZE_NAMES[s]}`, SIZE_LABEL[s]);
  // A message past its time keeps its place with a negative n, so the next one counts on.
  const live = message && message.n > 0 ? message : null;
  const line = !imagesReady
    ? ''
    : live?.kind === 'wrong'
      ? t('bs.wrong', 'That is the {{lane}} belt. Try another.', { lane: laneName(live.lane) })
      : live?.kind === 'full'
        ? t('bs.full', 'That belt is full. Wait for it to clear.')
        : t('bs.instruction', 'Drag each bag to its size belt');

  const touch = stage.scale > 0 ? MIN_TOUCH / stage.scale : 0;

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
      <StageBackdrop src={BOARD_SRC} />
      {/* The blurred backdrop alone smears floor above the sky, so the bands wear the art's edges. */}
      {stage.offsetY > 0.5 && (
        <>
          <div
            aria-hidden
            style={{
              position: 'absolute', left: 0, right: 0, top: 0, height: Math.ceil(stage.offsetY),
              pointerEvents: 'none', background: GROUND.top,
            }}
          />
          <div
            aria-hidden
            style={{
              position: 'absolute', left: 0, right: 0, bottom: 0, top: Math.floor(stage.offsetY + stage.height),
              pointerEvents: 'none', background: GROUND.bottom,
            }}
          />
        </>
      )}
      <div
        ref={boardRef}
        data-board
        className={paused ? 'bs-paused' : undefined}
        onPointerMove={drag}
        onPointerUp={(e) => letGo(e, true)}
        onPointerCancel={(e) => letGo(e, false)}
        onLostPointerCapture={(e) => letGo(e, false)}
        style={{
          width: CANVAS_W, height: CANVAS_H, flex: '0 0 auto', zIndex: 1, marginTop: stage.offsetY,
          transform: `scale(${stage.scale})`, transformOrigin: 'top center',
          position: 'relative', overflow: 'hidden', touchAction: 'none',
          fontFamily: "'Baloo 2', sans-serif", userSelect: 'none', WebkitUserSelect: 'none',
        }}
      >
        <img
          src={BOARD_SRC}
          alt=""
          draggable={false}
          style={{ position: 'absolute', inset: 0, width: CANVAS_W, height: CANVAS_H, pointerEvents: 'none' }}
        />

        <Header
          lives={view.lives}
          livesLabel={t('bs.lives', '{{n}} lives left', { n: view.lives })}
          progress={view.progress}
          progressLabel={t('bs.progress', 'Round progress')}
          levelLabel={chrome?.levelLabel ?? ''}
          message={line}
          soundOn={soundOn}
          backLabel={t('btn.exit', 'Exit')}
          soundLabel={t('bs.sound', 'Sound')}
          onBack={() => chrome?.requestExit()}
          backDisabled={chrome?.roundOver ?? false}
          onToggleSound={() => updateSetting('soundEnabled', !soundOn)}
        />

        {!imagesReady ? (
          <p
            style={{
              position: 'absolute', left: 0, right: 0, top: CANVAS_H / 2 - 40, textAlign: 'center',
              fontSize: 48, fontWeight: 700, color: INK,
            }}
          >
            {t('bs.loading', 'Loading…')}
          </p>
        ) : (
          <>
            <Belts
              layerRef={beltsRef}
              capacity={params.laneCapacity}
              counts={view.counts}
              inPlay={inPlay}
              aim={aim}
              refused={live?.kind === 'full' ? live : null}
              showCart={view.anyLapped}
              waitLabel={t('bs.wait', 'WAIT')}
            />
            {schedule.map((b) => {
              const { w, h } = BAG_PX[b.size];
              const padX = Math.max(0, (touch - w) / 2);
              const padY = Math.max(0, (touch - h) / 2);
              return (
                <div
                  key={b.index}
                  ref={(el) => { bagEls.current[b.index] = el; }}
                  className="bs-bag"
                  data-bag={b.index}
                  data-size={b.size}
                  data-state="waiting"
                  onPointerDown={(e) => grab(e, b.index)}
                  style={{ width: w, height: h }}
                >
                  <div style={{ position: 'absolute', left: -padX, right: -padX, top: -padY, bottom: -padY }} />
                  <img
                    src={bagSrc(b.size, b.colour)}
                    alt={t('bs.bag', '{{size}} bag', { size: laneName(b.size) })}
                    draggable={false}
                  />
                </div>
              );
            })}
          </>
        )}
      </div>

      {ended && <RoundOverMark />}
      {ended && (
        <EndLayer
          sim={simRef}
          offsetY={stage.offsetY}
          scale={stage.scale}
          reduced={reduced}
          onAction={commit}
        />
      )}
    </div>
  );
}

/** Puts the bags and belts where the round has them. Runs every frame, outside React. */
function draw(sim: Sim, els: readonly (HTMLDivElement | null)[], belts: HTMLDivElement | null) {
  for (const b of sim.bags) {
    const el = els[b.index];
    if (!el) continue;
    if (el.dataset.state !== b.state) el.dataset.state = b.state;
    if (b.glow && el.dataset.glow === undefined) el.dataset.glow = '';
    if (b.state === 'waiting' || b.state === 'gone') continue;
    const { w, h } = BAG_PX[b.size];
    const { x, y, rot, squash } = b.body;
    el.style.transform = `translate(${x - w / 2}px, ${y - h}px) rotate(${rot}deg) `
      + `scale(${b.scale * (1 + squash)}, ${b.scale * (1 - squash)})`;
    // In a lane, the bag nearer the bin is nearer the player, so it is drawn in front of
    // the bags queued behind it (QC #22). Belt, flight and drag keep the stylesheet's.
    const k = sim.lanes[b.size].indexOf(b.index);
    const z = k < 0 ? '' : String(8 + MAX_CAPACITY - k);
    if (el.style.zIndex !== z) el.style.zIndex = z;
  }
  if (!belts) return;
  const top = belts.querySelector<HTMLElement>('[data-belt]');
  if (top) top.style.backgroundPosition = `0 0, ${sim.beltOffset % 34}px 0, 0 0`;
  for (const lane of belts.querySelectorAll<HTMLElement>('[data-lane]')) {
    lane.style.backgroundPosition = `center ${sim.laneOffset % 112}px, 0 ${sim.laneOffset % 37}px, 0 0, 0 0`;
  }
  const turn = ((sim.beltOffset / 26) * 57.3) % 360;
  for (const r of belts.querySelectorAll<HTMLElement>('[data-roller]')) r.style.transform = `rotate(${turn}deg)`;
}

/** The round-end card's layer: the board's twin, not clipped to the canvas, so it dims the bands. */
function EndLayer({ sim, offsetY, scale, reduced, onAction }: {
  sim: { current: Sim | null }; offsetY: number; scale: number; reduced: boolean; onAction: () => void;
}) {
  const { t } = useTranslation();
  const [metrics] = useState(() => (sim.current?.metrics() ?? null));
  if (!metrics) return null;
  const outcome = baggageSortOutcome(metrics);
  return (
    <div
      style={{
        position: 'absolute', left: '50%', top: offsetY, width: CANVAS_W, height: CANVAS_H,
        transform: `translateX(-50%) scale(${scale})`, transformOrigin: 'top center',
        zIndex: 2, pointerEvents: 'none', fontFamily: "'Baloo 2', sans-serif", userSelect: 'none',
      }}
    >
      <RoundEndCard
        title={outcome === 'clear'
          ? t('bs.end.clear', 'All sorted!')
          : outcome === 'hold' ? t('bs.end.hold', 'Good effort!') : t('bs.end.fail', 'Out of lives')}
        body={outcome === 'fail'
          ? t('bs.end.failBody', 'Let us try that again.')
          : t('bs.end.body', '{{hits}} of {{total}} bags sorted first time', { hits: metrics.hits, total: metrics.bagCount })}
        action={outcome === 'fail' ? t('btn.replay', 'Replay') : t('btn.continue', 'Continue')}
        reduced={reduced}
        onAction={onAction}
      />
    </div>
  );
}
