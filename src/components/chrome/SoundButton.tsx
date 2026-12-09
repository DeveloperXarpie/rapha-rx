import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { toggleSound } from '../../lib/audio/uiSound';
import { useAppStore } from '../../store';
import { SOUND_BUTTON_PX } from '../../lib/uiKit';

/**
 * The app's sound setting, on the board. The art is the exit button's size, in a corner of
 * an 80 px touch target. Station Master and Baggage Sort draw their own.
 */
export default function SoundButton({ className = '', style }: { className?: string; style?: CSSProperties }) {
  const { t } = useTranslation();
  const on = useAppStore((s) => s.settings.soundEnabled);
  return (
    <button
      type="button"
      aria-label={t('btn.sound', 'Sound')}
      aria-pressed={on}
      onClick={toggleSound}
      className={`shrink-0 ${className}`}
      style={{ width: SOUND_BUTTON_PX, height: SOUND_BUTTON_PX, background: 'none', border: 'none', padding: 0, ...style }}
    >
      <span className="absolute" style={{ left: 8, top: 8, width: 44, height: 44 }}>
        <img
          src="/station-assets/btn-sound.png"
          alt=""
          aria-hidden="true"
          draggable={false}
          className="w-full h-full object-contain"
          style={{ opacity: on ? 1 : 0.55, filter: 'drop-shadow(0 3px 6px rgba(0, 0, 0, 0.35))' }}
        />
        {!on && (
          // Muted: a red bar across the speaker, as Station Master's header draws it.
          <span
            aria-hidden="true"
            className="absolute pointer-events-none"
            style={{
              left: -2, top: 20, width: 48, height: 5, borderRadius: 3, background: '#C62E25',
              transform: 'rotate(-45deg)', boxShadow: '0 0 0 2px #FFF1DA',
            }}
          />
        )}
      </span>
    </button>
  );
}
