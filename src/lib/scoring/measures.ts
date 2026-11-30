import type { SkillId } from '../gameSkills';

/**
 * Skill scores from logged rounds (FINAL_SPEC 7.1; measure only, owner 2026-11-19).
 * Each score is a whole number 0-100. A skill with nothing to judge is left out - a
 * card or ring for it would otherwise read as 0.
 */

type Metrics = Record<string, unknown>;
type Round = { metrics: Metrics };

const num = (m: Metrics, k: string) => (typeof m[k] === 'number' ? (m[k] as number) : 0);
const sum = (rounds: Round[], k: string) => rounds.reduce((t, r) => t + num(r.metrics, k), 0);
const pct = (part: number, whole: number) => Math.min(100, Math.round((part / whole) * 100));
const pooled = (rounds: Round[], part: string, whole: string): number | undefined => {
  const w = sum(rounds, whole);
  return w > 0 ? pct(sum(rounds, part), w) : undefined;
};

function median(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/**
 * Spot Focus response speed: the median gap between finds, the first timed from the
 * board, pooled over rounds. Mapped 2 s = 100 to 20 s = 0 - a provisional range for
 * spot-the-difference, whose gaps run far longer than the framework's 1-3 s.
 */
export const RESPONSE_FAST_MS = 2000;
export const RESPONSE_SLOW_MS = 20000;

function responseScore(rounds: Round[]): number | undefined {
  const gaps = rounds.flatMap((r) => {
    const times = Array.isArray(r.metrics.findTimesMs) ? (r.metrics.findTimesMs as number[]) : [];
    return times.map((t, i) => t - (i === 0 ? 0 : times[i - 1]));
  });
  const m = median(gaps);
  if (m === null) return undefined;
  const share = (RESPONSE_SLOW_MS - m) / (RESPONSE_SLOW_MS - RESPONSE_FAST_MS);
  return Math.round(Math.max(0, Math.min(1, share)) * 100);
}

/**
 * Station Master sequence: wrong taps per train, each train capped at stationCount - 1
 * (no train can be wrong more often than there are other stations), pooled over rounds
 * that logged their trains. Rows from before per-train logging are left out.
 */
function sequenceScore(rounds: Round[]): number | undefined {
  let wrong = 0;
  let possible = 0;
  for (const { metrics: m } of rounds) {
    if (!Array.isArray(m.trains)) continue;
    const cap = Math.max(0, num(m, 'stationCount') - 1);
    possible += num(m, 'totalTrains') * cap;
    for (const t of m.trains as Array<{ attempts?: unknown }>) {
      const attempts = typeof t.attempts === 'number' ? t.attempts : 1;
      wrong += Math.min(Math.max(0, attempts - 1), cap);
    }
  }
  return possible > 0 ? Math.round(100 * (1 - wrong / possible)) : undefined;
}

/** Baggage Sort self-control: lane drops on the right lane, a full right lane counted as right. */
function selfControlScore(rounds: Round[]): number | undefined {
  const drops = rounds.flatMap((r) =>
    (Array.isArray(r.metrics.drops) ? (r.metrics.drops as Array<{ correct?: unknown }>) : []));
  return drops.length > 0 ? pct(drops.filter((d) => d.correct === true).length, drops.length) : undefined;
}

/**
 * Baggage Sort sustained attention: last-third accuracy over first-third accuracy, capped
 * at 100, pooled over the rounds that reached the end. A round lost on lives has no
 * finished last third to compare (C21).
 */
function sustainedScore(rounds: Round[]): number | undefined {
  type Third = { hits?: unknown; bags?: unknown };
  const n = (x: unknown) => (typeof x === 'number' ? x : 0);
  let [firstHits, firstBags, lastHits, lastBags] = [0, 0, 0, 0];
  for (const { metrics: m } of rounds) {
    const t = m.thirds as { first?: Third; last?: Third } | undefined;
    if (m.endedOnLives !== false || !t?.first || !t.last) continue;
    firstHits += n(t.first.hits);
    firstBags += n(t.first.bags);
    lastHits += n(t.last.hits);
    lastBags += n(t.last.bags);
  }
  if (firstHits === 0 || lastBags === 0) return undefined;
  return pct(lastHits / lastBags, firstHits / firstBags);
}

function mean(xs: number[]): number | undefined {
  return xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : undefined;
}

function prune(o: Partial<Record<SkillId, number | undefined>>): Partial<Record<SkillId, number>> {
  const out: Partial<Record<SkillId, number>> = {};
  for (const [k, v] of Object.entries(o)) if (v !== undefined) out[k as SkillId] = v;
  return out;
}

export function skillScores(gameId: string, rounds: Round[]): Partial<Record<SkillId, number>> {
  if (rounds.length === 0) return {};
  switch (gameId) {
    case 'market-memory': {
      const normal = rounds.filter((r) => r.metrics.secondTrip !== true);
      const trips = rounds.filter((r) => r.metrics.secondTrip === true && typeof r.metrics.retention === 'number');
      return prune({
        recall: pooled(normal, 'correct', 'listLength'),
        retention: mean(trips.map((r) => Math.min(100, r.metrics.retention as number))),
      });
    }
    case 'train-yard':
      return prune({
        association: pooled(rounds, 'firstTryCorrect', 'totalTrains'),
        sequences: sequenceScore(rounds),
      });
    case 'spot-focus':
      return prune({
        selectiveAttention: pooled(rounds, 'differencesFound', 'totalDifferences'),
        responseTime: responseScore(rounds),
      });
    case 'baggage-sort':
      return prune({
        sustainedAttention: sustainedScore(rounds),
        selfControl: selfControlScore(rounds),
      });
    case 'serve-guests':
      return prune({
        sequencing: pooled(rounds, 'ordersInOrder', 'ordersMultiDish'),
        decisionMaking: pooled(rounds, 'urgentChoices', 'choiceOpportunities'),
      });
    case 'clear-the-way':
      return prune({
        planning: mean(rounds
          .filter((r) => num(r.metrics, 'movesUsed') > 0)
          .map((r) => Math.min(1, num(r.metrics, 'minMoves') / num(r.metrics, 'movesUsed')) * 100)),
        problemSolving: pct(
          rounds.filter((r) => num(r.metrics, 'hintsUsed') === 0 && num(r.metrics, 'resets') === 0).length,
          rounds.length,
        ),
      });
    default:
      return {};
  }
}
