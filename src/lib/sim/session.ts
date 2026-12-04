import { sessionGamesByCategory } from '../gameCatalog';
import { ladderLength, LADDER_VERSION } from '../ladders';
import type { RoundOutcome } from '../roundOutcome';
import { CATEGORY_ORDER } from '../sessionLedger';
import type { GameCategory } from '../../styles/tokens';
import { needsSecondTrip, requestSecondTrip } from '../../games/memory/MarketMemory/secondTrip';
import { baggageSortAdapter } from './adapters/baggageSort';
import { freeMeAdapter } from './adapters/freeMe';
import { marketMemoryAdapter } from './adapters/marketMemory';
import { serveGuestsAdapter } from './adapters/serveGuests';
import { spotFocusAdapter } from './adapters/spotFocus';
import { stationMasterAdapter } from './adapters/stationMaster';
import { playerFor } from './player';
import { PROFILES, sampleResident, type ProfileId, type Resident, type Traits } from './profiles';
import { fork, withSeededMathRandom, type Rng } from './rng';
import { rule as ruleById, stepRule, type RuleState } from './staircase';
import type { GameAdapter, SimRound } from './types';
import type { Variant } from './variant';

export const ADAPTERS: Record<string, GameAdapter> = Object.fromEntries(
  [marketMemoryAdapter, stationMasterAdapter, spotFocusAdapter, baggageSortAdapter, serveGuestsAdapter, freeMeAdapter]
    .map((a) => [a.gameId, a]),
);

/** The category's daily games in Home's tile order (the app's own list). */
export function dailyGames(category: GameCategory): string[] {
  return sessionGamesByCategory(category).map((g) => g.id);
}

/**
 * Which tile a resident taps and when they leave a game. ASSUMPTIONS (spec 0.2).
 */
export const SESSION_POLICY = {
  /** With no reason to choose, the share who tap the first tile. */
  firstTileShare: 0.6,
  /** The share who avoid the game they failed most in yesterday. */
  avoidYesterdayShare: 0.5,
  /** Having left a game for Home, the share who stop for the day instead of trying the other. */
  quitAfterLeaveShare: 0.3,
};

/** A round as the report sees it: the adapter's round plus where it sat in the day. */
export interface SimRoundRecord extends SimRound {
  day: number;
  category: GameCategory;
  /** 1-based position in the category session. */
  index: number;
  levelAfter: number;
  secondTrip: boolean;
  /** Credited seconds in the category after this round. */
  creditedSoFar: number;
}

export interface CategoryResult {
  category: GameCategory;
  rounds: SimRoundRecord[];
  creditedSeconds: number;
  wallSeconds: number;
  /** Credited seconds past the session length (0 when not completed). */
  overrunSeconds: number;
  completed: boolean;
  /** Left a game for Home after fails. */
  leaves: number;
  /** Stopped for the day in this category. */
  quit: boolean;
}

export interface DayResult {
  day: number;
  categories: CategoryResult[];
  quit: boolean;
}

/** What a resident carries from round to round and day to day. */
export interface ResidentState {
  positions: Record<string, RuleState>;
  /** Each game's level at the end of the last day it was played. */
  yesterdayEnd: Record<string, number>;
  /** Fails per game on the last day played (tile choice). */
  yesterdayFails: Record<string, number>;
  roundsPlayed: Record<string, number>;
  freeMeHistory?: unknown;
}

export function freshState(): ResidentState {
  return { positions: {}, yesterdayEnd: {}, yesterdayFails: {}, roundsPlayed: {} };
}

export interface RunOptions {
  /** False to switch tiredness off (to separate it from difficulty). Default true. */
  fatigue?: boolean;
}

/** Visit ids are unique per call, so the games' module-level visit state is never shared. */
let visitNonce = 0;

function chooseTile(games: string[], state: ResidentState, rng: Rng): string {
  const fails = games.map((g) => state.yesterdayFails[g] ?? 0);
  if (fails[0] !== fails[1] && rng() < SESSION_POLICY.avoidYesterdayShare) return fails[0] < fails[1] ? games[0] : games[1];
  return rng() < SESSION_POLICY.firstTileShare ? games[0] : games[1];
}

function runCategory(
  r: Resident, state: ResidentState, v: Variant, seed: number, day: number, category: GameCategory,
  wallBefore: number, opts: RunOptions,
): CategoryResult {
  /*
   * Independent dice (common random numbers): session decisions have their own stream per
   * category, and each round's player and game have their own, keyed by where the round
   * sits. A change in one category, or in how many draws one round makes, never shifts
   * the dice of another, so a difference between variants comes from the variant.
   */
  const rng = fork(seed, `${r.id}:${day}:${category}:session`);
  const played: Record<string, number> = {};
  const games = dailyGames(category);
  const rule = ruleById(v.rule);
  let game = chooseTile(games, state, rng);
  let visit = { id: `sim${++visitNonce}`, round: 0, startWall: wallBefore };
  const rounds: SimRoundRecord[] = [];
  let credited = 0;
  let wall = 0;
  let recentFails = 0;
  let leaves = 0;
  let quit = false;
  const todayFails: Record<string, number> = {};

  const play = (secondTrip: boolean): SimRoundRecord => {
    const adapter = ADAPTERS[game];
    const pos = state.positions[game];
    const n = (played[game] = (played[game] ?? 0) + 1);
    const key = `${r.id}:${day}:${category}:${game}:${n}`;
    const player = playerFor(r, {
      day,
      minutesIntoDay: opts.fatigue === false ? 0 : (wallBefore + wall) / 60,
      recentFails,
      roundsPlayed: state.roundsPlayed[game] ?? 0,
    }, fork(seed, `${key}:player`));
    const round = adapter.playRound(pos.level, v, player, fork(seed, `${key}:game`), {
      idlePauseMs: v.idlePauseMs,
      visit: { id: visit.id, round: visit.round },
      freeMeHistory: state.freeMeHistory,
      secondTripHeldSeconds: wallBefore + wall - visit.startWall,
    });
    if (round.nextHistory) state.freeMeHistory = round.nextHistory;
    credited += round.boardSeconds - round.idleSeconds;
    wall += round.boardSeconds + round.fixedSeconds;
    state.roundsPlayed[game] = (state.roundsPlayed[game] ?? 0) + 1;
    if (!secondTrip) state.positions[game] = stepRule(rule, pos, round.outcome, ladderLength(game));
    const record: SimRoundRecord = {
      ...round, day, category, index: rounds.length + 1, levelAfter: state.positions[game].level, secondTrip,
      creditedSoFar: credited,
    };
    rounds.push(record);
    visit.round++;
    return record;
  };

  while (credited < v.sessionSeconds) {
    const round = play(false);
    recentFails = round.outcome === 'fail' ? recentFails + 1 : 0;
    if (round.outcome === 'fail') todayFails[game] = (todayFails[game] ?? 0) + 1;
    if (credited >= v.sessionSeconds) {
      // GameShell: Memory completing in a Shopping List visit of 2+ rounds asks for the second trip.
      if (game === 'market-memory' && needsSecondTrip({ visitId: visit.id, round: visit.round - 1, secondTripDone: false })) {
        requestSecondTrip(visit.id);
        play(true);
      }
      break;
    }
    if (recentFails >= 2 && rng() < r.traits.leaveChanceAfterFails) {
      leaves++;
      if (rng() < SESSION_POLICY.quitAfterLeaveShare) { quit = true; break; }
      game = games.find((g) => g !== game)!;
      visit = { id: `sim${++visitNonce}`, round: 0, startWall: wallBefore + wall };
      recentFails = 0;
    } else if (v.variety === 'alternate') {
      game = games.find((g) => g !== game)!;
      visit = { id: `sim${++visitNonce}`, round: 0, startWall: wallBefore + wall };
    }
  }
  for (const g of games) state.yesterdayFails[g] = todayFails[g] ?? 0;
  const completed = !quit && credited >= v.sessionSeconds;
  return {
    category, rounds, creditedSeconds: credited, wallSeconds: wall,
    overrunSeconds: completed ? credited - v.sessionSeconds : 0, completed, leaves, quit,
  };
}

/** One day: each game starts at the variant's start level; categories in order until done or quit. */
export function runDay(r: Resident, state: ResidentState, v: Variant, seed: number, day: number, opts: RunOptions = {}): DayResult {
  const rule = ruleById(v.rule);
  for (const category of CATEGORY_ORDER) {
    for (const g of dailyGames(category)) {
      const start = v.startLevel === 'one' ? 1 : Math.max(1, (state.yesterdayEnd[g] ?? 1) - v.startLevelDrop);
      state.positions[g] = { level: Math.min(start, ladderLength(g)), clearStreak: 0, failStreak: 0, warm: rule.warmUp };
    }
  }
  const categories: CategoryResult[] = [];
  let wall = 0;
  let quit = false;
  for (const category of CATEGORY_ORDER) {
    const c = runCategory(r, state, v, seed, day, category, wall, opts);
    categories.push(c);
    wall += c.wallSeconds;
    if (c.quit) { quit = true; break; }
  }
  for (const c of categories) for (const round of c.rounds) state.yesterdayEnd[round.gameId] = round.levelAfter;
  return { day, categories, quit };
}

export interface CohortOptions extends RunOptions {
  seed: number;
  days: number;
  /** Residents per profile; bots are always one each (they do not vary). */
  residentsPerProfile: number;
  variant: Variant;
  profiles?: readonly ProfileId[];
  /** Multiply traits (sensitivity sweeps). */
  traitScale?: Partial<Record<keyof Traits, number>>;
}

export interface CohortResult {
  meta: { seed: number; days: number; residentsPerProfile: number; variant: Variant; ladderVersion: string; fatigue: boolean };
  residents: { resident: Resident; days: DayResult[] }[];
}

export const DEFAULT_PROFILES: readonly ProfileId[] = ['typical', 'mci', 'perfectBot', 'weakBot'];

function scaled(r: Resident, scale: CohortOptions['traitScale']): Resident {
  if (!scale) return r;
  const traits = { ...r.traits, searchMs: { ...r.traits.searchMs } };
  for (const [k, f] of Object.entries(scale) as [keyof Traits, number][]) {
    if (k === 'searchMs') {
      traits.searchMs = { bold: traits.searchMs.bold * f, medium: traits.searchMs.medium * f, subtle: traits.searchMs.subtle * f };
    } else (traits[k] as number) = (traits[k] as number) * f;
  }
  return { ...r, traits };
}

export function runCohort(o: CohortOptions): CohortResult {
  return withSeededMathRandom(fork(o.seed, 'math'), () => {
    const residents: CohortResult['residents'] = [];
    for (const profile of o.profiles ?? DEFAULT_PROFILES) {
      const n = PROFILES[profile].spread ? o.residentsPerProfile : 1;
      for (let i = 0; i < n; i++) {
        const id = `${profile}-${i}`;
        const resident = scaled(sampleResident(profile, fork(o.seed, `resident:${id}`), id), o.traitScale);
        const state = freshState();
        const days = Array.from({ length: o.days }, (_, d) => runDay(resident, state, o.variant, o.seed, d, o));
        residents.push({ resident, days });
      }
    }
    return {
      meta: {
        seed: o.seed, days: o.days, residentsPerProfile: o.residentsPerProfile, variant: o.variant,
        ladderVersion: LADDER_VERSION, fatigue: o.fatigue !== false,
      },
      residents,
    };
  });
}

/** Outcome of a round for the fail-run counters. */
export const isFail = (o: RoundOutcome) => o === 'fail';
