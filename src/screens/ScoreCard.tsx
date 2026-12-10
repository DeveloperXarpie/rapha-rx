import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Trans, useTranslation } from 'react-i18next';
import { useAppStore } from '../store';
import { getGame, type GameCatalogEntry } from '../lib/gameCatalog';
import { SKILLS, YOUR_DOMAIN } from '../lib/gameSkills';
import { afterScoreCard, pendingUnlock } from '../lib/sessionLedger';
import { getRounds } from '../lib/db';
import { track } from '../lib/analytics';
import { SCORING_VERSION } from '../lib/scoring/version';
import { BAND_WORD_KEYS, scoreCardData, type ScoreCardData } from '../lib/scoring/summary';
import { skillColour, skillTint } from '../lib/scoring/colours';
import ScoreScreen, { ScoreTitle } from '../components/chrome/ScoreScreen';
import { BANNER, GLASS } from '../components/chrome/scoreStyles';
import TrophyBurst from '../components/chrome/TrophyBurst';
import { GameGlyph, SkillGlyph } from '../components/chrome/scoreIcons';
import { SCORE_UI, type GameCategory } from '../styles/tokens';
import { textPx } from '../styles/textSize';

/** The category's existing display name key, for the unlock banner. */
const CATEGORY_NAME: Record<GameCategory, { key: string; fallback: string }> = {
  memory:    { key: 'category.memory',    fallback: 'Cognitive Memory' },
  attention: { key: 'category.attention', fallback: 'Attention' },
  executive: { key: 'category.planning',  fallback: 'Planning' },
};

interface ViewProps {
  game: GameCatalogEntry;
  data: ScoreCardData;
  /** The category this game's ten minutes just opened, if Home has not shown it yet. */
  unlocked?: GameCategory | null;
  onContinue: () => void;
  onBack: () => void;
  onSettings: () => void;
}

/** "1/5" in an outlined pill, then five segments filled up to the band. */
function BandBar({ band, fill }: { band: number; fill: string }) {
  const { t } = useTranslation();
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8 }}>
      <span
        style={{
          flexShrink: 0, minWidth: 60, height: 32, padding: '0 10px', borderRadius: 16,
          background: SCORE_UI.fraction, border: `2px solid ${SCORE_UI.fractionRim}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: textPx(19), fontWeight: 800, color: '#FFFFFF',
        }}
      >
        {t('scoreCard.outOfFive', '{{band}}/5', { band })}
      </span>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          aria-hidden="true"
          style={{
            flex: 1, height: 16, borderRadius: 8, marginLeft: n === 1 ? 4 : 0,
            background: n <= band ? fill : SCORE_UI.pillOff,
            boxShadow: n <= band ? `0 0 8px ${fill}` : 'inset 0 1px 2px rgba(0, 20, 80, 0.35)',
          }}
        />
      ))}
    </div>
  );
}

/** The divider under the title: two white rules with the game's icon between. */
function TitleRule({ game }: { game: GameCatalogEntry }) {
  const rule = { flex: 1, maxWidth: 96, height: 2.5, borderRadius: 2, background: '#EFF5FE' };
  return (
    <div aria-hidden="true" style={{ display: 'flex', alignItems: 'center', gap: 14, width: '100%', justifyContent: 'center', marginTop: 6, color: '#FFFFFF' }}>
      <span style={rule} />
      <GameGlyph gameId={game.id} category={game.category} size={30} />
      <span style={rule} />
    </div>
  );
}

/**
 * The per-game scorecard (FINAL_SPEC 7.4; owner mockup 2026-12-10, "Station Master
 * Memory Screen"), shown when a category completes. The game's tile, "Your Memory", and
 * one row per scored skill in a glass panel: its icon, name, band word, "n/5" and a
 * 5-segment bar. A skill with nothing to judge yet has no row; with no rows the panel
 * thanks. The trophy pops up over confetti with the accolade for the average, then goes.
 */
export function ScoreCardView({ game, data, unlocked, onContinue, onBack, onSettings }: ViewProps) {
  const { t } = useTranslation();
  const title = YOUR_DOMAIN[game.category];
  const accolade = data.accoladeKey ? t(data.accoladeKey, '') : '';

  return (
    <ScoreScreen
      onBack={onBack}
      onSettings={onSettings}
      onContinue={onContinue}
      // Keyed by the word, so the trophy shows once the scores land, not on the empty frame.
      overlay={accolade ? <TrophyBurst key={accolade} word={accolade} /> : null}
    >
      {game.tile && (
        <img
          src={game.tile}
          alt={t(game.nameKey, '')}
          draggable={false}
          style={{
            width: 124, height: 124, objectFit: 'contain', flexShrink: 0,
            filter: 'drop-shadow(0 6px 12px rgba(0, 20, 80, 0.4))',
          }}
        />
      )}
      <ScoreTitle style={{ marginTop: 6 }}>{t(title.key, title.fallback)}</ScoreTitle>
      <TitleRule game={game} />

      {accolade && (
        // The trophy is drawn for the eye only; this says the same for a screen reader.
        <p role="status" className="sr-only">{accolade}</p>
      )}

      <div style={{ ...GLASS, width: '100%', maxWidth: 400, marginTop: 18, padding: '6px 14px' }}>
        {data.cards.length === 0 ? (
          <p role="status" style={{ padding: '22px 6px', fontSize: textPx(22), lineHeight: 1.35 }}>
            {t('scoreCard.thanks', 'Thank you for playing today.')}
          </p>
        ) : data.cards.map((card, i) => {
          const colour = skillColour(card.skill);
          return (
            <div
              key={card.skill}
              style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '14px 0',
                borderTop: i === 0 ? 'none' : `1.5px solid ${SCORE_UI.divider}`,
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  flexShrink: 0, width: 58, height: 58, borderRadius: 16,
                  background: SCORE_UI.tile, border: `2px solid ${SCORE_UI.tileRim}`,
                  boxShadow: '0 4px 10px rgba(0, 20, 90, 0.35)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF',
                }}
              >
                <SkillGlyph skill={card.skill} category={game.category} size={34} />
              </span>
              <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                {/* The band word drops below the name when both do not fit (Hindi, Kannada). */}
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 8, rowGap: 4 }}>
                  <span className="font-baloo" style={{ fontSize: textPx(23), fontWeight: 800, lineHeight: 1.15 }}>
                    {t(SKILLS[card.skill].nameKey, card.skill)}
                  </span>
                  <span
                    className="font-baloo"
                    style={{
                      marginLeft: 'auto', padding: '2px 12px', borderRadius: 999,
                      border: `2px solid ${colour}`, background: 'rgba(10, 40, 150, 0.55)',
                      boxShadow: `0 0 8px ${colour}66`, color: colour,
                      fontSize: textPx(15), fontWeight: 800, lineHeight: 1.4, whiteSpace: 'nowrap',
                    }}
                  >
                    {t(BAND_WORD_KEYS[card.band], '')}
                  </span>
                </div>
                <BandBar band={card.band} fill={skillTint(card.skill)} />
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ flex: 1, minHeight: 24 }} />

      {unlocked && (
        <p
          role="status"
          className="font-baloo"
          style={{
            ...BANNER, width: '100%', maxWidth: 360, padding: '10px 18px',
            fontSize: textPx(22), fontWeight: 800, lineHeight: 1.3, color: '#FFFFFF',
          }}
        >
          <Trans
            i18nKey="scoreCard.unlocked"
            defaults="<cat>{{category}}</cat> is now unlocked!"
            values={{ category: t(CATEGORY_NAME[unlocked].key, CATEGORY_NAME[unlocked].fallback) }}
            components={{ cat: <span style={{ color: SCORE_UI.yellow }} /> }}
          />
        </p>
      )}
    </ScoreScreen>
  );
}

const EMPTY: ScoreCardData = { cards: [], accoladeKey: null };

/**
 * Shown when a level ends past the category's ten minutes (C6, owner 2026-11-19). The
 * category is already complete, so the unlock banner and Continue read the session;
 * the skill cards and the accolade read today's logged rounds for this game.
 * The frame renders at once and the cards fill in when the read lands.
 */
export default function ScoreCard() {
  const navigate = useNavigate();
  const { gameId } = useParams<{ gameId: string }>();
  const session = useAppStore((s) => s.currentSession);
  const userId = useAppStore((s) => s.activeProfile?.userId);
  const [data, setData] = useState<ScoreCardData>(EMPTY);

  const game = gameId ? getGame(gameId) : undefined;
  const valid = !!game?.splash;

  useEffect(() => {
    if (!valid) navigate('/app/home', { replace: true });
  }, [valid, navigate]);

  useEffect(() => {
    if (!game || !userId) return;
    let live = true;
    getRounds(userId, session.date, game.category).then((today) => {
      if (!live) return;
      const next = scoreCardData(game.id, today);
      setData(next);
      // The scores exactly as the resident sees them, to check against scores derived later.
      void track('scorecard_viewed', {
        game_id: game.id,
        category: game.category,
        scores: Object.fromEntries(next.cards.map((c) => [c.skill, c.score])),
        scoring_version: SCORING_VERSION,
      });
    }).catch(() => { /* no scores; the card still thanks and continues */ });
    return () => { live = false; };
  }, [game, userId, session.date]);

  if (!valid || !game) return null;

  return (
    <ScoreCardView
      game={game}
      data={data}
      unlocked={pendingUnlock(session.categoriesCompleted, session.unlocksSeen)}
      onContinue={() => navigate(afterScoreCard(session.categoriesCompleted))}
      // Back goes where Continue goes: leaving the card must not skip the category's
      // 10-minute summary, the only screen with the numbers (final review). Nothing
      // is recorded as left here: the round is finished and the session saved.
      onBack={() => navigate(afterScoreCard(session.categoriesCompleted))}
      onSettings={() => navigate('/app/settings')}
    />
  );
}
