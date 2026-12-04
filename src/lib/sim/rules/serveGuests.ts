import {
  ALL_MIDDLE, DEFAULT_CONFIG, type CookBand, type GuestMix, type RoundConfig,
} from '../../../games/executive/ServeTheGuests/model';

/**
 * Tiffin Time rules that live only in its screen (the sim never changes the app; the
 * drift test holds these to the screen).
 */
export const SOURCE = 'src/games/executive/ServeTheGuests/index.tsx';

/** The screen code this file copies, and its hash (drift test): params, defaults, loop timing, config. */
export const REGIONS = [
  { from: 'export interface ServeGuestsParams', to: 'interface Props', hash: '7d8161dad277' },
  { from: 'const [state, setState]', to: '// The counter is dealt once', hash: 'ca7c75b74c90' },
] as const;

// copy of ServeTheGuests/index.tsx: ServeGuestsParams
export interface ServeGuestsParams {
  maxItemsPerGuest: number;
  guestMix: GuestMix;
  guestsPerRound: number;
  patienceBaseS: number;
  patiencePerItemS: number;
  readyWindowS: number;
  seats: number;
  counterSize: number;
  minItemsPerGuest: number;
  cookBand: CookBand;
  respawnMinS: number;
  respawnMaxS: number;
}

// copy of DEFAULT_PARAMS
const DEFAULT_PARAMS: ServeGuestsParams = {
  maxItemsPerGuest: 2,
  guestMix: ALL_MIDDLE,
  guestsPerRound: DEFAULT_CONFIG.totalGuests,
  patienceBaseS: DEFAULT_CONFIG.patienceBase,
  patiencePerItemS: DEFAULT_CONFIG.patiencePerItem,
  readyWindowS: DEFAULT_CONFIG.readyWindow,
  seats: DEFAULT_CONFIG.seats,
  counterSize: DEFAULT_CONFIG.counterSize,
  minItemsPerGuest: DEFAULT_CONFIG.minItems,
  cookBand: DEFAULT_CONFIG.cookBand,
  respawnMinS: DEFAULT_CONFIG.respawnMin,
  respawnMaxS: DEFAULT_CONFIG.respawnMax,
};

// copy of TICK_MS and MAX_DT
export const TICK_MS = 100;
export const MAX_DT = 0.5;

// copy of the createInitialState(...) config the screen builds from the level
export function roundConfigFrom(levelParams: Partial<ServeGuestsParams>): {
  config: RoundConfig; maxItemsPerGuest: number; mix: GuestMix;
} {
  const params = { ...DEFAULT_PARAMS, ...levelParams };
  return {
    config: {
      totalGuests: params.guestsPerRound,
      readyWindow: params.readyWindowS,
      patienceBase: params.patienceBaseS,
      patiencePerItem: params.patiencePerItemS,
      seats: params.seats,
      counterSize: params.counterSize,
      minItems: params.minItemsPerGuest,
      cookBand: params.cookBand,
      respawnMin: params.respawnMinS,
      respawnMax: params.respawnMaxS,
    },
    maxItemsPerGuest: params.maxItemsPerGuest,
    mix: params.guestMix,
  };
}
