/**
 * The deck's palette for the board's own chrome (header pill, feedback and round-end
 * cards) and its keyframes. This game follows its own art, not the shared kit (spec 5.1).
 */
export const CREAM = '#FCE3BD';
export const CARD_CREAM = '#FFF5E1';
export const INK = '#4A2C12';
export const OK_GREEN = '#3E9F2C';
export const OOPS_RED = '#D23A2A';
export const HIGHLIGHT = '#FFD447';
export const BUTTON_GREEN = '#4DB51C';
export const BUTTON_GREEN_DARK = '#2F8A0E';

export const KEYFRAMES = `
@keyframes sm-pop {
  from { opacity: 0; transform: translateX(-50%) scale(.85); }
  to   { opacity: 1; transform: translateX(-50%) scale(1); }
}
@keyframes sm-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes sm-pulse {
  0%   { transform: scale(1); }
  40%  { transform: scale(1.08); }
  100% { transform: scale(1); }
}
`;

/**
 * Stands in for the colour name when a sentence is translated, so the card can split
 * the sentence there and highlight the word, wherever the language puts it.
 */
export const COLOUR_MARK = '\u0001';
