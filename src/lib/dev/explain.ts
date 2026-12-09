/*
 * One-line explanations for the dev decision panel. Pure, so each line is tested against
 * the rules it describes. The game's own outcome (`metrics.outcome`) is the truth; the
 * rule is re-run only to show the numbers, and a disagreement is printed as MISMATCH.
 */
import {
  THRESHOLDS, baggageSortOutcome, clearTheWayOutcome, marketMemoryOutcome, serveGuestsOutcome, spotFocusOutcome,
  stationMasterOutcome, type RoundOutcome,
} from '../roundOutcome';
import { FAILS_TO_STEP_DOWN, type LadderPosition } from '../ladders/movement';
import { DEMOTION_STEP, PROMOTION_STEP } from '../dynamicDifficulty';
import { isScoredRound } from '../scoring/scored';
import type { CategorySummary } from '../scoring/summary';
import type { RoundRecord } from '../db';

const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
const f2 = (n: number) => n.toFixed(2);
const share = (part: number, whole: number) => `${part}/${whole} = ${f2(whole > 0 ? part / whole : 1)}`;
const cmp = (v: number, line: number) => (v >= line ? '>=' : '<');

const NO_RULE = 'no clear/hold/fail rule; score path';

/** The rule's own result and the numbers behind it, or null when the metrics are missing. */
function judged(gameId: string, m: Record<string, unknown>): { rule: RoundOutcome; why: string } | null {
  switch (gameId) {
    case 'market-memory': {
      const correct = num(m.correct); const listLength = num(m.listLength); const wrong = num(m.wrong);
      if (correct === undefined || listLength === undefined || wrong === undefined) return null;
      const r = listLength > 0 ? correct / listLength : 1;
      const line = r < THRESHOLDS.marketMemoryFailBelow ? THRESHOLDS.marketMemoryFailBelow : THRESHOLDS.marketMemoryClearAt;
      return {
        rule: marketMemoryOutcome({ correct, listLength, wrong }),
        why: `recalled ${share(correct, listLength)} ${cmp(r, line)} ${f2(line)}, wrong picks ${wrong} (clear needs 0)`,
      };
    }
    case 'spot-focus': {
      const found = num(m.differencesFound); const total = num(m.totalDifferences); const falseTaps = num(m.falseTaps);
      if (found === undefined || total === undefined || falseTaps === undefined) return null;
      const gaveUp = m.gaveUp === true;
      const failAt = THRESHOLDS.spotFocusWrongTapFactor * total;
      const clearMax = THRESHOLDS.spotFocusClearWrongTapFactor * total;
      const taps = falseTaps > failAt ? `wrong taps ${falseTaps} > ${failAt} (fail)` : `wrong taps ${falseTaps} (clear allows ${clearMax})`;
      return {
        rule: spotFocusOutcome({ found, total, falseTaps, gaveUp }),
        why: `found ${share(found, total)}${gaveUp ? `, gave up (fail under ${f2(THRESHOLDS.spotFocusGiveUpFailBelow)})` : ''}, ${taps}`,
      };
    }
    case 'serve-guests': {
      const itemsServed = num(m.itemsServed); const itemsRequested = num(m.itemsRequested); const walkouts = num(m.walkouts);
      if (itemsServed === undefined || itemsRequested === undefined || walkouts === undefined) return null;
      return {
        rule: serveGuestsOutcome({ itemsServed, itemsRequested, walkouts }),
        why: `served ${share(itemsServed, itemsRequested)} (fail < ${f2(THRESHOLDS.serveGuestsFailBelow)}, clear >= ${f2(THRESHOLDS.serveGuestsClearAt)}), walkouts ${walkouts} (fail at ${THRESHOLDS.serveGuestsWalkoutFail}, clear allows ${THRESHOLDS.serveGuestsClearMaxWalkouts})`,
      };
    }
    case 'train-yard': {
      const firstTryCorrect = num(m.firstTryCorrect); const totalTrains = num(m.totalTrains);
      if (firstTryCorrect === undefined || totalTrains === undefined) return null;
      return {
        rule: stationMasterOutcome({ firstTryCorrect, totalTrains }),
        why: `first try ${share(firstTryCorrect, totalTrains)} (fail < ${f2(THRESHOLDS.stationMasterFailBelow)}, clear >= ${f2(THRESHOLDS.stationMasterClearAt)})`,
      };
    }
    case 'baggage-sort': {
      const acc = num(m.firstTimeAccuracy);
      if (acc === undefined) return null;
      const endedOnLives = m.endedOnLives === true;
      return {
        rule: baggageSortOutcome({ endedOnLives, firstTimeAccuracy: acc }),
        why: endedOnLives
          ? 'lives ran out'
          : `right first time ${f2(acc)} ${cmp(acc, THRESHOLDS.baggageSortClearAt)} ${f2(THRESHOLDS.baggageSortClearAt)}`,
      };
    }
    case 'clear-the-way': {
      const hintsUsed = num(m.hintsUsed); const resets = num(m.resets);
      if (hintsUsed === undefined || resets === undefined) return null;
      return {
        rule: clearTheWayOutcome({ hintsUsed, resets }),
        why: `hints ${hintsUsed}, restarts ${resets} (clear needs both 0)`,
      };
    }
    default:
      return null;
  }
}

/** The round's judgment as the game reported it, with the numbers behind it. */
export function explainOutcome(gameId: string, metrics: Record<string, unknown>): string {
  if (metrics.secondTrip === true) return 'second trip: not graded (hold)';
  const reported = typeof metrics.outcome === 'string' ? (metrics.outcome as RoundOutcome) : undefined;
  const j = judged(gameId, metrics);
  if (!j) return reported ? `${reported.toUpperCase()} (no numbers to show)` : NO_RULE;
  const shown = reported ?? j.rule;
  const mismatch = reported && reported !== j.rule ? ` MISMATCH (rule says ${j.rule.toUpperCase()})` : '';
  return `${shown.toUpperCase()}: ${j.why}${mismatch}`;
}

/** A ladder move: the rule that applied and the level and fail streak before and after. */
export function explainLadder(before: LadderPosition, outcome: RoundOutcome, after: LadderPosition, maxLevel: number): string {
  if (outcome === 'clear') {
    return after.level > before.level
      ? `clear: level ${before.level} → ${after.level}`
      : `clear: level stays ${before.level} (top of ${maxLevel})`;
  }
  if (outcome === 'hold') return `hold: level stays ${before.level}, fail streak reset`;
  if (after.level < before.level) return `fail ${FAILS_TO_STEP_DOWN} of ${FAILS_TO_STEP_DOWN}: level ${before.level} → ${after.level}`;
  if (after.failStreak === 0) return `fail ${FAILS_TO_STEP_DOWN} of ${FAILS_TO_STEP_DOWN}: level stays 1 (bottom)`;
  return `fail: level stays ${before.level}, fails ${after.failStreak} of ${FAILS_TO_STEP_DOWN}`;
}

/** The old 0-1 score's step (dynamicDifficulty.adjustDifficulty). */
export function explainScoreStep(before: number, p: { completed: boolean; performanceRatio: number }, after: number): string {
  const raw = p.completed ? before + PROMOTION_STEP * (0.5 + p.performanceRatio) : before - DEMOTION_STEP;
  const sum = p.completed
    ? `${before.toFixed(3)} + ${PROMOTION_STEP} x (0.5 + ${f2(p.performanceRatio)})`
    : `${before.toFixed(3)} - ${DEMOTION_STEP}`;
  const clamp = raw > 1 ? ', capped at 1' : raw < 0 ? ', floored at 0' : '';
  return `${sum} = ${after.toFixed(3)}${clamp}`;
}

/** Why a round left the level where it was. */
export function explainNoMove(reason: 'helped' | 'debug' | 'secondTrip' | 'postcard'): string {
  switch (reason) {
    case 'helped': return 'no level move: helped round';
    case 'debug': return 'no level move: level jumper round';
    case 'secondTrip': return 'no level move: second trip';
    case 'postcard': return 'Picture Postcard: its own ladder engine decides';
  }
}

/**
 * The 10-minute summary as scored: each skill, the average, and which of the day's rounds
 * in the category counted (isScoredRound) and why the others did not.
 */
export function explainSummary(summary: CategorySummary, allRows: RoundRecord[]): string {
  const counted = allRows.filter(isScoredRound).length;
  const tally = { helped: 0, 'not finished': 0, extra: 0, 'level jumper': 0 };
  for (const r of allRows) {
    if (isScoredRound(r)) continue;
    if (r.bucket === 'test') tally['level jumper'] += 1;
    else if (r.bucket === 'extra') tally.extra += 1;
    else if ((r.endState ?? 'finished') !== 'finished') tally['not finished'] += 1;
    else if (r.helped) tally.helped += 1;
  }
  const out = Object.entries(tally).filter(([, n]) => n > 0).map(([k, n]) => `${k} ${n}`);
  const rounds = `counted ${counted} of ${allRows.length} rounds${out.length ? `; left out: ${out.join(', ')}` : ''}`;
  if (summary.rings.length === 0) return `no skill could be scored; ${rounds}`;
  const skills = summary.rings.map((r) => `${r.skill} ${r.score}`).join(', ');
  return `${skills}; average ${summary.average}; ${rounds}`;
}
