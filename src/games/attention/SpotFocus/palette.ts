/**
 * Screen colours for Spot Focus, sampled from the reference mockup with a modal-colour
 * probe rather than eyeballed. The item art carries its own colour, so nothing here
 * describes an object.
 *
 * These exist because the delivered UI kit has English text baked into the signboard and
 * both ribbons, and the app ships in English, Hindi and Kannada. The shapes are flat
 * rounded rectangles, so CSS draws them crisply at any size and in any language, where a
 * sprite would blur when scaled and be wrong in two of the three.
 */
export const COLOURS = {
  skyTop: '#149dfd',
  skyMid: '#5ec1fb',

  panelFrame: '#3c52a4',
  cardFill: '#ffffff',
  cardEdge: 'rgba(60,82,164,.18)',

  // A found difference is green, a right answer (QC 18). The mockup drew it pink-red,
  // which reads as wrong. A difference revealed after "I can't find it" is amber, so a
  // missed one never looks like a found one.
  foundFill: '#bfe8a0',
  foundEdge: '#3f9a2f',
  revealedEdge: '#e8a317',

  pillFill: '#bee6fe',
  pillText: '#0e4795',

  ribbonBlue: '#034eb4',
  // Orange, not the kit's red: red reads as wrong (owner, QC 18). White text on it
  // keeps a 5.2:1 contrast.
  ribbonOrange: '#c2410c',
  ribbonText: '#ffffff',
} as const;

/**
 * The house display face, as MarketMemory, GardenKeeper and ServeTheGuests use it.
 *
 * Baloo 2 covers Latin and Devanagari; Baloo Tamma 2 is its Kannada sibling in the same
 * chunky rounded style. Font fallback resolves per glyph, so one stack serves all three
 * languages without the Kannada dropping to a plain UI sans.
 */
export const DISPLAY_FONT =
  "'Baloo 2', 'Baloo Tamma 2', 'Noto Sans Devanagari', 'Noto Sans Kannada', sans-serif";
