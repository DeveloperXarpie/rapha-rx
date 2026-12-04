import type { RoundOutcome } from '../roundOutcome';
import type { GameCategory } from '../../styles/tokens';
import type { PlayerModel } from './player';
import type { Rng } from './rng';
import type { Variant } from './variant';

/** One simulated round, as the session runner and the report see it. */
export interface SimRound {
  gameId: string;
  level: number;
  /** From the game's own rule in roundOutcome.ts, never recomputed. */
  outcome: RoundOutcome;
  /** The same shape the game sends to onLevelComplete, as far as the sim produces it. */
  metrics: Record<string, unknown>;
  /** Seconds the board was up. Credited seconds = board - idle. */
  boardSeconds: number;
  /** Part of board time spent studying (never idle). */
  studySeconds: number;
  /** Part of board time past the idle pause with no touch: not credited. */
  idleSeconds: number;
  /**
   * Wall time outside GameShell's credit (intro and title screens; 0 from the adapters).
   * The round-end card is inside the game, so it is board time.
   */
  fixedSeconds: number;
  /** Taps, grabs or moves the resident made. */
  actions: number;
  gaveUp: boolean;
  /** Stopped at ROUND_CAP_S: the sim's backstop, never a game rule. */
  timedOut: boolean;
  /** Not a clear, but within one item, bag or guest of one. */
  nearMiss: boolean;
  /** Free Me: the puzzle history after this round, for the next one. */
  nextHistory?: unknown;
}

export interface RoundContext {
  idlePauseMs: number;
  /** Shopping List visits (second trip). */
  visit?: { id: string; round: number };
  /** Shopping List second trip: seconds since the first list was studied. */
  secondTripHeldSeconds?: number;
  /** Free Me's played puzzles, passed in and out, never read from Dexie. */
  freeMeHistory?: unknown;
  /** Test hook: called with the board time of each action. */
  trace?: (t: number) => void;
}

export interface GameAdapter {
  gameId: string;
  category: GameCategory;
  playRound(level: number, v: Variant, p: PlayerModel, rng: Rng, ctx: RoundContext): SimRound;
}
