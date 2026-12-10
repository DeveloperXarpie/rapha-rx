import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../lib/useReducedMotion';
import { SCORE_UI } from '../../styles/tokens';

/*
 * The category scorecard's celebration (owner 2026-12-10): confetti bursts out and the
 * trophy pops up with the resident's accolade written on its ribbon, holds for about a
 * second, and goes. It never takes a tap, so Continue works the whole time.
 *
 * The trophy is the artist's picture with its own words taken off (scripts/make-trophy.mjs),
 * so the word can change with the result and be in the resident's language.
 */

const TROPHY = '/ui/trophy.webp';
/** public/ui/trophy.webp is 887 x 444. */
const VIEW_W = 887;
const VIEW_H = 444;
/** The ribbon's middle, as a gentle arch: the word's baseline follows it. */
const RIBBON_PATH = 'M 200 345 Q 443 311 686 345';
/** Longest a word may run along the ribbon before it is squeezed to fit. */
const RIBBON_MAX = 450;
const FONT_SIZE = 72;

/** How long the whole thing lasts, matching trophy-pop and trophy-confetti in brand.css. */
export const TROPHY_MS = 1600;
/** Under reduced motion: the trophy alone, still, for a second. */
const STILL_MS = 1000;

const COLOURS = ['#F9F500', '#47EFFD', '#FDACD8', '#8FF103', '#FFFFFF', '#FF9F2E'];
const PIECES = 44;

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

/** Laid out once from a fixed seed, so the burst is the same picture every time. */
const rand = seeded(10122026);
const BURST = Array.from({ length: PIECES }, () => {
  const angle = rand() * Math.PI * 2;
  const reach = 110 + rand() * 120;
  const square = rand() < 0.4;
  return {
    dx: Math.round(Math.cos(angle) * reach * 1.2),
    dy: Math.round(Math.sin(angle) * reach - 60),
    turn: Math.round(rand() * 720 - 360),
    w: square ? 9 : 6,
    h: square ? 9 : 15,
    colour: COLOURS[Math.floor(rand() * COLOURS.length)],
    delay: Math.round(rand() * 120),
  };
});

export default function TrophyBurst({ word }: { word: string }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(true);
  const textRef = useRef<SVGTextElement>(null);
  const pathRef = useRef<SVGTextPathElement>(null);
  // Its own id: the dev gallery shows several cards, each with its own trophy.
  const pathId = `trophy-ribbon-${useId().replace(/:/g, '')}`;

  useEffect(() => {
    const id = window.setTimeout(() => setShown(false), reduced ? STILL_MS : TROPHY_MS);
    return () => window.clearTimeout(id);
  }, [reduced]);

  // A long word (Hindi and Kannada run longer) is squeezed to the ribbon, never overrun.
  // Measured and set on the element itself, before the first paint.
  useLayoutEffect(() => {
    const text = textRef.current;
    const path = pathRef.current;
    if (!text || !path) return;
    path.removeAttribute('textLength');
    path.removeAttribute('lengthAdjust');
    if (text.getComputedTextLength() > RIBBON_MAX) {
      path.setAttribute('textLength', String(RIBBON_MAX));
      path.setAttribute('lengthAdjust', 'spacingAndGlyphs');
    }
  }, [word]);

  if (!shown) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: 'absolute', inset: 0, zIndex: 20, pointerEvents: 'none',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      <div
        style={{
          position: 'absolute', inset: 0, background: 'rgba(2, 20, 90, 0.35)',
          animation: reduced ? undefined : `trophy-dim ${TROPHY_MS}ms ease-out both`,
        }}
      />
      {!reduced && BURST.map((p, i) => (
        <span
          key={i}
          style={{
            position: 'absolute', left: '50%', top: '42%', width: p.w, height: p.h,
            marginLeft: -p.w / 2, borderRadius: 2, background: p.colour,
            ['--dx' as string]: `${p.dx}px`,
            ['--dy' as string]: `${p.dy}px`,
            ['--turn' as string]: `${p.turn}deg`,
            animation: `trophy-confetti ${TROPHY_MS - p.delay}ms cubic-bezier(0.2, 0.7, 0.4, 1) ${p.delay}ms both`,
          }}
        />
      ))}
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        style={{
          position: 'relative', width: 'min(92%, 380px)', marginTop: '-16%',
          filter: 'drop-shadow(0 10px 18px rgba(0, 10, 60, 0.45))',
          animation: reduced ? undefined : `trophy-pop ${TROPHY_MS}ms ease-out both`,
        }}
      >
        <image href={TROPHY} width={VIEW_W} height={VIEW_H} />
        <path id={pathId} d={RIBBON_PATH} fill="none" />
        <text
          ref={textRef}
          className="font-baloo"
          fill={SCORE_UI.trophyInk}
          fontSize={FONT_SIZE}
          fontWeight={800}
          textAnchor="middle"
        >
          <textPath ref={pathRef} href={`#${pathId}`} startOffset="50%">
            {word}
          </textPath>
        </text>
      </svg>
    </div>
  );
}
