import { useTranslation } from 'react-i18next';
import type { RingChange } from '../../lib/scoring/summary';
import { useReducedMotion } from '../../lib/useReducedMotion';
import { SUMMARY_RING } from '../../lib/scoring/colours';
import { SCORE_UI } from '../../styles/tokens';
import { textPx } from '../../styles/textSize';

const SIZE = 132;
const STROKE = 14;
const R = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * R;

/**
 * One skill on the 10-minute summary (Mock 3): its name, a ring filled to the score,
 * "72 of 100" in the middle, and the change since the last session below - a green
 * up arrow or a red down arrow (D12, D13). The only screen that shows numbers. Every
 * ring is the same colour (QC 17).
 *
 * The card's three parts are rows of the summary's own grid (a subgrid, three rows per
 * card), so the rings of a row line up however many lines each name wraps to: a
 * two-line name used to push its ring below its neighbour's.
 */
const RING_CARD_ROWS = 3;

export default function SkillRing({ label, score, change }: {
  label: string; score: number; change: RingChange | null;
}) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const filled = Math.max(0, Math.min(100, score)) / 100;

  return (
    <div
      style={{
        background: SCORE_UI.ringCard, borderRadius: 20, padding: '12px 8px 14px',
        display: 'grid', gridRow: `span ${RING_CARD_ROWS}`, gridTemplateRows: 'subgrid',
        justifyItems: 'center', alignItems: 'start', rowGap: 6,
      }}
    >
      <p
        className="font-baloo"
        style={{ fontSize: textPx(16), fontWeight: 800, letterSpacing: '0.06em', textAlign: 'center', alignSelf: 'center' }}
      >
        {label.toUpperCase()}
      </p>
      <div style={{ position: 'relative', width: SIZE, height: SIZE }}>
        <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true">
          <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke={SCORE_UI.ringTrack} strokeWidth={STROKE} />
          <circle
            cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke={SUMMARY_RING} strokeWidth={STROKE}
            strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - filled)}
            transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            style={{ transition: reduced ? undefined : 'stroke-dashoffset 700ms ease' }}
          />
        </svg>
        <div
          style={{
            position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', lineHeight: 1,
          }}
        >
          <span style={{ fontSize: textPx(36), fontWeight: 800 }}>{score}</span>
          <span style={{ fontSize: textPx(13), marginTop: 4, color: '#FFFFFF' }}>
            {t('summary.ofHundred', 'of 100')}
          </span>
        </div>
      </div>
      {change && (
        <p
          style={{ fontSize: textPx(14), fontWeight: 700, color: SUMMARY_RING, textAlign: 'center' }}
          aria-label={t('summary.sinceLast', '{{delta}} since last session', {
            delta: change.delta > 0 ? `+${change.delta}` : String(change.delta),
          })}
        >
          {change.dir === 'up' && <span style={{ color: SCORE_UI.up }} aria-hidden="true">▲ </span>}
          {change.dir === 'down' && <span style={{ color: SCORE_UI.down }} aria-hidden="true">▼ </span>}
          {t('summary.sinceLast', '{{delta}} since last session', {
            // The arrow carries the direction, as in the mock; the aria-label
            // above gives a screen reader the sign instead.
            delta: Math.abs(change.delta),
          })}
        </p>
      )}
    </div>
  );
}
