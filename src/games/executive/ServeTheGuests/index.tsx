import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { kitButton } from '../../../styles/kitButton';
import type { LevelResult } from '../../../components/GameShell';
import type { LevelConfig } from '../../types';
import { useImagesReady } from '../../../lib/useImagesReady';
import { useReducedMotion } from '../../../lib/useReducedMotion';
import { useStageScale } from '../../../hooks/useStageFit';

import {
  BTN_W, BUBBLE_BOTTOM_Y, BUBBLE_ITEM_GAP, BUBBLE_ITEM_H, BUBBLE_ITEM_W,
  bubbleCentreX, bubbleWidth, CANVAS_H, CANVAS_W, CARD_BTN_DY, CARD_BTN_H, CARD_H,
  CARD_IMG_DY, CARD_IMG_H, CARD_NAME_DY, CARD_NAME_H, CARD_PAD, CARD_W, cardX, cardY,
  COOK_BAR_H, COOK_BAR_W, FACE_BOTTOM_Y, FACE_H, FACE_TOP_Y,
  faceCentreX, GROUND, GUEST_CHIP_H, GUEST_DIAL, GUEST_FONT, guestChipTop,
  HUD_LEFT_X, PATIENCE_BAR_H, patienceBarWidth,
  SAFE_X, TRAY_H, TRAY_W, TRAY_X, TRAY_Y,
} from './geometry';
import {
  ALL_MIDDLE, cookProgress, createInitialState, guestsHandled, spoilProgress, tapDish, tick,
  DEFAULT_CONFIG, type CookBand, type GameState, type Guest, type GuestMix,
} from './model';
import { serveGuestsOutcome } from '../../../lib/roundOutcome';
import {
  BACKGROUND_SRC, BUBBLE_TAIL, BUTTONS, DISH_BY_ID, faceCrop, FRAMES, frameStyle,
  PAINTED_BUTTON_LANG, spriteUrls,
} from './sprites';
import { Bar, type BarTint } from './Bar';
import { BUTTON_SKIN, COLOURS } from './palette';
import { RED_PATIENCE, TIFFIN_SOUNDS, tiffinEvents } from './sound';
import { SOUND_DECISIONS } from '../../../lib/audio/decisions';
import { useGameSound } from '../../../lib/audio/useGameSound';
import { uiPress } from '../../../lib/audio/uiSound';
import { ServeTheGuestsStyles } from './styles';
import StageBackdrop from '../../../components/chrome/StageBackdrop';
import RoundOverMark from '../../../components/RoundOverMark';

// ─── Params ───────────────────────────────────────────────────────────────────

export interface ServeGuestsParams {
  maxItemsPerGuest: number;
  /** Shares of Impatient and Patient guests (D18); the rest are Middle. */
  guestMix: GuestMix;
  guestsPerRound: number;
  patienceBaseS: number;
  patiencePerItemS: number;
  readyWindowS: number;
  /** Plan 3b: seats 2-4, counter 3-6, the smallest order, the cook band, the respawn gap. */
  seats: number;
  counterSize: number;
  minItemsPerGuest: number;
  cookBand: CookBand;
  respawnMinS: number;
  respawnMaxS: number;
}

const DEFAULT_PARAMS: ServeGuestsParams = {
  maxItemsPerGuest: 2,
  guestMix: ALL_MIDDLE,
  guestsPerRound: DEFAULT_CONFIG.totalGuests,
  patienceBaseS: DEFAULT_CONFIG.patienceBase,
  patiencePerItemS: DEFAULT_CONFIG.patiencePerItem,
  readyWindowS: DEFAULT_CONFIG.readyWindow,
  seats: DEFAULT_CONFIG.seats,
  counterSize: DEFAULT_CONFIG.counterSize,
  minItemsPerGuest: DEFAULT_CONFIG.minItems,
  cookBand: DEFAULT_CONFIG.cookBand,
  respawnMinS: DEFAULT_CONFIG.respawnMin,
  respawnMaxS: DEFAULT_CONFIG.respawnMax,
};

/** The loop runs at 10Hz: fast enough for the bars to read as smooth, cheap enough to idle. */
const TICK_MS = 100;
/** A backgrounded tab can hand back a huge delta; clamp so nothing skips a whole state. */
const MAX_DT = 0.5;

interface Props {
  levelConfig: LevelConfig;
  onLevelComplete: (result: LevelResult) => void;
  /** Test/config override for the OS media query. */
  reducedMotion?: boolean;
}

export default function ServeTheGuests({ levelConfig, onLevelComplete, reducedMotion }: Props) {
  const { t, i18n } = useTranslation();
  const sound = useGameSound(TIFFIN_SOUNDS);

  const params: ServeGuestsParams = useMemo(
    () => ({ ...DEFAULT_PARAMS, ...(levelConfig.params as Partial<ServeGuestsParams>) }),
    [levelConfig.params],
  );

  // The round's settings come from the level (plan 3a), frozen for the round.
  const [state, setState] = useState<GameState>(() => createInitialState(Math.random, {
    totalGuests: params.guestsPerRound,
    readyWindow: params.readyWindowS,
    patienceBase: params.patienceBaseS,
    patiencePerItem: params.patiencePerItemS,
    seats: params.seats,
    counterSize: params.counterSize,
    minItems: params.minItemsPerGuest,
    cookBand: params.cookBand,
    respawnMin: params.respawnMinS,
    respawnMax: params.respawnMaxS,
  }));

  // The counter is dealt once per round and never changes, so this list is stable for the
  // life of the board even though it is derived from state.
  const dealt = state.dishes.map((d) => d.id).join(',');
  const imagesReady = useImagesReady(useMemo(() => spriteUrls(dealt.split(',')), [dealt]));

  // The button art has its word painted in, so only the language it was drawn in gets it.
  const painted = i18n.language.split('-')[0] === PAINTED_BUTTON_LANG;

  const osReducedMotion = useReducedMotion();
  const reduced = reducedMotion ?? osReducedMotion;

  // ── Fit the fixed-size board into whatever space the shell gives us ─────────

  // The board is measured against the play box GameShell hands us, not against the
  // viewport minus a guess at the chrome. See hooks/useStageFit.ts.
  const [stageRef, stage] = useStageScale(CANVAS_W, CANVAS_H, { safe: SAFE_X, ground: GROUND });

  // ── Game loop ───────────────────────────────────────────────────────────────

  const lastTick = useRef(0);

  useEffect(() => {
    // The patience clock must not start behind an image decode, so the loop waits for the
    // sprites in the same way TrainYard's measured encoding window does.
    if (!imagesReady || state.done) return;
    lastTick.current = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(MAX_DT, (now - lastTick.current) / 1000);
      lastTick.current = now;
      setState((prev) => tick(prev, dt, params.maxItemsPerGuest, Math.random, params.guestMix));
    }, TICK_MS);
    return () => window.clearInterval(id);
  }, [imagesReady, state.done, params.maxItemsPerGuest, params.guestMix]);

  // Clear, hold or fail (D20). A fail turns the overlay's button into Replay.
  const outcome = serveGuestsOutcome(state);

  // ── Sound ───────────────────────────────────────────────────────────────────

  /** The last state heard, so each change sounds once. */
  const stateRef = useRef(state);
  useEffect(() => {
    const before = stateRef.current;
    stateRef.current = state;
    const spoiling = (s: GameState, i: number) => spoilProgress(s, s.dishes[i]) > 0;
    for (const { cue, n } of tiffinEvents(before, state, SOUND_DECISIONS.tiffinWarnings, spoiling)) {
      sound.play(cue, { n });
    }
  }, [state, sound]);

  // One sizzle, however many dishes cook. It ends as a dish is ready, so it is a warning too.
  const sizzling = SOUND_DECISIONS.tiffinWarnings && !state.done && state.dishes.some((d) => d.state === 'cooking');
  useEffect(() => { sound.loop('sizzle', sizzling ? 1 : 0); }, [sound, sizzling]);

  useEffect(() => {
    if (!state.done) return;
    sound.fadeAmbience();
    sound.play(outcome, { delay: 0.3 });
  }, [state.done, outcome, sound]);

  const handleDishTap = useCallback((index: number) => {
    if (stateRef.current.dishes[index]?.state === 'cooking') sound.play('dull');
    setState((prev) => tapDish(prev, index));
  }, [sound]);

  // Only ever called from the completion overlay's button, so the `state` it closes over is
  // the finished round's.
  const finish = useCallback(() => {
    uiPress();
    onLevelComplete({
      levelId: levelConfig.id,
      // The model's own clock, which excludes the sprite preload the loop waits on.
      durationSeconds: Math.round(state.t),
      completed: outcome !== 'fail',
      metrics: {
        outcome,
        itemsServed: state.itemsServed,
        itemsRequested: state.itemsRequested,
        guestsFullyServed: state.guestsFullyServed,
        dishesBurnt: state.dishesBurnt,
        walkouts: state.walkouts,
        // Sequencing and Decision-making (FINAL_SPEC 7.1a).
        ordersMultiDish: state.ordersMultiDish,
        ordersInOrder: state.ordersInOrder,
        choiceOpportunities: state.choiceOpportunities,
        urgentChoices: state.urgentChoices,
      },
    });
  }, [levelConfig.id, onLevelComplete, state, outcome]);

  // ── Render ──────────────────────────────────────────────────────────────────

  const handled = guestsHandled(state);
  const guestsLeft = state.config.totalGuests - handled;

  if (!imagesReady) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <ServeTheGuestsStyles reduced={reduced} />
        <p className="text-h3 text-caption-text">
          {t('serveGuests.loading', 'Getting the counter ready…')}
        </p>
      </div>
    );
  }

  return (
    /*
     * Two boxes, and the split matters. The outer one is the stage: `w-full h-full`, so its
     * size comes from the play box above and never from the board below. That is the element
     * the observer watches. Observing the scaled board instead would close an
     * observe-resize-observe loop.
     */
    <div
      ref={stageRef}
      className="w-full h-full overflow-hidden flex justify-center items-start relative"
      // Leftover is painted with the board's own awning and counter: the gradient is
      // the fallback, StageBackdrop is the fill. See chrome/StageBackdrop.tsx.
      style={{ background: stage.ground }}
    >
      <ServeTheGuestsStyles reduced={reduced} />
      <StageBackdrop src={BACKGROUND_SRC} />

      <div
        data-board
        style={{
          position: 'relative',
          flex: '0 0 auto',
          // Centres the board in the leftover height. 0 once the board fills the box.
          marginTop: stage.offsetY,
          width: CANVAS_W * stage.scale,
          height: CANVAS_H * stage.scale,
          overflow: 'hidden',
          borderRadius: 24,
          zIndex: 1,
        }}
      >
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: CANVAS_W,
              height: CANVAS_H,
              transform: `scale(${stage.scale})`,
              transformOrigin: 'top left',
              backgroundImage: `url(${BACKGROUND_SRC})`,
              backgroundSize: `${CANVAS_W}px ${CANVAS_H}px`,
              fontFamily: "'Baloo 2', Inter, system-ui, sans-serif",
            }}
          >
            {state.seats.map((guest, seat) => (
              <SeatView key={seat} seat={seat} seats={state.seats.length} guest={guest} t={t} />
            ))}

            {/* The counter tray, drawn over the guests so they read as standing behind it.
                9-sliced, so its size is free geometry rather than a property of the art. */}
            <div
              style={{
                position: 'absolute', left: TRAY_X, top: TRAY_Y,
                width: TRAY_W, height: TRAY_H,
                ...frameStyle(FRAMES.tray, TRAY_W / FRAMES.tray.w),
              }}
            />

            {state.dishes.map((dish, i) => (
              <DishCard
                key={dish.id}
                index={i}
                state={state}
                onTap={handleDishTap}
                reduced={reduced}
                painted={painted}
                t={t}
              />
            ))}

            {/* Guests remaining, under GameShell's sound button. */}
            <div
              style={{
                position: 'absolute', left: HUD_LEFT_X, top: guestChipTop(stage.scale),
                height: GUEST_CHIP_H, display: 'flex', alignItems: 'center', gap: 9,
                padding: '0 16px 0 7px', borderRadius: GUEST_CHIP_H / 2,
                background: 'rgba(255,247,224,.92)', border: `1px solid ${COLOURS.goldBorder}`,
                boxSizing: 'border-box', boxShadow: '0 2px 5px rgba(70,45,10,.16)',
              }}
            >
              <span
                style={{
                  width: GUEST_DIAL, height: GUEST_DIAL, borderRadius: '50%',
                  background: 'radial-gradient(circle at 35% 30%,#ffe9a8,#f4c23c)',
                  border: `1px solid ${COLOURS.goldBorder}`, boxSizing: 'border-box',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: GUEST_FONT, fontWeight: 800, color: COLOURS.woodDark, lineHeight: 1,
                }}
              >
                {guestsLeft}
              </span>
              <span
                style={{
                  fontSize: GUEST_FONT, fontWeight: 800, color: COLOURS.woodMid,
                  letterSpacing: '.09em', whiteSpace: 'nowrap',
                }}
              >
                {t('serveGuests.guests', 'GUESTS')}
              </span>
            </div>

            {state.done && <RoundOverMark />}
            {state.done && (
              <div
                style={{
                  position: 'absolute', inset: 0, background: 'rgba(38,26,14,.72)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 20,
                }}
              >
                <div
                  style={{
                    width: 860, background: 'linear-gradient(180deg,#fbf1de,#f0e0c6)',
                    border: `8px solid ${COLOURS.creamBorder}`, borderRadius: 40,
                    padding: '48px 56px', textAlign: 'center',
                    boxShadow: '0 18px 50px rgba(0,0,0,.4)',
                  }}
                >
                  <div style={{ fontSize: 72, fontWeight: 800, color: COLOURS.woodDark, lineHeight: 1.1 }}>
                    {outcome === 'fail'
                      ? t('serveGuests.complete.titleTry', "Let's try that again.")
                      : t('serveGuests.complete.title', 'Well served!')}
                  </div>
                  <div style={{ fontSize: 34, color: '#6b5334', marginTop: 14, lineHeight: 1.3 }}>
                    {t('serveGuests.complete.sub', 'You looked after {{served}} of {{total}} guests.', {
                      served: state.guestsFullyServed,
                      total: state.config.totalGuests,
                    })}
                  </div>
                  <button
                    onClick={finish}
                    className="btn-brand btn-green-kit"
                    style={{
                      ...kitButton(96),
                      margin: '36px auto 0', width: 380, padding: 0, cursor: 'pointer',
                    }}
                  >
                    {outcome === 'fail' ? t('btn.replay', 'Replay') : t('btn.continue', 'Continue')}
                  </button>
                </div>
              </div>
            )}
        </div>
      </div>
    </div>
  );
}

// ─── Seat ─────────────────────────────────────────────────────────────────────

type Translate = ReturnType<typeof useTranslation>['t'];

function SeatView({ seat, seats, guest, t }: { seat: number; seats: number; guest: Guest | null; t: Translate }) {
  if (!guest) return null;

  const pct = Math.max(0, Math.min(1, guest.left / guest.patience));
  const patienceTint: BarTint = pct > 0.55 ? 'green' : pct > RED_PATIENCE ? 'amber' : 'red';

  const enter = guest.phase === 'in';
  const leaving = guest.phase === 'out';
  const happy = guest.phase === 'happy';

  const transform = enter
    ? 'translateY(30px)'
    : leaving
      ? 'translateY(26px) rotate(-4deg)'
      : happy
        ? 'translateY(-8px)'
        : 'none';

  const orderLabel = guest.items.map((it) => t(DISH_BY_ID[it.dishId].nameKey, DISH_BY_ID[it.dishId].nameEn)).join(', ');

  const face = faceCrop(guest.faceIndex, FACE_H);
  const bubbleW = bubbleWidth(guest.items.length);

  return (
    <div
      style={{
        position: 'absolute', left: 0, top: 0, width: CANVAS_W, height: CANVAS_H,
        pointerEvents: 'none',
        opacity: enter || leaving ? 0 : 1,
        transform,
        transition: 'opacity .5s, transform .5s',
      }}
    >
      {/* Guest */}
      <div
        role="img"
        aria-label={t('serveGuests.guestOrder', 'Guest waiting for {{order}}', { order: orderLabel })}
        style={{
          position: 'absolute',
          left: faceCentreX(seat, seats) - face.width / 2,
          top: FACE_BOTTOM_Y - FACE_H,
          filter: 'drop-shadow(0 6px 10px rgba(60,40,10,.18))',
          ...face,
        }}
      />

      {/* Order bubble. The wrapper carries no border, so the tail can hang off its bottom
          edge without having to account for the frame's border width. */}
      <div
        style={{
          position: 'absolute',
          left: bubbleCentreX(seat, seats) - bubbleW / 2,
          bottom: CANVAS_H - BUBBLE_BOTTOM_Y,
          width: bubbleW,
          zIndex: 5,
          filter: 'drop-shadow(0 6px 12px rgba(70,45,15,.22))',
        }}
      >
        <img
          src={BUBBLE_TAIL.src}
          alt=""
          style={{
            position: 'absolute', left: (bubbleW - BUBBLE_TAIL.w) / 2, top: '100%',
            width: BUBBLE_TAIL.w, height: BUBBLE_TAIL.h,
          }}
        />
        <div style={{ position: 'relative', width: '100%', boxSizing: 'border-box', ...frameStyle(FRAMES.orderBubble) }}>
        {/* An Impatient guest's cue (D18). A badge until guest-type art exists. */}
        {guest.type === 'impatient' && (
          <span
            aria-hidden
            style={{
              position: 'absolute', left: -14, top: -14, width: 46, height: 46,
              borderRadius: '50%', background: '#d84315', border: '3px solid #fff',
              boxShadow: '0 3px 6px rgba(0,0,0,.3)', fontSize: 26, lineHeight: 1,
              display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2,
            }}
          >
            ⏰
          </span>
        )}
        <div
          style={{
            display: 'flex', flexWrap: 'wrap', gap: BUBBLE_ITEM_GAP,
            alignItems: 'center', justifyContent: 'center',
          }}
        >
          {guest.items.map((item, k) => {
            const def = DISH_BY_ID[item.dishId];
            return (
              <div
                key={k}
                style={{
                  position: 'relative', width: BUBBLE_ITEM_W, height: BUBBLE_ITEM_H,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                <img
                  src={def.src}
                  alt=""
                  style={{
                    maxWidth: BUBBLE_ITEM_W, maxHeight: BUBBLE_ITEM_H, objectFit: 'contain',
                    transition: 'filter .2s',
                    filter: item.served ? 'grayscale(.75) opacity(.45)' : 'none',
                  }}
                />
                {/* The tiffin's steps (FINAL_SPEC 7.1a): numbered when there is more than one. */}
                {guest.items.length > 1 && !item.served && (
                  <span
                    aria-hidden
                    style={{
                      position: 'absolute', left: -6, top: -6, width: 34, height: 34,
                      borderRadius: '50%', background: COLOURS.woodDark, color: '#fff',
                      border: '2px solid #fff', fontSize: 20, fontWeight: 800, lineHeight: 1,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >
                    {k + 1}
                  </span>
                )}
                {item.served && (
                  <span
                    className="sg-pop"
                    style={{
                      position: 'absolute', width: 44, height: 44, borderRadius: '50%',
                      background: '#4caf27', border: '3px solid #fff',
                      boxShadow: '0 3px 6px rgba(0,0,0,.3)', color: '#fff', fontSize: 26,
                      fontWeight: 800, display: 'flex', alignItems: 'center',
                      justifyContent: 'center', lineHeight: 1,
                    }}
                  >
                    ✓
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Patience */}
        <div style={{ marginTop: 10 }}>
          <Bar value={pct} width={patienceBarWidth(guest.items.length)} height={PATIENCE_BAR_H} tint={patienceTint} />
        </div>
        </div>
      </div>

      {guest.float !== null && (
        <span
          className="sg-float"
          style={{
            position: 'absolute',
            // Over the guest's chest, not above their head - the bubble is up there now.
            left: faceCentreX(seat, seats),
            top: FACE_TOP_Y + 110,
            fontSize: 48, fontWeight: 800, color: '#2f7d32',
            textShadow: '0 2px 0 #fff, 0 4px 8px rgba(0,0,0,.25)',
            zIndex: 9,
          }}
        >
          {guest.float}
        </span>
      )}
    </div>
  );
}

// ─── Dish card ────────────────────────────────────────────────────────────────

function DishCard({
  index, state, onTap, reduced, painted, t,
}: {
  index: number;
  state: GameState;
  onTap: (index: number) => void;
  reduced: boolean;
  /** Whether this language gets the painted buttons or the CSS capsules. */
  painted: boolean;
  t: Translate;
}) {
  const dish = state.dishes[index];
  // The counter is dealt per round, so a card's dish comes from the runtime, not from a
  // fixed position in the menu.
  const def = DISH_BY_ID[dish.id];
  const name = t(def.nameKey, def.nameEn);
  const progress = cookProgress(state, dish);
  const nudging = dish.nudgeUntil > state.t;

  // Spoiling is carried by the art, not a filter: the mouldy plate fades in over the last
  // seconds of the ready window. Reduced motion snaps rather than fades.
  const spoil = reduced ? Math.round(spoilProgress(state, dish)) : spoilProgress(state, dish);

  // Idle and cooking are still read by colour as well as by label - washed out, saturating
  // as they go - because those are one dish progressing, not a different dish.
  //
  // Idle does not wash out any further than this. Taken down to near-greyscale it landed on
  // the same dull green as the mouldy art, so a dish nobody had started looked like a dish
  // about to be thrown away - two states that must never be confusable.
  const filter = dish.state === 'idle'
    ? 'saturate(.5) brightness(1.05) opacity(.66)'
    : dish.state === 'cooking'
      ? `saturate(${(0.5 + progress * 0.55).toFixed(3)}) brightness(${(1.05 - progress * 0.05).toFixed(3)}) opacity(${(0.66 + progress * 0.34).toFixed(3)})`
      : 'saturate(1.05)';

  const dishImg = {
    // Near the full card width: the widest plate is the combo at 215x142, and holding it
    // back to leave a generous margin was costing the narrow dishes nothing and this one a lot.
    maxWidth: CARD_W - 8,
    maxHeight: CARD_IMG_H,
    objectFit: 'contain' as const,
    transition: reduced ? 'filter .2s linear' : 'filter .2s linear, opacity .4s linear',
  };

  const label = dish.state === 'idle'
    ? t('serveGuests.prepare', 'MAKE')
    : dish.state === 'cooking'
      ? t('serveGuests.cooking', 'COOKING')
      : dish.state === 'ready'
        ? t('serveGuests.ready', 'SERVE')
        : t('serveGuests.dispose', 'DISPOSE');

  const ariaLabel = dish.state === 'idle'
    ? t('serveGuests.a11y.prepare', 'Prepare {{dish}}', { dish: name })
    : dish.state === 'cooking'
      ? t('serveGuests.a11y.cooking', '{{dish}} is cooking', { dish: name })
      : dish.state === 'ready'
        ? t('serveGuests.a11y.serve', 'Serve {{dish}}', { dish: name })
        : t('serveGuests.a11y.clear', 'Throw away the burnt {{dish}}', { dish: name });

  const skin = BUTTON_SKIN[dish.state];
  const button = BUTTONS[dish.state];
  const buttonH = Math.round(BTN_W * button.h / button.w);

  return (
    <button
      type="button"
      onClick={() => onTap(index)}
      // Not `disabled`: a tap on a cooking dish does nothing, but it is heard.
      aria-disabled={dish.state === 'cooking'}
      aria-label={ariaLabel}
      className={nudging ? 'sg-nudge' : undefined}
      style={{
        position: 'absolute',
        left: cardX(index, state.dishes.length),
        top: cardY(index, state.dishes.length),
        width: CARD_W,
        height: CARD_H,
        // The cell plate. The tray art draws 4x2 cells and the board deals 3 to 6 in 3 columns, so
        // the frame comes from the sprite and the cells are drawn here.
        background: dish.state === 'burnt' ? COLOURS.cellBurnt : COLOURS.cell,
        border: `2px solid ${COLOURS.cellRim}`,
        borderRadius: 18,
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,.85)',
        padding: 0,
        cursor: dish.state === 'cooking' ? 'default' : 'pointer',
        userSelect: 'none',
        fontFamily: 'inherit',
      }}
    >
      {/* Dish */}
      <span
        style={{
          position: 'absolute', left: 0, top: CARD_IMG_DY, width: CARD_W, height: CARD_IMG_H,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        {/* Fresh and mouldy are stacked and cross-faded, so the dish visibly spoils while
            there is still time to serve it rather than only once it has burned. */}
        <img src={def.src} alt="" style={{ ...dishImg, filter, opacity: 1 - spoil }} />
        <img
          src={def.spoiledSrc}
          alt=""
          style={{ ...dishImg, position: 'absolute', filter, opacity: spoil }}
        />
        {dish.state === 'cooking' && (
          <span style={{ position: 'absolute', left: '50%', bottom: 0, transform: 'translateX(-50%)' }}>
            <Bar value={progress} width={COOK_BAR_W} height={COOK_BAR_H} />
          </span>
        )}
      </span>

      {/* Name, or the WASTED marker once it has burned */}
      <span
        style={{
          position: 'absolute', left: 0, top: CARD_NAME_DY,
          width: CARD_W, height: CARD_NAME_H,
          display: 'flex', alignItems: 'flex-start', justifyContent: 'center',
          fontSize: 24, fontWeight: 800, lineHeight: 1.05, textAlign: 'center',
          color: dish.state === 'burnt' ? COLOURS.wasted : COLOURS.woodDark,
        }}
      >
        {dish.state === 'burnt' ? t('serveGuests.wasted', 'WASTED') : name}
      </span>

      {/* Action. Both variants hang from the same baseline, so the button sits in the same
          place whichever one the language gets. */}
      {painted ? (
        <img
          src={button.src}
          alt=""
          className={dish.state === 'ready' ? 'sg-glow' : undefined}
          style={{
            position: 'absolute', left: '50%', top: CARD_BTN_DY + CARD_BTN_H - buttonH,
            transform: 'translateX(-50%)', width: BTN_W, height: buttonH,
          }}
        />
      ) : (
        <span
          className={dish.state === 'ready' ? 'sg-glow' : undefined}
          style={{
            // Both variants hang from the same baseline, one card-padding up from the
            // card's bottom edge, so the pill sits identically whichever the language gets.
            position: 'absolute', left: '50%', bottom: CARD_PAD,
            transform: 'translateX(-50%)', minWidth: BTN_W, padding: '9px 14px',
            borderRadius: 999, background: skin[0],
            border: '3px solid rgba(255,255,255,.75)', boxShadow: `0 4px 0 ${skin[1]}`,
            color: skin[2], fontSize: 22, fontWeight: 800, letterSpacing: 1,
            textAlign: 'center', boxSizing: 'border-box',
          }}
        >
          {label}
        </span>
      )}
    </button>
  );
}
