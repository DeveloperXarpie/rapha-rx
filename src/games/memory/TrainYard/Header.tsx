import type { CSSProperties } from 'react';
import { HEADER, HEADER_HIT, type Box } from './geometry';
import { BTN_BACK, BTN_SOUND } from './sprites';
import { CREAM, INK } from './cardStyle';
import HelpPlate from '../../../components/HelpPlate';

/**
 * The deck's header, drawn in canvas coordinates: a round back button, the cream
 * instruction pill and a round sound button, with the level small under the pill.
 * Each button's sprite sits in a larger invisible hit area (geometry's HEADER_HIT),
 * so the tap target is 80 CSS px even where the art is half that.
 */
interface HeaderProps {
  instruction: string;
  levelLabel: string;
  soundOn: boolean;
  backLabel: string;
  soundLabel: string;
  onBack: () => void;
  /** The round-end card is up: the back button is greyed out and does nothing. */
  backDisabled?: boolean;
  onToggleSound: () => void;
}

function hitStyle(hit: Box): CSSProperties {
  return {
    position: 'absolute', left: hit.x, top: hit.y, width: hit.w, height: hit.h,
    background: 'none', border: 'none', padding: 0, margin: 0, cursor: 'pointer',
    zIndex: 50, WebkitTapHighlightColor: 'transparent',
  };
}

/** The sprite's own box, relative to the hit area it sits in. */
function spriteStyle(sprite: Box, hit: Box): CSSProperties {
  return {
    position: 'absolute', left: sprite.x - hit.x, top: sprite.y - hit.y,
    width: sprite.w, height: sprite.h, pointerEvents: 'none',
    filter: 'drop-shadow(0 4px 5px rgba(0, 0, 0, .25))',
  };
}

export default function Header({
  instruction, levelLabel, soundOn, backLabel, soundLabel, onBack, onToggleSound, backDisabled = false,
}: HeaderProps) {
  const pill = HEADER.pill;
  return (
    <>
      <button type="button" aria-label={backLabel} onClick={onBack} disabled={backDisabled}
        style={{ ...hitStyle(HEADER_HIT.back), opacity: backDisabled ? 0.4 : 1, cursor: backDisabled ? 'default' : 'pointer' }}>
        <img src={BTN_BACK.src} alt="" draggable={false} style={spriteStyle(HEADER.back, HEADER_HIT.back)} />
      </button>

      <div
        aria-live="polite"
        style={{
          position: 'absolute', left: pill.x, top: pill.y, width: pill.w, height: pill.h, zIndex: 49,
          display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center',
          padding: '0 40px', boxSizing: 'border-box',
          background: `linear-gradient(180deg, #FFF1DA 0%, ${CREAM} 100%)`,
          border: '4px solid #C99A62', borderRadius: 999,
          boxShadow: '0 5px 0 #B58650, 0 8px 12px rgba(0, 0, 0, .18)',
          color: INK, fontSize: 48, fontWeight: 800, lineHeight: 1.05, textWrap: 'balance',
          pointerEvents: 'none',
        }}
      >
        {instruction}
      </div>

      {levelLabel && (
        <div
          style={{
            position: 'absolute', left: pill.x, top: pill.y + pill.h + 8, width: pill.w, zIndex: 49,
            display: 'flex', justifyContent: 'center', pointerEvents: 'none',
          }}
        >
          {/* The helper system's trigger (T3): 4 quick taps on the plate. */}
          <HelpPlate badgeSize={36}>
            <span
              style={{
                fontSize: 30, fontWeight: 700, color: INK, lineHeight: 1,
                background: 'rgba(255, 241, 218, .85)', borderRadius: 999, padding: '5px 18px',
              }}
            >
              {levelLabel}
            </span>
          </HelpPlate>
        </div>
      )}

      <button
        type="button"
        aria-label={soundLabel}
        aria-pressed={soundOn}
        onClick={onToggleSound}
        style={hitStyle(HEADER_HIT.sound)}
      >
        <img
          src={BTN_SOUND.src}
          alt=""
          draggable={false}
          style={{ ...spriteStyle(HEADER.sound, HEADER_HIT.sound), opacity: soundOn ? 1 : 0.55 }}
        />
        {!soundOn && (
          // Muted: a red bar across the speaker. Drawn, because the sheet has no muted art.
          <span
            aria-hidden
            style={{
              position: 'absolute',
              left: HEADER.sound.x - HEADER_HIT.sound.x + HEADER.sound.w / 2 - 50,
              top: HEADER.sound.y - HEADER_HIT.sound.y + HEADER.sound.h / 2 - 5,
              width: 100, height: 10, borderRadius: 5, background: '#C62E25',
              transform: 'rotate(-45deg)', pointerEvents: 'none',
              boxShadow: '0 0 0 3px #FFF1DA',
            }}
          />
        )}
      </button>
    </>
  );
}
