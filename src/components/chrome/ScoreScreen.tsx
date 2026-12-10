import type { CSSProperties, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button';
import GearIcon from './GearIcon';
import { SCORE_UI } from '../../styles/tokens';
import { textPx } from '../../styles/textSize';

/*
 * The frame the scorecard and the 10-minute summary share (owner mockups 2026-12-10):
 * the bright blue wash, a round cyan-rimmed back button top left, the
 * settings gear top right where the screen offers it, the content, and Continue at the
 * foot. The content scrolls when it outgrows a short phone; Continue never does.
 */
export default function ScoreScreen({ onBack, onSettings, onContinue, overlay, children }: {
  onBack: () => void;
  onSettings?: () => void;
  onContinue: () => void;
  /** Drawn over everything, such as the scorecard's trophy. */
  overlay?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className="screen-score flex-1 min-h-0 flex flex-col">
      <button
        type="button"
        onClick={onBack}
        aria-label={t('btn.back', 'Back')}
        className="transition-transform active:scale-95"
        style={{
          position: 'absolute', top: 'calc(var(--safe-top, 0px) + 16px)', left: 18, zIndex: 2,
          width: 60, height: 60, borderRadius: 30,
          background: SCORE_UI.backFace, border: `3px solid ${SCORE_UI.backRim}`,
          boxShadow: `0 0 12px ${SCORE_UI.backRim}99, 0 3px 6px rgba(0, 20, 80, 0.35)`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF',
        }}
      >
        <svg width={30} height={30} viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
          <path d="m11 18-6-6 6-6" />
          <path d="M19 12H5" />
        </svg>
      </button>
      {onSettings && (
        <button
          type="button"
          onClick={onSettings}
          aria-label={t('nav.settings', 'Settings')}
          style={{
            position: 'absolute', top: 'calc(var(--safe-top, 0px) + 4px)', right: 8, zIndex: 2,
            minWidth: 80, minHeight: 80, display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <GearIcon size={44} />
        </button>
      )}

      <div
        style={{
          flex: 1, minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column',
          alignItems: 'center', padding: '16px 18px 0', textAlign: 'center',
        }}
      >
        {children}
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', padding: '16px 20px 32px' }}>
        <Button variant="green" onClick={onContinue} style={{ minWidth: 262 }}>
          {t('btn.continue', 'Continue')}
        </Button>
      </div>

      {overlay}
    </div>
  );
}

/** The screens' title, "Your Memory": large, white, with a soft drop. */
export function ScoreTitle({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <h1
      className="font-baloo"
      style={{
        fontSize: textPx(40), fontWeight: 800, lineHeight: 1.1, color: '#FFFFFF',
        textShadow: '0 3px 0 rgba(0, 40, 140, 0.35), 0 0 18px rgba(120, 220, 255, 0.35)',
        ...style,
      }}
    >
      {children}
    </h1>
  );
}
