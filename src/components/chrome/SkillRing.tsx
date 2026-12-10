import { useReducedMotion } from '../../lib/useReducedMotion';
import { SUMMARY_RING } from '../../lib/scoring/colours';
import { SCORE_UI } from '../../styles/tokens';
import { textPx } from '../../styles/textSize';
import { GLASS } from './scoreStyles';

const SIZE = 140;
const STROKE = 18;
const R = (SIZE - STROKE) / 2;
const C = 2 * Math.PI * R;

/** How many of the summary grid's rows a card spans: its name, then its ring. */
const RING_CARD_ROWS = 2;

/**
 * One skill on the 10-minute summary (owner mockup 2026-12-10, "Vibrant Blue Memory
 * Performance Dashboard"): its name over a white ring filled in green to the score, the
 * score in the middle. The only screen that shows numbers. Every ring is the same colour
 * (QC 17). The mockup has neither "of 100" nor the change since the last session (owner,
 * 2026-12-10), so neither is shown.
 *
 * The card's parts are rows of the summary's own grid (a subgrid), so the rings of a row
 * line up however many lines each name wraps to.
 */
export default function SkillRing({ label, score }: { label: string; score: number }) {
  const reduced = useReducedMotion();
  const filled = Math.max(0, Math.min(100, score)) / 100;

  return (
    <div
      style={{
        ...GLASS, borderRadius: 22, padding: '14px 8px 18px',
        display: 'grid', gridRow: `span ${RING_CARD_ROWS}`, gridTemplateRows: 'subgrid',
        justifyItems: 'center', alignItems: 'start', rowGap: 10,
      }}
    >
      <p
        className="font-baloo"
        style={{
          fontSize: textPx(18), fontWeight: 800, letterSpacing: '0.04em', lineHeight: 1.2,
          textAlign: 'center', alignSelf: 'center',
        }}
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
            // A score of 0 draws nothing, not a round dot at the top.
            opacity={filled > 0 ? 1 : 0}
            style={{ transition: reduced ? undefined : 'stroke-dashoffset 700ms ease' }}
          />
        </svg>
        <span
          className="font-baloo"
          style={{
            position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: textPx(46), fontWeight: 800, lineHeight: 1,
          }}
        >
          {score}
        </span>
      </div>
    </div>
  );
}
