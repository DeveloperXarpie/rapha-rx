import type { CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { POPUP_UI } from '../../styles/tokens';

export interface PopupAction {
  label: string;
  onClick: () => void;
  /** `primary` is the green pill; `secondary` a cream one for Back or No. */
  variant?: 'primary' | 'secondary';
}

/*
 * Both buttons are Station Master's round-end pill, at the app's own button size (64px
 * tall, the brand `md`). The secondary keeps the shape and drops the green, so it reads
 * as the quieter choice.
 */
const PILL: CSSProperties = {
  width: '100%', maxWidth: 240, minHeight: 64, borderRadius: 32, padding: '0 22px',
  fontSize: 23, fontWeight: 800, cursor: 'pointer',
};

const PRIMARY: CSSProperties = {
  ...PILL,
  background: `linear-gradient(180deg, ${POPUP_UI.buttonTop} 0%, ${POPUP_UI.buttonBottom} 100%)`,
  border: `3px solid ${POPUP_UI.buttonRim}`,
  boxShadow: `0 3px 0 ${POPUP_UI.buttonDark}, 0 5px 8px rgba(0, 0, 0, .25)`,
  color: '#FFFFFF',
  textShadow: `0 2px 0 ${POPUP_UI.buttonDark}`,
};

const SECONDARY: CSSProperties = {
  ...PILL,
  background: POPUP_UI.face,
  border: `3px solid ${POPUP_UI.border}`,
  boxShadow: `0 3px 0 ${POPUP_UI.lip}`,
  color: POPUP_UI.text,
};

/**
 * The app's one dialog, in Station Master's round-end card (QC 8): a cream panel with a
 * tan border and a darker lip under it, the message in brown, and a green pill. Home's
 * locked and completed-category messages (FINAL_SPEC 6.2, 6.4) and the in-game exit
 * confirmation both use it.
 *
 * Rendered into document.body: a screen's own layout rules must not reach the overlay.
 * Home's `.screen-blue > *` rule (which keeps the wave under the content) once made it
 * `position: relative`, so the pop-up sat at the bottom of the screen, not the middle.
 */
export default function Popup({
  title, message, actions,
}: { title?: string; message: string; actions: PopupAction[] }) {
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 flex items-center justify-center z-50 p-6"
      style={{ background: POPUP_UI.scrim }}
    >
      <div
        style={{
          /*
           * The card's border, corner and lip are its own, scaled from its 800-wide
           * design to this 360: 6 to 3px, 48 to 22px, 8 to 4px.
           */
          width: '100%', maxWidth: 360, borderRadius: 22,
          border: `3px solid ${POPUP_UI.border}`,
          boxShadow: `0 4px 0 ${POPUP_UI.lip}, 0 10px 20px rgba(0, 0, 0, .3)`,
          background: POPUP_UI.face,
          padding: '36px 24px 28px', textAlign: 'center', color: POPUP_UI.text,
        }}
      >
        {title && <h3 style={{ fontSize: 28, fontWeight: 800, lineHeight: 1.25, marginBottom: 10 }}>{title}</h3>}
        <p style={{ fontSize: title ? 20 : 28, fontWeight: title ? 600 : 800, lineHeight: 1.3, marginBottom: 32 }}>
          {message}
        </p>
        <div className="flex flex-col items-center" style={{ gap: 14 }}>
          {actions.map((a) => (
            <button
              key={a.label}
              type="button"
              onClick={a.onClick}
              className="font-baloo"
              style={a.variant === 'secondary' ? SECONDARY : PRIMARY}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}
