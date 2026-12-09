import type { CSSProperties } from 'react';
import { AMBER, AMBER_DEEP, GO, INK, PAPER, STOP } from './boardStyle';
import { HEADER_X } from './geometry';
import { LIVES } from './round';
import HelpPlate from '../../../components/HelpPlate';

/**
 * The board's header in canvas coordinates: back, three hearts over a progress strip with
 * no numbers, the sound button, the level, and one message line that carries the
 * instruction until there is something to say.
 *
 * The drawn buttons are 96 design px; each sits in a 210 px hit area, which is 80 CSS px
 * on a 360 x 640 phone.
 */
interface HeaderProps {
  lives: number;
  livesLabel: string;
  progress: number;
  progressLabel: string;
  levelLabel: string;
  message: string;
  soundOn: boolean;
  backLabel: string;
  soundLabel: string;
  onBack: () => void;
  /** The round-end card is up: the back button is greyed out and does nothing. */
  backDisabled?: boolean;
  onToggleSound: () => void;
}

const HIT = 210;

const hit = (left: number): CSSProperties => ({
  position: 'absolute', left, top: 0, width: HIT, height: HIT, zIndex: 50,
  background: 'none', border: 'none', padding: 0, margin: 0, cursor: 'pointer',
  WebkitTapHighlightColor: 'transparent',
});

const round = (left: number): CSSProperties => ({
  position: 'absolute', left, top: 36, width: 96, height: 96, borderRadius: '50%', boxSizing: 'border-box',
  background: PAPER, border: `4px solid ${AMBER}`, boxShadow: `0 6px 0 ${AMBER_DEEP}`,
  display: 'grid', placeItems: 'center', pointerEvents: 'none',
});

const STROKE = {
  fill: 'none', stroke: INK, strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round',
} as const;

function Heart({ full }: { full: boolean }) {
  return (
    <svg width={64} height={60} viewBox="0 0 24 22" className={full ? undefined : 'bs-heart-lost'} aria-hidden>
      <path
        d="M12 20.5 C5 15 2 11.5 2 7.5 A5.2 5.2 0 0 1 12 5.3 A5.2 5.2 0 0 1 22 7.5 C22 11.5 19 15 12 20.5 Z"
        fill={full ? STOP : 'none'}
        stroke={full ? '#A82E25' : '#B9A98C'}
        strokeWidth={1.6}
      />
    </svg>
  );
}

export default function Header(p: HeaderProps) {
  return (
    <>
      <button type="button" aria-label={p.backLabel} onClick={p.onBack} disabled={p.backDisabled}
        style={{ ...hit(HEADER_X[0]), opacity: p.backDisabled ? 0.4 : 1, cursor: p.backDisabled ? 'default' : 'pointer' }}>
        <span style={round(8)}>
          <svg width={52} height={52} viewBox="0 0 24 24" {...STROKE}><path d="M14.5 5 L7.5 12 L14.5 19" /></svg>
        </span>
      </button>

      <div
        style={{
          position: 'absolute', left: 250, top: 30, width: 441, height: 124, zIndex: 49, boxSizing: 'border-box',
          background: PAPER, border: `4px solid ${AMBER}`, boxShadow: `0 6px 0 ${AMBER_DEEP}`, borderRadius: 44,
          padding: '10px 36px 0', pointerEvents: 'none',
        }}
      >
        <div
          role="img"
          aria-label={p.livesLabel}
          data-lives={p.lives}
          style={{ display: 'flex', justifyContent: 'center', gap: 24 }}
        >
          {Array.from({ length: LIVES }, (_, i) => <Heart key={i} full={i < p.lives} />)}
        </div>
        <div
          role="progressbar"
          aria-label={p.progressLabel}
          aria-valuenow={Math.round(p.progress * 100)}
          style={{ height: 20, marginTop: 8, borderRadius: 10, background: '#E4D6B8', overflow: 'hidden' }}
        >
          <div
            style={{
              width: `${p.progress * 100}%`, height: '100%', borderRadius: 10, background: GO,
              transition: 'width .4s ease',
            }}
          />
        </div>
      </div>

      <button
        type="button"
        aria-label={p.soundLabel}
        aria-pressed={p.soundOn}
        onClick={p.onToggleSound}
        style={hit(HEADER_X[1] - HIT - 9)}
      >
        <span style={round(HIT - 96 - 8)}>
          <svg width={52} height={52} viewBox="0 0 24 24" {...STROKE}>
            <path d="M4 9h4l5-4v14l-5-4H4z" fill={INK} />
            {p.soundOn
              ? <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />
              : <path d="M16 9l6 6M22 9l-6 6" stroke={STOP} />}
          </svg>
        </span>
      </button>

      <div
        style={{
          position: 'absolute', left: 0, right: 0, top: 176, zIndex: 48, pointerEvents: 'none',
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14,
        }}
      >
        {p.levelLabel && (
          // The helper system's trigger (T3): 4 quick taps on the plate.
          <HelpPlate badgeSize={36}>
            <span
              style={{
                fontSize: 30, fontWeight: 700, color: INK, lineHeight: 1, padding: '6px 20px',
                background: 'rgba(255, 247, 230, .85)', borderRadius: 999,
              }}
            >
              {p.levelLabel}
            </span>
          </HelpPlate>
        )}
        {p.message && (
          <div
            aria-live="polite"
            style={{
              maxWidth: 840, boxSizing: 'border-box', padding: '14px 36px', borderRadius: 28, textAlign: 'center',
              background: PAPER, color: INK, fontSize: 46, fontWeight: 700, lineHeight: 1.1, textWrap: 'balance',
              boxShadow: '0 10px 30px rgba(0,0,0,.25)',
            }}
          >
            {p.message}
          </div>
        )}
      </div>
    </>
  );
}
