import { hintUnlocksAt } from '../../ladders/freeMe';

/**
 * Free Me rules that live only in its screen (the sim never changes the app; the drift
 * test holds these to the screen).
 */
export const SOURCE = 'src/games/executive/ClearTheWay/index.tsx';

// copy of ClearTheWay/index.tsx:34, 37 and the escape timer (950 ms, not reduced)
export const CLEAR_BEAT_MS = 300;
export const SWIM_MS = 450;
export const ESCAPE_MS = 950;

/**
 * Regions of the screen these rules copy, and their hashes (drift test): the move count
 * and auto-swim with its timers, then restart, hint, outcome and hint unlock.
 */
export const REGIONS = [
  { from: 'function handlePointerUp', to: 'function handleReset()', hash: 'fbfd29118bd1' },
  { from: 'function handleReset()', to: 'const gap = exitRect', hash: '277dcf3248bb' },
] as const;

export interface RunState {
  /** Moves since the last restart. */
  moves: number;
  /** Moves before it; the hint counts these too. */
  spent: number;
  resets: number;
  hintsUsed: number;
}

export const START: RunState = { moves: 0, spent: 0, resets: 0, hintsUsed: 0 };

// copy of the setMoves(m => m + 1) in handlePointerUp and the auto-swim
export const afterMove = (s: RunState): RunState => ({ ...s, moves: s.moves + 1 });

// copy of handleReset
export const afterReset = (s: RunState): RunState => ({ ...s, spent: s.spent + s.moves, moves: 0, resets: s.resets + 1 });

// copy of handleHint (a hint that finds a move)
export const afterHint = (s: RunState): RunState => ({ ...s, hintsUsed: s.hintsUsed + 1 });

// copy of `hintUnlocked`
export const hintAvailable = (s: RunState, minMoves: number, ratio: number): boolean =>
  s.moves + s.spent >= hintUnlocksAt(minMoves, ratio);
