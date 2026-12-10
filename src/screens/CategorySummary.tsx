import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAppStore } from '../store';
import { track } from '../lib/analytics';
import { SCORING_VERSION } from '../lib/scoring/version';
import { getAllRounds, getPreviousSessionRounds, getRecentSessionRounds, getRounds } from '../lib/db';
import { isDecisionLogEnabled, logDecision } from '../lib/dev/decisionLog';
import { explainSummary } from '../lib/dev/explain';
import { SKILLS, YOUR_DOMAIN } from '../lib/gameSkills';
import { CATEGORY_ORDER } from '../lib/sessionLedger';
import {
  categorySummary, historyMetrics, HISTORY_SESSIONS,
  type CategorySummary as Summary, type HistoryMetrics as History,
} from '../lib/scoring/summary';
import SkillRing from '../components/chrome/SkillRing';
import HistoryMetrics from '../components/chrome/HistoryMetrics';
import ScoreScreen, { ScoreTitle } from '../components/chrome/ScoreScreen';
import { BANNER } from '../components/chrome/scoreStyles';
import { SCORE_UI, type GameCategory } from '../styles/tokens';
import { textPx } from '../styles/textSize';

const EMPTY: Summary = { rings: [], average: null, headlineKey: null };
const NO_HISTORY: History = { dates: [], rows: [] };

/**
 * The 10-minute summary (FINAL_SPEC 7.5; owner mockup 2026-12-10, "Vibrant Blue Memory
 * Performance Dashboard"), after the scorecard of a completed category and before Home
 * (C4). One ring per skill of the games played in this category session (D14), with its
 * number; the change since the last session (D12, D13) is no longer shown (owner,
 * 2026-12-10). Then the History Metrics expander (the last 7 sessions of each skill) and
 * the headline for the average (7.2's ten bands). Weekly stars wait on the spec (C14).
 */
export default function CategorySummary() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { category } = useParams<{ category: string }>();
  const userId = useAppStore((s) => s.activeProfile?.userId);
  const session = useAppStore((s) => s.currentSession);
  const [summary, setSummary] = useState<Summary>(EMPTY);
  const [history, setHistory] = useState<History>(NO_HISTORY);

  const valid = CATEGORY_ORDER.includes(category as GameCategory);
  const cat = category as GameCategory;

  useEffect(() => {
    if (!valid || !userId) return;
    let live = true;
    Promise.all([
      getRounds(userId, session.date, cat),
      getPreviousSessionRounds(userId, cat, session.date),
      getRecentSessionRounds(userId, cat, session.date, HISTORY_SESSIONS),
    ]).then(([today, previous, recent]) => {
      if (!live) return;
      const next = categorySummary(today, previous);
      setSummary(next);
      if (isDecisionLogEnabled()) {
        void getAllRounds(userId, session.date, cat)
          .then((all) => logDecision('summary', `${cat}: ${explainSummary(next, all)}`))
          .catch(() => {});
      }
      void track('summary_viewed', {
        category: cat,
        scores: Object.fromEntries(next.rings.map((r) => [r.skill, r.score])),
        scoring_version: SCORING_VERSION,
      });
      setHistory(historyMetrics(recent, next.rings.map((r) => r.skill)));
    }).catch(() => { /* no rings; Continue still works */ });
    return () => { live = false; };
  }, [valid, userId, cat, session.date]);


  if (!valid) return <Navigate to="/app/home" replace />;

  const home = () => navigate('/app/home');
  return (
    <ScoreScreen onBack={home} onContinue={home}>
      {/* Level with the back button, as the mockup sets it, and clear of it on both sides
          so a long title (Hindi) wraps rather than running under it. */}
      <ScoreTitle style={{ marginTop: 12, padding: '0 64px' }}>{t(YOUR_DOMAIN[cat].key, YOUR_DOMAIN[cat].fallback)}</ScoreTitle>
      <p
        className="font-baloo"
        style={{
          marginTop: 8, padding: '4px 28px', borderRadius: 999,
          background: SCORE_UI.subtitle, border: '2px solid rgba(255, 255, 255, 0.6)',
          color: SCORE_UI.subtitleInk, fontSize: textPx(21), fontWeight: 800,
        }}
      >
        {t('summary.performanceToday', 'Performance Today')}
      </p>

      <div
        style={{
          // Each SkillRing spans two rows of this grid (a subgrid), so the names and the
          // rings share rows across a pair of cards.
          display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12,
          width: '100%', maxWidth: 400, marginTop: 18,
        }}
      >
        {summary.rings.map((ring) => (
          <SkillRing key={ring.skill} label={t(SKILLS[ring.skill].nameKey, ring.skill)} score={ring.score} />
        ))}
      </div>

      <HistoryMetrics history={history} today={session.date} />

      {summary.headlineKey && (
        <p
          className="font-baloo"
          style={{
            ...BANNER, width: '100%', maxWidth: 380, marginTop: 18, marginBottom: 4, padding: '10px 18px',
            fontSize: textPx(26), fontWeight: 800, lineHeight: 1.2, color: SCORE_UI.yellow,
          }}
        >
          {t(summary.headlineKey, '')}
        </p>
      )}
    </ScoreScreen>
  );
}
