/**
 * Station Master round model: pure rules, no React.
 * The board drives it with `tap` and `settle`; scoring reads `roundMetrics`.
 */

export const STATION_COLOURS = [
  'cyan',
  'pink',
  'purple',
  'yellow',
  'red',
  'blue',
  'green',
  'orange',
] as const;
export type StationColour = (typeof STATION_COLOURS)[number];

export interface RoundSetup {
  /** stationColours[i] is the colour at position i. */
  stationColours: StationColour[];
  /** The order the trains arrive in; a permutation of stationColours. */
  trainOrder: StationColour[];
}

const MIN_STATIONS = 3;
/** Guard against looping forever if `previous` were the only possible assignment. */
const MAX_REDRAWS = 100;

/** Fisher-Yates on a copy, using the injected rng. */
function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function sameColours(a: readonly StationColour[], b: readonly StationColour[]): boolean {
  return a.length === b.length && a.every((c, i) => c === b[i]);
}

/**
 * `pool` is the colours the round may use: all eight normally, the four that have a
 * close-hue tint when the ladder asks for similar colours (palette.ts).
 */
export function createRound(
  stationCount: number,
  rng: () => number,
  previous?: StationColour[],
  pool: readonly StationColour[] = STATION_COLOURS,
): RoundSetup {
  if (
    !Number.isInteger(stationCount) ||
    stationCount < MIN_STATIONS ||
    stationCount > pool.length
  ) {
    throw new RangeError(
      `stationCount must be an integer from ${MIN_STATIONS} to ${pool.length}, got ${stationCount}`,
    );
  }

  let stationColours: StationColour[] = [];
  for (let attempt = 0; attempt <= MAX_REDRAWS; attempt++) {
    stationColours = shuffle(pool, rng).slice(0, stationCount);
    if (!previous || !sameColours(stationColours, previous)) break;
  }
  return { stationColours, trainOrder: shuffle(stationColours, rng) };
}

export interface TrainLog {
  colour: StationColour;
  station: number;
  attempts: number;
}

export interface RoundState {
  setup: RoundSetup;
  /** Index into setup.trainOrder of the train waiting to be parked. */
  current: number;
  /** Taps spent on the current train so far. */
  attempts: number;
  log: TrainLog[];
  wrongTaps: number;
  /** True while the board animates a tap's outcome. */
  busy: boolean;
}

export function startRound(setup: RoundSetup): RoundState {
  return { setup, current: 0, attempts: 0, log: [], wrongTaps: 0, busy: false };
}

export type TapResult = 'correct' | 'wrong' | 'ignored';

export function isDone(state: RoundState): boolean {
  return state.current >= state.setup.trainOrder.length;
}

export function tap(
  state: RoundState,
  position: number,
): { state: RoundState; result: TapResult } {
  if (state.busy || isDone(state)) return { state, result: 'ignored' };

  const colour = state.setup.trainOrder[state.current];
  const attempts = state.attempts + 1;

  if (state.setup.stationColours[position] === colour) {
    return {
      result: 'correct',
      state: {
        ...state,
        current: state.current + 1,
        attempts: 0,
        log: [...state.log, { colour, station: position, attempts }],
        busy: true,
      },
    };
  }
  return {
    result: 'wrong',
    state: { ...state, attempts, wrongTaps: state.wrongTaps + 1, busy: true },
  };
}

/** Clears busy once the board's animation and card have finished. */
export function settle(state: RoundState): RoundState {
  return { ...state, busy: false };
}

export interface StationMasterMetrics {
  firstTryCorrect: number;
  totalTrains: number;
  wrongTaps: number;
  stationCount: number;
  trains: TrainLog[];
}

export function roundMetrics(state: RoundState): StationMasterMetrics {
  return {
    firstTryCorrect: state.log.filter((t) => t.attempts === 1).length,
    totalTrains: state.setup.trainOrder.length,
    wrongTaps: state.wrongTaps,
    stationCount: state.setup.stationColours.length,
    trains: state.log,
  };
}
