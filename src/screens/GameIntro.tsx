import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { track } from '../lib/analytics';
import { getGame, playRoute, tileArt, type GameCatalogEntry } from '../lib/gameCatalog';
import { useSessionContext } from '../session/SessionManager';
import { DOMAIN_KEY, GAME_SKILLS, SKILLS, skillsFor } from '../lib/gameSkills';
import ScreenBlue from '../components/chrome/ScreenBlue';
import { Button } from '../components/ui/Button';
import { UI_UNDO } from '../lib/uiKit';
import { BRAND } from '../styles/tokens';

interface ViewProps {
  game: GameCatalogEntry;
  onContinue: () => void;
  onBack: () => void;
}

/** The skill tiles' own aspect, so a row reserves their height before they load. */
const TILE_W = 84;
const TILE_H = Math.round(TILE_W * (226 / 288));

/** The yellow line under the domain name (QC 26). */
const UNDERLINE = '#F5C400';

/**
 * What the game trains: its domain, then each skill with its tile and one-line
 * description, primary first. Laid out to the QC review's reference (item 26, Mark,
 * 2026-12-08): a smaller game logo, a white card with a brain icon naming the domain
 * over a yellow underline, one card per skill with its name in a yellow pill, and
 * Continue. Separate from the screen so the chrome gallery can render it.
 *
 * The page scrolls as a whole if the copy outgrows it (a Kannada list of four on a
 * short phone), so Continue is never pinned over a skill line.
 */
export function GameIntroView({ game, onContinue, onBack }: ViewProps) {
  const { t } = useTranslation();
  const skills = skillsFor(game.id);
  const domain = GAME_SKILLS[game.id]?.category ?? game.category;

  return (
    <ScreenBlue>
      <div
        className="flex-1 flex flex-col items-center"
        style={{ position: 'relative', zIndex: 1, padding: '16px 20px 28px' }}
      >
        <button
          onClick={onBack}
          aria-label={t('btn.back', 'Back')}
          className="transition-transform active:scale-95"
          style={{
            position: 'absolute', top: 16, left: 20, width: 56, height: 56,
            filter: 'drop-shadow(0 3px 6px rgba(0, 0, 0, 0.35))',
          }}
        >
          <img src={UI_UNDO} alt="" aria-hidden="true" className="w-full h-full" draggable={false} />
        </button>

        {/* Category icon for a Free Play game with no commissioned art. */}
        <img
          src={tileArt(game)}
          alt={t(game.nameKey, '')}
          draggable={false}
          style={{
            width: 104, height: 104, objectFit: 'contain', flexShrink: 0,
            filter: 'drop-shadow(0 6px 12px rgba(0, 0, 0, 0.35))',
          }}
        />

        <h1
          className="font-baloo"
          style={{
            alignSelf: 'stretch', marginTop: 18, padding: '14px 18px',
            background: BRAND.card, borderRadius: 26,
            boxShadow: '0 6px 16px rgba(8, 26, 52, 0.3)',
            color: BRAND.navy, lineHeight: 1.2,
            display: 'flex', alignItems: 'center', gap: 12,
          }}
        >
          <BrainIcon />
          <span aria-hidden="true" style={{ alignSelf: 'stretch', width: 2, background: 'rgba(16, 35, 126, 0.2)' }} />
          <span style={{ minWidth: 0 }}>
            <span style={{ display: 'block', fontSize: 20, fontWeight: 600 }}>
              {t('gameIntro.trains', 'This game trains your')}
            </span>
            <span
              style={{
                display: 'block', fontSize: 27, fontWeight: 800, textWrap: 'balance',
                // The yellow underline under the domain's words, as in the reference.
                textDecorationLine: 'underline', textDecorationColor: UNDERLINE,
                textDecorationThickness: 4, textUnderlineOffset: 8,
              }}
            >
              {t(DOMAIN_KEY[domain], '')}
            </span>
          </span>
        </h1>

        <ul style={{ alignSelf: 'stretch', listStyle: 'none', margin: '8px 0 0', padding: 0 }}>
          {skills.map((id) => (
            <li
              key={id}
              style={{
                display: 'flex', alignItems: 'center', gap: 14, marginTop: 14,
                padding: '14px 16px', borderRadius: 26,
                background: BRAND.surface,
                border: '2px solid rgba(80, 170, 255, 0.75)',
              }}
            >
              <img
                src={SKILLS[id].icon}
                alt=""
                aria-hidden="true"
                draggable={false}
                width={TILE_W}
                height={TILE_H}
                style={{ width: TILE_W, height: TILE_H, flexShrink: 0 }}
              />
              <span aria-hidden="true" style={{ alignSelf: 'stretch', width: 2, margin: '6px 0', background: 'rgba(111, 200, 255, 0.45)' }} />
              <div style={{ minWidth: 0 }}>
                <p
                  className="font-baloo"
                  style={{
                    // Rounded rather than a full pill, so a two-line name still reads as a label.
                    display: 'inline-block', padding: '2px 14px', borderRadius: 16,
                    background: BRAND.skill, color: BRAND.navy,
                    fontSize: 20, fontWeight: 800, lineHeight: 1.25, letterSpacing: '0.03em',
                    textTransform: 'uppercase',
                  }}
                >
                  {t(SKILLS[id].nameKey, '')}
                </p>
                <p style={{ marginTop: 6, color: '#FFFFFF', fontSize: 19, lineHeight: 1.3, textWrap: 'pretty' }}>
                  {t(SKILLS[id].lineKey, '')}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <div style={{ marginTop: 'auto', paddingTop: 24 }}>
          <Button
            variant="green"
            size="lg"
            leading={null}
            trailing={<span aria-hidden="true" style={{ fontSize: '0.9em', marginLeft: 6 }}>&#x276F;</span>}
            onClick={onContinue}
            style={{ minWidth: 260 }}
          >
            {t('btn.continue', 'Continue')}
          </Button>
        </div>
      </div>
    </ScreenBlue>
  );
}

/**
 * The screen before each game, in place of the old category intro: every session
 * game, and every Free Play game that has a skill mapping. It waits for Continue
 * rather than a timer: four skill lines are more than anyone reads in two seconds.
 * Continue goes on to the game's title screen.
 *
 * Free Play is the session-complete case - a session's own intros all come before
 * its last category is done - and there Back returns to the library, and neither
 * the rotation nor the interruption event fires.
 */
export default function GameIntro() {
  const navigate = useNavigate();
  const { gameId } = useParams<{ gameId: string }>();
  const { sessionComplete: freePlay } = useSessionContext();

  const game = gameId ? getGame(gameId) : undefined;
  const valid = !!game && !!GAME_SKILLS[game.id];

  useEffect(() => {
    if (!valid) navigate(freePlay ? '/app/free-play' : '/app/home', { replace: true });
  }, [valid, freePlay, navigate]);

  if (!valid || !game) return null;

  return (
    <GameIntroView
      game={game}
      onContinue={() => navigate(playRoute(game))}
      onBack={() => {
        if (freePlay) {
          navigate('/app/free-play');
          return;
        }
        void track('game_intro_exited', { game_id: game.id, screen: 'intro' });
        navigate('/app/home');
      }}
    />
  );
}

/** The domain card's icon: a brain with three short rays, navy on white (QC 26). */
function BrainIcon() {
  return (
    <svg
      viewBox="0 0 24 24" width={46} height={46} aria-hidden="true" style={{ flexShrink: 0 }}
      fill="#DCEBFF" stroke={BRAND.navy} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round"
    >
      <path d="M9 5.5a3 3 0 0 0-3 3 3 3 0 0 0-2 5.2A3 3 0 0 0 6 18.5a3 3 0 0 0 3 2 2.5 2.5 0 0 0 3-1V7a2.5 2.5 0 0 0-3-1.5z" />
      <path d="M15 5.5a3 3 0 0 1 3 3 3 3 0 0 1 2 5.2 3 3 0 0 1-2 4.8 3 3 0 0 1-3 2 2.5 2.5 0 0 1-3-1V7a2.5 2.5 0 0 1 3-1.5z" />
      <path d="M8 11h2M14 11h2M8.5 15.5H10M14 15.5h1.5" fill="none" />
      <path d="M16.5 2.2l-.6 1.6M19.6 3.4l-1.2 1.2M21.4 6l-1.6.6" stroke="#F5C400" strokeWidth={1.6} fill="none" />
    </svg>
  );
}
