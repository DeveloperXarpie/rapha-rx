import { AMBER, AMBER_DEEP, GO, GO_DEEP, INK, PAPER } from './boardStyle';
import { CANVAS_W } from './geometry';

/**
 * The round-end card over the dimmed board: the result in words and one button. The
 * button's hit area is 210 design px tall (80 CSS px on a 360 x 640 phone).
 */
interface RoundEndCardProps {
  title: string;
  body: string;
  action: string;
  reduced: boolean;
  onAction: () => void;
}

export default function RoundEndCard({ title, body, action, reduced, onAction }: RoundEndCardProps) {
  return (
    <>
      {/* Reaches past the canvas to dim the letterbox too; takes no taps, so back still works. */}
      <div
        aria-hidden
        style={{
          position: 'absolute', inset: -3000, zIndex: 45, background: 'rgba(15, 35, 64, .5)', pointerEvents: 'none',
        }}
      />
      <div
        role="dialog"
        aria-label={title}
        style={{
          position: 'absolute', left: CANVAS_W / 2, top: 560, width: 780, zIndex: 46, pointerEvents: 'auto',
          transform: 'translateX(-50%)', boxSizing: 'border-box', textAlign: 'center', color: INK,
          background: PAPER, border: `6px solid ${AMBER}`, borderRadius: 48, padding: '52px 44px 12px',
          boxShadow: `0 14px 0 ${AMBER_DEEP}, 0 30px 60px rgba(0,0,0,.35)`,
          animation: reduced ? 'bs-fade 220ms ease-out both' : 'bs-pop 320ms cubic-bezier(.22,.61,.36,1) both',
        }}
      >
        <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05 }}>{title}</div>
        <div style={{ fontSize: 48, fontWeight: 600, lineHeight: 1.25, marginTop: 20 }}>{body}</div>
        <button
          type="button"
          onClick={onAction}
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: 210,
            background: 'none', border: 'none', padding: 0, cursor: 'pointer', WebkitTapHighlightColor: 'transparent',
          }}
        >
          <span
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', width: 520, height: 130,
              borderRadius: 65, background: GO, boxShadow: `0 10px 0 ${GO_DEEP}`,
              color: '#fff', fontSize: 58, fontWeight: 800,
            }}
          >
            {action}
          </span>
        </button>
      </div>
    </>
  );
}
