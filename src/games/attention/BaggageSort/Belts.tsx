import type { RefObject } from 'react';
import { LANES, type Size } from './geometry';
import { STOP } from './boardStyle';
import { CART } from './sim';

/**
 * The moving belts drawn over the painted ones, and each lane's lamps, barrier and drop
 * highlight. The board slides the belts every frame through `data-belt`, `data-lane` and
 * `data-roller`; everything else here changes only when a lane does.
 */
interface BeltsProps {
  layerRef: RefObject<HTMLDivElement | null>;
  capacity: number;
  /** Bags in each lane. */
  counts: readonly number[];
  inPlay: readonly Size[];
  /** The lane under the held bag. */
  aim: Size | null;
  /** The lane just refused for being full; `n` grows so a repeat replays the shake. */
  refused: { lane: Size; n: number } | null;
  showCart: boolean;
  waitLabel: string;
}

const CHEVRON = 'url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'120\' height=\'112\'><path d=\'M40 44 L60 64 L80 44\' stroke=\'rgba(205,210,220,0.18)\' stroke-width=\'10\' fill=\'none\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/></svg>")';

const LANE_BACKGROUND = [
  CHEVRON,
  'repeating-linear-gradient(180deg, rgba(255,255,255,.07) 0 2px, rgba(0,0,0,.35) 2px 5px, transparent 5px 37px)',
  'linear-gradient(180deg, rgba(0,0,0,.55), rgba(0,0,0,0) 60px)',
  'linear-gradient(90deg, #1d2128, #323844 50%, #1d2128)',
].join(',');

const TOP_BACKGROUND = [
  'linear-gradient(180deg, rgba(0,0,0,.45), rgba(0,0,0,0) 40%, rgba(255,255,255,.06) 92%, rgba(0,0,0,.2))',
  'repeating-linear-gradient(90deg, rgba(0,0,0,.55) 0 3px, rgba(255,255,255,.10) 3px 5px, transparent 5px 34px)',
  'linear-gradient(180deg, #1c2027, #343a45)',
].join(',');

const ROLLER_BACKGROUND = [
  'radial-gradient(circle, #d7dde4 0 5px, #7b8591 6px 9px, transparent 10px)',
  'conic-gradient(#c4ccd5 0 22deg, #66707c 22deg 120deg, #c4ccd5 120deg 142deg, #66707c 142deg 240deg, #c4ccd5 240deg 262deg, #66707c 262deg 360deg)',
].join(',');

export default function Belts({
  layerRef, capacity, counts, inPlay, aim, refused, showCart, waitLabel,
}: BeltsProps) {
  return (
    <div ref={layerRef} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <div
        data-belt
        style={{
          position: 'absolute', left: 0, top: 534, width: 941, height: 96,
          clipPath: 'path("M0 14 Q470 -4 941 14 L941 96 Q470 86 0 96 Z")',
          backgroundImage: TOP_BACKGROUND,
        }}
      />
      {[-7, 896].map((left) => (
        <div
          key={left}
          data-roller
          style={{
            position: 'absolute', left, top: 642, width: 52, height: 52, borderRadius: '50%',
            boxSizing: 'border-box', border: '5px solid #262b33', backgroundImage: ROLLER_BACKGROUND,
            boxShadow: 'inset 0 0 0 3px rgba(255,255,255,.25), 0 3px 6px rgba(0,0,0,.4)',
          }}
        />
      ))}

      {LANES.map((l, i) => {
        const left = Math.min(l.tl, l.bl);
        const width = Math.max(l.tr, l.br) - left;
        const idle = !inPlay.includes(i as Size);
        const full = counts[i] >= capacity;
        const shut = idle || full;
        const nudge = refused?.lane === i ? refused.n : 0;
        return (
          <div key={i}>
            <div
              data-lane
              style={{
                position: 'absolute', left, top: 912, width, height: 350,
                clipPath: `polygon(${l.tl - left}px 0, ${l.tr - left}px 0, ${l.br - left}px 100%, ${l.bl - left}px 100%)`,
                backgroundImage: LANE_BACKGROUND,
                backgroundRepeat: 'repeat-y, repeat, no-repeat, no-repeat',
                backgroundSize: '120px 112px, 100% 37px, 100% 100%, 100% 100%',
              }}
            >
              <div
                style={{
                  position: 'absolute', inset: 0, transition: 'opacity .25s', opacity: shut ? 1 : 0,
                  background: idle ? 'rgba(10, 14, 22, .6)' : 'rgba(30, 6, 6, .45)',
                }}
              />
            </div>

            {!idle && (
              <div
                style={{
                  position: 'absolute', left: l.x0, top: 760, width: l.x1 - l.x0, height: 700,
                  borderRadius: 28, zIndex: 4, transition: 'background .15s, box-shadow .15s',
                  background: aim !== i ? 'none' : full ? 'rgba(226, 72, 61, .16)' : 'rgba(255, 214, 64, .16)',
                  boxShadow: aim !== i
                    ? 'none'
                    : `inset 0 0 0 6px ${full ? 'rgba(226, 72, 61, .8)' : 'rgba(255, 214, 64, .8)'}`,
                }}
              />
            )}

            {idle && (
              // The lane's sign, dimmed: nothing goes here at this level.
              <div
                style={{
                  position: 'absolute', left: l.x0 + 6, top: 742, width: l.x1 - l.x0 - 12, height: 168,
                  borderRadius: 24, background: 'rgba(20, 26, 40, .45)',
                }}
              />
            )}

            {!idle && (
              <div
                key={`lamps-${nudge}`}
                className={`bs-lamps${nudge ? ' flash' : ''}`}
                style={{
                  position: 'absolute', left: (l.tl + l.tr) / 2, top: 708, height: 46, padding: '0 12px',
                  boxSizing: 'border-box', display: 'flex', gap: 10, alignItems: 'center', zIndex: 6,
                  background: full ? '#5a1410' : '#1e232b', border: `4px solid ${full ? STOP : '#3a414c'}`,
                  borderRadius: 26, boxShadow: '0 4px 8px rgba(0,0,0,.35)',
                }}
              >
                {Array.from({ length: capacity }, (_, j) => {
                  const lit = full ? '#ff5a4a' : j < counts[i] ? '#ffc233' : null;
                  return (
                    <span
                      key={j}
                      style={{
                        width: 26, height: 26, borderRadius: '50%', background: lit ?? '#3fae5f',
                        boxShadow: lit ? `0 0 12px ${lit}` : 'inset 0 -3px 0 rgba(0,0,0,.35)',
                      }}
                    />
                  );
                })}
              </div>
            )}

            <div
              key={`barrier-${nudge}`}
              className={`bs-barrier${nudge ? ' shake' : ''}`}
              style={{
                position: 'absolute', left: l.tl - 14, top: 918, width: l.tr - l.tl + 28, height: 38,
                // Above the lane bags (8 to 8 + MAX_CAPACITY, see index.tsx draw): the gate is in front.
                boxSizing: 'border-box', zIndex: 12, transformOrigin: '0 50%',
                transform: `scaleX(${shut ? 1 : 0})`, opacity: shut ? 1 : 0,
                transition: 'transform .35s cubic-bezier(.4,1.5,.5,1), opacity .15s',
                borderRadius: 19, border: '4px solid #2a2f36',
                background: 'repeating-linear-gradient(135deg, #ffcf2e 0 26px, #20242b 26px 52px)',
                boxShadow: '0 6px 10px rgba(0,0,0,.45)', display: 'grid', placeItems: 'center',
                filter: idle ? 'saturate(.4) brightness(.7)' : undefined,
              }}
            >
              {full && !idle && (
                <span
                  style={{
                    background: STOP, color: '#fff', fontWeight: 800, fontSize: 26, lineHeight: 1,
                    padding: '4px 14px 2px', borderRadius: 10, whiteSpace: 'nowrap',
                  }}
                >
                  {waitLabel}
                </span>
              )}
            </div>
          </div>
        );
      })}

      {showCart && (
        // The lost-luggage cart. Drawn: no art exists for it.
        <div style={{ position: 'absolute', left: CART.x - 65, top: CART.y - 62, width: 150, zIndex: 9 }}>
          <div
            style={{
              height: 62, borderRadius: '6px 6px 16px 16px', border: '5px solid #2a3550', boxSizing: 'border-box',
              background: 'repeating-linear-gradient(90deg, #4a6fa8 0 10px, #3b5c8f 10px 20px)',
              boxShadow: '0 6px 10px rgba(0,0,0,.4)',
            }}
          />
          {[20, 104].map((left) => (
            <div
              key={left}
              style={{
                position: 'absolute', left, top: 54, width: 26, height: 26, borderRadius: '50%',
                background: '#20242b', border: '5px solid #8c95a3', boxSizing: 'border-box',
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
