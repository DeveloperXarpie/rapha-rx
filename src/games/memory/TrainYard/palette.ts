/**
 * The colours a round can use, with the name a resident reads on the feedback card.
 *
 * Standard: the eight station colours as drawn, `hex` being the mean body colour the
 * slicing script printed (scripts/slice_station_master_assets.py).
 *
 * Similar (`similarColours` on the ladder): four close warm hues. There is no close-hue art
 * yet (spec 2, non-goal), so they are the red, orange, yellow and green sprites put through
 * a CSS filter. A train and its station always take the same filter, so the pairing a
 * resident learns is the pairing they see. Grey stations are never filtered. Four entries
 * means similar colours only work up to four stations; the ladder test already holds that.
 */
import type { StationColour } from './round';

export interface PaletteEntry {
  /** The i18n id of the colour's name: `sm.colour.<id>`. */
  id: string;
  /** The sprite colour drawn (and filtered) for it. */
  base: StationColour;
  /** Its body colour, for the glow when the station flashes. */
  hex: string;
  /** CSS filter on the sprite; empty for the standard set. */
  filter: string;
}

export const STANDARD_PALETTE: readonly PaletteEntry[] = [
  { id: 'cyan',   base: 'cyan',   hex: '#22BEBE', filter: '' },
  { id: 'pink',   base: 'pink',   hex: '#D92E68', filter: '' },
  { id: 'purple', base: 'purple', hex: '#9030CD', filter: '' },
  { id: 'yellow', base: 'yellow', hex: '#E4DE17', filter: '' },
  { id: 'red',    base: 'red',    hex: '#E24119', filter: '' },
  { id: 'blue',   base: 'blue',   hex: '#2087D7', filter: '' },
  { id: 'green',  base: 'green',  hex: '#60B214', filter: '' },
  { id: 'orange', base: 'orange', hex: '#F09316', filter: '' },
];

/** Tuned by eye against the new sprites; `hex` is roughly what each filter gives. */
export const SIMILAR_PALETTE: readonly PaletteEntry[] = [
  { id: 'brick', base: 'red',    hex: '#B5492C', filter: 'saturate(.72) brightness(.84)' },
  { id: 'rust',  base: 'orange', hex: '#D0672A', filter: 'hue-rotate(-14deg) saturate(.85) brightness(.9)' },
  { id: 'ochre', base: 'yellow', hex: '#C3A21C', filter: 'hue-rotate(-24deg) saturate(.95) brightness(.8)' },
  { id: 'olive', base: 'green',  hex: '#7D8A2C', filter: 'hue-rotate(-28deg) saturate(.58) brightness(.8)' },
];

/** The palette a round plays with. Similar colours only reach four stations. */
export function paletteFor(similarColours: boolean, count: number): readonly PaletteEntry[] {
  if (similarColours && count > SIMILAR_PALETTE.length) {
    throw new RangeError(
      `similarColours supports at most ${SIMILAR_PALETTE.length} stations, got ${count}`,
    );
  }
  return similarColours ? SIMILAR_PALETTE : STANDARD_PALETTE;
}

/** The entry drawn for a round colour. Throws for a colour the palette does not hold. */
export function entryFor(palette: readonly PaletteEntry[], colour: StationColour): PaletteEntry {
  const entry = palette.find((e) => e.base === colour);
  if (!entry) throw new Error(`palette has no entry for ${colour}`);
  return entry;
}
