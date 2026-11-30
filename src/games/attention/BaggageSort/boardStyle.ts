/** The board's palette and keyframes, from the approved prototype. */
export const INK = '#1D2A44';
export const PAPER = '#FFF7E6';
export const AMBER = '#F5A524';
export const AMBER_DEEP = '#C97A00';
export const GO = '#2F9E5B';
export const GO_DEEP = '#1F6E3F';
export const STOP = '#E2483D';

export const KEYFRAMES = `
.bs-bag { position: absolute; left: 0; top: 0; transform-origin: 50% 100%; will-change: transform; z-index: 10; cursor: grab; touch-action: none; }
.bs-bag img { display: block; width: 100%; height: 100%; pointer-events: none; filter: drop-shadow(0 6px 4px rgba(0, 0, 0, .3)); }
.bs-bag[data-state=drag] { z-index: 30; cursor: grabbing; }
.bs-bag[data-state=drag] img { filter: drop-shadow(0 22px 16px rgba(0, 0, 0, .35)); }
.bs-bag:not([data-state=belt]):not([data-state=fly]):not([data-state=drag]) { pointer-events: none; z-index: 8; }
.bs-bag[data-state=waiting], .bs-bag[data-state=gone] { display: none; }
.bs-bag[data-state=fade] { opacity: 0; transition: opacity .45s ease; }
.bs-bag[data-glow] img { animation: bs-glow .5s ease-in-out infinite alternate; }
.bs-lamps { transform: translateX(-50%); }
.bs-lamps.flash { animation: bs-flash .5s 2; }
.bs-barrier.shake { animation: bs-shake .4s; }
.bs-heart-lost { animation: bs-shake .4s; }
.bs-paused * { animation-play-state: paused !important; }
@keyframes bs-glow {
  from { filter: drop-shadow(0 0 6px rgba(255, 214, 64, .7)) brightness(1.05); }
  to   { filter: drop-shadow(0 0 26px rgba(255, 214, 64, 1)) brightness(1.25); }
}
@keyframes bs-flash { 50% { transform: translateX(-50%) scale(1.25); } }
@keyframes bs-shake { 25% { translate: -10px 0; } 75% { translate: 10px 0; } }
@keyframes bs-pop {
  from { opacity: 0; transform: translateX(-50%) scale(.85); }
  to   { opacity: 1; transform: translateX(-50%) scale(1); }
}
@keyframes bs-fade { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  .bs-bag[data-glow] img { animation: none; filter: drop-shadow(0 0 20px rgba(255, 214, 64, 1)); }
  .bs-lamps.flash, .bs-barrier.shake, .bs-heart-lost { animation: none; }
}
`;
