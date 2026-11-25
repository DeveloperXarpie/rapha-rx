import { CANVAS_W } from './geometry';
import { BUTTON_GREEN, BUTTON_GREEN_DARK, CARD_CREAM, INK } from './cardStyle';

/**
 * The round-end card in the deck's style (spec 4.3): a cream panel over the dimmed,
 * revealed stations, the first-tap result in words, and one green button, Next or Replay.
 *
 * The button's hit area is the full 210 design px tall (80 CSS px on a 360 x 640 phone);
 * the green pill drawn inside it is smaller.
 */
interface RoundEndCardProps {
  title: string;
  body: string;
  action: string;
  reduced: boolean;
  onAction: () => void;
}

const W = 800;
const TOP = 830;
const BUTTON_HIT_H = 210;
const PILL_H = 140;

export default function RoundEndCard({ title, body, action, reduced, onAction }: RoundEndCardProps) {
  return (
    <>
      {/*
        The dim reaches far past the canvas, so it covers the letterbox bands too: the
        layer this sits in is not clipped to the canvas, only to the play box. It takes no
        taps, so the header's back arrow still works under it.
      */}
      <div
        aria-hidden
        style={{
          position: 'absolute', left: -3000, right: -3000, top: -3000, bottom: -3000, zIndex: 45,
          background: 'rgba(30, 40, 20, .32)', pointerEvents: 'none',
        }}
      />
      <div
        role="dialog"
        aria-label={title}
        style={{
          position: 'absolute', left: CANVAS_W / 2, top: TOP, width: W, zIndex: 46, pointerEvents: 'auto',
          transform: 'translateX(-50%)', boxSizing: 'border-box',
          background: CARD_CREAM, border: '6px solid #C99A62', borderRadius: 48,
          boxShadow: '0 8px 0 #B58650, 0 16px 28px rgba(0, 0, 0, .3)',
          padding: '44px 40px 10px', textAlign: 'center', color: INK,
          animation: reduced ? 'sm-fade 220ms ease-out both' : 'sm-pop 320ms cubic-bezier(.22,.61,.36,1) both',
        }}
      >
        <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.05 }}>{title}</div>
        <div style={{ fontSize: 48, fontWeight: 600, lineHeight: 1.25, marginTop: 18 }}>{body}</div>
        <button
          type="button"
          onClick={onAction}
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            width: '100%', height: BUTTON_HIT_H, marginTop: 6,
            background: 'none', border: 'none', padding: 0, cursor: 'pointer',
            WebkitTapHighlightColor: 'transparent',
          }}
        >
          <span
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              width: 520, height: PILL_H, borderRadius: PILL_H / 2,
              background: `linear-gradient(180deg, #6CCB2E 0%, ${BUTTON_GREEN} 100%)`,
              border: '5px solid #E9F7C9',
              boxShadow: `0 7px 0 ${BUTTON_GREEN_DARK}, 0 10px 16px rgba(0, 0, 0, .25)`,
              color: '#fff', fontSize: 60, fontWeight: 800,
              textShadow: `0 3px 0 ${BUTTON_GREEN_DARK}`,
            }}
          >
            {action}
          </span>
        </button>
      </div>
    </>
  );
}
