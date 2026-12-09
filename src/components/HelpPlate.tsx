import { useContext, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { COLORS } from '../styles/tokens';
import { HelpMode } from '../lib/helpMode';

/**
 * Wraps a round's level plate: the plate takes taps (its row ignores them, so the board
 * underneath keeps its own), and once help is on a small H sits next to it.
 *
 * The plate's taps stop here, so the game never sees them. GameShell's touch counter runs
 * in the capture phase, before this, and skips anything inside `data-help-plate`.
 *
 * `badgeSize` is in the plate's own units: CSS pixels on the shell, canvas pixels in the
 * two games that draw their own header (Station Master, Baggage Sort).
 */
export default function HelpPlate({ children, badgeSize = 28 }: { children: ReactNode; badgeSize?: number }) {
  const { t } = useTranslation();
  const { helped, tap } = useContext(HelpMode);
  return (
    <span
      data-help-plate
      onPointerDown={(e) => { e.stopPropagation(); tap(); }}
      onClick={(e) => e.stopPropagation()}
      style={{ pointerEvents: 'auto', touchAction: 'manipulation', display: 'inline-flex', alignItems: 'center', gap: badgeSize / 4 }}
    >
      {children}
      {helped && (
        <span
          role="img"
          aria-label={t('help.on', 'Help on')}
          style={{
            width: badgeSize, height: badgeSize, borderRadius: '50%', background: COLORS.primaryBlue, color: '#FFFFFF',
            fontSize: badgeSize * 0.6, fontWeight: 700, lineHeight: 1,
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 2px 4px rgba(0, 0, 0, 0.3)',
          }}
        >
          H
        </span>
      )}
    </span>
  );
}
