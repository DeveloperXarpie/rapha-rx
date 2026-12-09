import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { track } from '../lib/analytics';
import { getGame } from '../lib/gameCatalog';
import { KIT_CORNER } from '../styles/kitButton';

/**
 * The art box is locked to the splash's own aspect, because the splashes are no
 * longer one shape. Three are still the original 540x960 (0.5625); Shopping List
 * and Station Master were re-cut at 1003x1568 (0.6397) for the Sep-9 review,
 * which asked for wider art so the portrait column stops showing blue bars down
 * both sides, and Spot Focus joined them in the Sep-10 drop. A single global
 * constant would letterbox the wide group back to where they started, so the
 * ratio is per-game with the old shape as default.
 */
const DEFAULT_ASPECT = 540 / 960;

const WIDE_ASPECT = 1003 / 1568;

const ART_ASPECT: Record<string, number> = {
  'market-memory': WIDE_ASPECT,
  'train-yard':    WIDE_ASPECT,
  'spot-focus':    WIDE_ASPECT,
  'baggage-sort':  941 / 1672,
};

/*
 * One PLAY button for all six games (QC 27: "Play button and font size should be
 * consistent across all the games"). Sized from the ART box's height, so on a phone,
 * where the art fills the screen's height, every game draws exactly the same button.
 * Its width is 33% of the art's height, which on Tiffin Time's 540x960 splash is the
 * 58% of the width its painted PLAY pill needs covering; the height is the 13.4% the
 * pill and its shadow need. Centred across, the kit's rounded corners.
 */
const PLAY_W_CQH = 33;
const PLAY_H_CQH = 13.4;

/*
 * Only the button's top differs per game: it sits on clear art, in percent of the ART
 * box's height. Each keeps the vertical centre its own rectangle had before the sizes
 * were made one. Shopping List and Spot Focus sit on the pavement below the info panel;
 * Station Master sits lowest because the station master's face runs 55-72%; Baggage
 * Sort over the porter's legs; Tiffin Time over its painted pill; Free Me below its
 * info panel, which hangs lower than the others.
 *
 * The art covers the screen, so a little of it may be cut off. At the portrait column's
 * widest (0.64, `.app-root`) a 540x960 splash loses 6% at the top and the bottom; every
 * top below plus 13.4 stays inside 94%.
 */
const DEFAULT_PLAY_TOP = 68.1;

const PLAY_TOP: Record<string, number> = {
  'market-memory': 69.8,
  'spot-focus':    69.8,
  'train-yard':    83.6,
  'baggage-sort':  71.55,
  'serve-guests':  63.6,
  'clear-the-way': 76.05,
};

/**
 * The screen between the category intro and the board.
 *
 * The background is the supplied artwork rather than composed UI, and
 * deliberately so: splash-*.webp is a finished screen - it already contains the
 * game logo, the tagline and the cream "scientifically designed game" panel.
 * There is no clean background plate, so the handoff's "rebuild these as real
 * screens" is not buildable without new art.
 *
 * What is NOT taken from the art is the PLAY button. It is a real `.btn-green-kit`
 * - the same green the boards use for READY - so it exists on all six games,
 * carries a translated label, focuses, and responds to a press, none of which a
 * painted rectangle could do.
 *
 * The art covers the screen (QC 27: on an iPhone the contained art left bands at
 * the top and the bottom). It sits in an aspect-locked box as large as the screen
 * needs and is cut off at the edges, so the button still addresses the artwork by
 * percentage. Known limitation: every word painted into the art is English, in all
 * three languages.
 */
export default function GameTitleScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { gameId } = useParams<{ gameId: string }>();

  const game = gameId ? getGame(gameId) : undefined;
  const splash = game?.splash ?? null;

  // The nine games with no commissioned art have no title screen. Rather than
  // render an empty one, go straight to the board. No fire-once ref: a replacing
  // navigate is idempotent, and a ref here would only be one more thing to get
  // wrong under StrictMode's double mount.
  useEffect(() => {
    if (!game || !splash) {
      navigate(gameId ? `/app/game/${gameId}` : '/app/home', { replace: true });
    }
  }, [game, splash, gameId, navigate]);

  if (!game || !splash) return null;

  const playTop = PLAY_TOP[game.id] ?? DEFAULT_PLAY_TOP;
  const aspect = ART_ASPECT[game.id] ?? DEFAULT_ASPECT;

  function handlePlay() {
    navigate(`/app/game/${gameId}`);
  }

  function handleClose() {
    if (gameId) void track('game_intro_exited', { game_id: gameId, screen: 'title' });
    navigate('/app/home');
  }

  return (
    <div
      className="flex-1 min-h-0 flex items-center justify-center"
      style={{
        position: 'relative', overflow: 'hidden', background: '#0E2AA8',
        // A size container, so the art box below can cover it in CSS.
        containerType: 'size',
      }}
    >
      <div
        style={{
          position: 'relative',
          zIndex: 1,
          /*
           * Exact `cover` against the stage, in container-query math: the smallest box
           * of the art's own shape that fills the screen, centred by the flex parent
           * and cut off by its overflow.
           */
          flexShrink: 0,
          width: `max(100cqw, 100cqh * ${aspect})`,
          height: `max(100cqh, 100cqw / ${aspect})`,
          // So the button below can size its label against the art, not the page.
          containerType: 'size',
        }}
      >
        <img
          src={splash}
          alt=""
          aria-hidden="true"
          style={{ display: 'block', width: '100%', height: '100%', objectFit: 'fill' }}
        />

        <button
          className="btn-brand btn-green-kit"
          onClick={handlePlay}
          style={{
            position: 'absolute',
            top: `${playTop}%`, height: `${PLAY_H_CQH}cqh`,
            left: `calc(50% - ${PLAY_W_CQH / 2}cqh)`, width: `${PLAY_W_CQH}cqh`,
            // The kit's corner is a fraction of the button's own height - see btn-green-kit.
            borderRadius: `${(KIT_CORNER * PLAY_H_CQH).toFixed(2)}cqh`,
            fontSize: `${(PLAY_H_CQH * 0.42).toFixed(2)}cqh`,
            // The painted pills read PLAY. Latin-only, so a no-op for hi and kn.
            textTransform: 'uppercase',
            padding: 0,
          }}
        >
          {t('gameTitle.play', 'Play')}
        </button>
      </div>

      <button
        onClick={handleClose}
        aria-label={t('gameTitle.close', 'Close')}
        style={{
          position: 'absolute', zIndex: 2, right: 12,
          // On the screen, not the art: the art is cut off at the edges.
          top: 'calc(var(--safe-top, 0px) + 12px)',
          width: 44, height: 44, borderRadius: '50%',
          border: '1px solid rgba(255,255,255,0.6)',
          background: 'rgba(10,20,40,0.45)',
          color: '#FFFFFF', fontSize: 20, lineHeight: 1,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer',
        }}
      >
        &#10005;
      </button>
    </div>
  );
}
