import type { GameCategory } from '../../styles/tokens';
import type { CategoryStats, GameStats, Metrics } from './metrics';
import type { ProfileId } from './profiles';

/**
 * Balance targets (spec 0.5), PROPOSED and for the owner to confirm. A flag is
 * "structural" when the perfect bot breaks the same rule (it comes from the rules and
 * fixed timings, whatever residents are like) and "assumption" otherwise (it rests on the
 * invented resident traits).
 */
export const TARGETS = {
  /** Clears or holds, for Typical and MCI residents (errorless-learning range). */
  clearOrHold: [0.7, 0.85] as const,
  /** Free Me has no hold: solved at all, hint or restart included. */
  freeMeFeltSuccessMin: 0.8,
  /** Runs of three fails per 100 rounds; Baggage Sort's lost-on-lives fail is the most visible. */
  failRuns3Per100Max: { default: 5, 'baggage-sort': 2 } as Record<string, number> & { default: number },
  /** Category sessions with at least one clear. */
  sessionsWithClearMin: 0.95,
  roundsPerSessionMin: 3,
  medianRoundS: [60, 180] as const,
  overrunMedianMaxS: 90,
  /** The perfect bot reaches at least this share of each ladder in the run. */
  ladderReachMin: 0.9,
};

export type FlagRule =
  | 'clearOrHold' | 'freeMeFeltSuccess' | 'failRuns3Per100' | 'sessionsWithClear'
  | 'roundsPerSession' | 'medianRoundS' | 'overrunMedian' | 'ladderReach';

export interface Flag {
  rule: FlagRule;
  profile: ProfileId;
  gameId?: string;
  category?: GameCategory;
  value: number;
  target: string;
  kind: 'structural' | 'assumption';
}

const RESIDENTS: ProfileId[] = ['typical', 'mci'];
/** Rules the perfect bot can break too: about time and structure, not about skill. */
const BOT_CHECKED = new Set<FlagRule>(['roundsPerSession', 'medianRoundS', 'overrunMedian']);

type Check<T> = (s: T) => { rule: FlagRule; value: number; target: string } | null;

const gameChecks: Check<GameStats>[] = [
  (s) => (s.gameId === 'clear-the-way' || s.clearOrHoldRate === null
    || (s.clearOrHoldRate >= TARGETS.clearOrHold[0] && s.clearOrHoldRate <= TARGETS.clearOrHold[1])
    ? null : { rule: 'clearOrHold', value: s.clearOrHoldRate, target: `${TARGETS.clearOrHold[0]}-${TARGETS.clearOrHold[1]}` }),
  (s) => (s.gameId !== 'clear-the-way' || s.feltSuccessRate === null || s.feltSuccessRate >= TARGETS.freeMeFeltSuccessMin
    ? null : { rule: 'freeMeFeltSuccess', value: s.feltSuccessRate, target: `>= ${TARGETS.freeMeFeltSuccessMin}` }),
  (s) => {
    const max = TARGETS.failRuns3Per100Max[s.gameId] ?? TARGETS.failRuns3Per100Max.default;
    return s.failRuns3Per100 === null || s.failRuns3Per100 <= max ? null : { rule: 'failRuns3Per100', value: s.failRuns3Per100, target: `<= ${max}` };
  },
  (s) => (s.medianRoundS === null || (s.medianRoundS >= TARGETS.medianRoundS[0] && s.medianRoundS <= TARGETS.medianRoundS[1])
    ? null : { rule: 'medianRoundS', value: s.medianRoundS, target: `${TARGETS.medianRoundS[0]}-${TARGETS.medianRoundS[1]} s` }),
];

const categoryChecks: Check<CategoryStats>[] = [
  (s) => (s.sessionsWithClearShare === null || s.sessionsWithClearShare >= TARGETS.sessionsWithClearMin
    ? null : { rule: 'sessionsWithClear', value: s.sessionsWithClearShare, target: `>= ${TARGETS.sessionsWithClearMin}` }),
  (s) => (s.roundsPerSessionMedian === null || s.roundsPerSessionMedian >= TARGETS.roundsPerSessionMin
    ? null : { rule: 'roundsPerSession', value: s.roundsPerSessionMedian, target: `>= ${TARGETS.roundsPerSessionMin}` }),
  (s) => (s.overrunMedianS === null || s.overrunMedianS <= TARGETS.overrunMedianMaxS
    ? null : { rule: 'overrunMedian', value: s.overrunMedianS, target: `<= ${TARGETS.overrunMedianMaxS} s` }),
];

export function flags(m: Metrics): Flag[] {
  const out: Flag[] = [];
  const botGame = (gameId: string) => m.games.find((g) => g.profile === 'perfectBot' && g.gameId === gameId);
  const botCat = (c: GameCategory) => m.categories.find((k) => k.profile === 'perfectBot' && k.category === c);
  const kind = (rule: FlagRule, botBreaks: boolean): Flag['kind'] => (BOT_CHECKED.has(rule) && botBreaks ? 'structural' : 'assumption');

  for (const s of m.games.filter((g) => RESIDENTS.includes(g.profile))) {
    for (const check of gameChecks) {
      const hit = check(s);
      if (!hit) continue;
      const bot = botGame(s.gameId);
      // The instant bot is a floor on round time: only rounds too LONG for it too are structural.
      const botBreaks = !!bot && check(bot)?.rule === hit.rule
        && (hit.rule !== 'medianRoundS' || (bot.medianRoundS ?? 0) > TARGETS.medianRoundS[1]);
      out.push({ ...hit, profile: s.profile, gameId: s.gameId, kind: kind(hit.rule, botBreaks) });
    }
  }
  for (const s of m.categories.filter((k) => RESIDENTS.includes(k.profile))) {
    for (const check of categoryChecks) {
      const hit = check(s);
      if (!hit) continue;
      const bot = botCat(s.category);
      out.push({ ...hit, profile: s.profile, category: s.category, kind: kind(hit.rule, !!bot && check(bot)?.rule === hit.rule) });
    }
  }
  for (const s of m.games.filter((g) => g.profile === 'perfectBot')) {
    if (s.ladderShare !== null && s.ladderShare < TARGETS.ladderReachMin) {
      out.push({ rule: 'ladderReach', profile: 'perfectBot', gameId: s.gameId, value: s.ladderShare, target: `>= ${TARGETS.ladderReachMin}`, kind: 'structural' });
    }
  }
  return out;
}
