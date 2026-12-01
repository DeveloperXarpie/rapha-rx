import { puzzlesFor, type Puzzle } from '../../games/executive/ClearTheWay/bank';
import type { ExitSide, LevelDef } from '../../games/executive/ClearTheWay/model';
import { orient } from '../../games/executive/ClearTheWay/orient';
import { dealSide, markPlayed, pickPuzzle } from '../../games/executive/ClearTheWay/pick';
import { puzzleHistory, savePuzzleHistory } from '../puzzleHistory';

export interface GeneratedClearTheWayContent {
  level: LevelDef;
  puzzle: Puzzle;
  side: ExitSide;
  /** Exit sides left to deal after this round. */
  bag: ExitSide[];
}

/**
 * Chooses a round without recording it: this runs during render, which React may repeat
 * or throw away. `recordClearTheWayRound` records it once the board is really up.
 */
export function generateClearTheWayContent(level: number): GeneratedClearTheWayContent {
  const history = puzzleHistory();
  const puzzle = pickPuzzle(puzzlesFor(level), history);
  const { side, bag } = dealSide(history);
  return { level: orient(puzzle, side, Math.random() < 0.5), puzzle, side, bag };
}

export function recordClearTheWayRound(userId: string, round: GeneratedClearTheWayContent): void {
  const history = puzzleHistory();
  // An effect can run twice for one round; the second run finds it is already the last one.
  if (history.seq > 0 && history.played[round.puzzle.id] === history.seq) return;
  savePuzzleHistory(userId, markPlayed(history, round.puzzle, round.side, round.bag));
}
