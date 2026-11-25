/**
 * Station Master's art, sliced from the asset sheet by
 * scripts/slice_station_master_assets.py into public/station-assets/. Sizes are the
 * natural pixel sizes from that folder's manifest.json. The cream pill and the green
 * button are drawn in CSS, so they can carry translated text.
 */
import type { StationColour } from './round';

const BASE = '/station-assets';

export interface SpriteDef {
  src: string;
  w: number;
  h: number;
}

const STATION_SIZE: Record<StationColour, [number, number]> = {
  cyan: [184, 194], pink: [181, 194], purple: [182, 194], yellow: [178, 194],
  red: [179, 194], blue: [181, 194], green: [178, 193], orange: [181, 195],
};

const ENGINE_WIDTH: Record<StationColour, number> = {
  cyan: 127, pink: 126, purple: 127, yellow: 125, red: 126, blue: 126, green: 127, orange: 128,
};

export const BACKGROUND: SpriteDef = { src: `${BASE}/background.jpg`, w: 941, h: 1672 };

/** The one grey every station wears while it is hidden (spec 5.3). */
export const STATION_GREY: SpriteDef = { src: `${BASE}/station-grey.png`, w: 184, h: 194 };

export function stationSprite(c: StationColour): SpriteDef {
  const [w, h] = STATION_SIZE[c];
  return { src: `${BASE}/station-${c}.png`, w, h };
}

export function engineSprite(c: StationColour): SpriteDef {
  return { src: `${BASE}/engine-${c}.png`, w: ENGINE_WIDTH[c], h: 216 };
}

export const SIGNAL_RED: SpriteDef = { src: `${BASE}/signal-red.png`, w: 68, h: 155 };
export const SIGNAL_GREEN: SpriteDef = { src: `${BASE}/signal-green.png`, w: 69, h: 155 };
export const BTN_BACK: SpriteDef = { src: `${BASE}/btn-back.png`, w: 100, h: 103 };
export const BTN_SOUND: SpriteDef = { src: `${BASE}/btn-sound.png`, w: 102, h: 104 };

/** Everything a round with these colours draws, decoded before the study window opens. */
export function roundSpriteUrls(colours: readonly StationColour[]): string[] {
  return [
    BACKGROUND.src, STATION_GREY.src, SIGNAL_RED.src, SIGNAL_GREEN.src, BTN_BACK.src, BTN_SOUND.src,
    ...colours.flatMap((c) => [stationSprite(c).src, engineSprite(c).src]),
  ];
}
