import { Fragment } from 'react';
import { CANVAS_W } from './geometry';
import { CARD_CREAM, COLOUR_MARK, HIGHLIGHT, INK, OK_GREEN, OOPS_RED } from './cardStyle';

/**
 * The deck's cloud card (p3): a tick and "Correct!" or a cross and "Oops!", with the
 * colour word highlighted. Shown briefly after each tap, low over the stem.
 */
interface FeedbackCardProps {
  kind: 'correct' | 'wrong';
  title: string;
  /** The translated sentence with COLOUR_MARK where the colour name goes. */
  sentence: string;
  colourName: string;
  reduced: boolean;
}

const W = 640;
const H = 440;
const TOP = 1190;
/** The bump the badge sits in, centred on the card's top edge. */
const BUMP_R = 74;
const EDGE_Y = 74;
const CORNER = 54;

/** A rounded card with a round bump in the middle of its top edge. */
const CLOUD = [
  `M ${CORNER + 6} ${EDGE_Y}`,
  `H ${W / 2 - BUMP_R}`,
  `A ${BUMP_R} ${BUMP_R} 0 0 1 ${W / 2 + BUMP_R} ${EDGE_Y}`,
  `H ${W - CORNER - 6}`,
  `A ${CORNER} ${CORNER} 0 0 1 ${W - 6} ${EDGE_Y + CORNER}`,
  `V ${H - CORNER - 6}`,
  `A ${CORNER} ${CORNER} 0 0 1 ${W - CORNER - 6} ${H - 6}`,
  `H ${CORNER + 6}`,
  `A ${CORNER} ${CORNER} 0 0 1 6 ${H - CORNER - 6}`,
  `V ${EDGE_Y + CORNER}`,
  `A ${CORNER} ${CORNER} 0 0 1 ${CORNER + 6} ${EDGE_Y}`,
  'Z',
].join(' ');

export default function FeedbackCard({ kind, title, sentence, colourName, reduced }: FeedbackCardProps) {
  const ink = kind === 'correct' ? OK_GREEN : OOPS_RED;
  const pieces = sentence.split(COLOUR_MARK);
  return (
    <div
      role="status"
      style={{
        position: 'absolute', left: CANVAS_W / 2, top: TOP, width: W, height: H, zIndex: 40,
        transform: 'translateX(-50%)', pointerEvents: 'none',
        animation: reduced ? 'sm-fade 200ms ease-out both' : 'sm-pop 260ms cubic-bezier(.22,.61,.36,1) both',
        filter: 'drop-shadow(0 8px 12px rgba(0, 0, 0, .25))',
      }}
    >
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', inset: 0 }} aria-hidden>
        <path d={CLOUD} fill={CARD_CREAM} stroke={ink} strokeWidth={8} strokeLinejoin="round" />
        <circle cx={W / 2} cy={EDGE_Y - 4} r={50} fill={ink} stroke="#fff" strokeWidth={6} />
        {kind === 'correct' ? (
          <path
            d={`M ${W / 2 - 24} ${EDGE_Y - 4} l 16 17 l 30 -34`}
            fill="none" stroke="#fff" strokeWidth={13} strokeLinecap="round" strokeLinejoin="round"
          />
        ) : (
          <path
            d={`M ${W / 2 - 20} ${EDGE_Y - 24} l 40 40 M ${W / 2 + 20} ${EDGE_Y - 24} l -40 40`}
            fill="none" stroke="#fff" strokeWidth={13} strokeLinecap="round"
          />
        )}
      </svg>
      <div
        style={{
          position: 'absolute', left: 28, right: 28, top: EDGE_Y + 50, bottom: 20,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          textAlign: 'center', gap: 8,
        }}
      >
        <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1, color: ink }}>{title}</div>
        <div style={{ fontSize: 48, fontWeight: 700, lineHeight: 1.25, color: INK }}>
          {pieces.map((piece, i) => (
            <Fragment key={i}>
              {i > 0 && (
                <span style={{ background: HIGHLIGHT, borderRadius: 12, padding: '0 10px', whiteSpace: 'nowrap' }}>
                  {colourName}
                </span>
              )}
              {piece}
            </Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
