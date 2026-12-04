import type { Resident, Traits } from './profiles';
import { fork, logNormalMs, normal, type Rng } from './rng';

export interface PlayerContext {
  /** Day of the run, from 0. */
  day: number;
  /** Credited minutes already played today (tiredness). */
  minutesIntoDay: number;
  /** Fails in a row just before this round (frustration). */
  recentFails: number;
  /** Rounds of this game played before, all days (learning; 0 = first play). */
  roundsPlayed: number;
}

export interface PlayerModel {
  traits: Traits;
  rng: Rng;
  /** Overall form this round: 1 = the profile's usual; higher is better. */
  sharpness: number;
  /** Today's good-or-bad-day factor (part of sharpness). */
  dayFactor: number;
  firstPlay: boolean;
  tapMs(): number;
  reactMs(): number;
  moveMs(): number;
  searchMs(salience: 'bold' | 'medium' | 'subtle'): number;
  /** Chance one list item is still remembered after `heldSeconds`. */
  recallChance(item: number, listLength: number, heldSeconds: number, similar: boolean): number;
  /** True with the first-play confusion chance, on first play only. */
  confused(): boolean;
  chance(p: number): boolean;
}

/** Response-time spread within one resident. */
const WITHIN_SPREAD = 0.25;

/** The same good or bad day whatever stream asks for it. */
function dayFactor(r: Resident, day: number): number {
  if (!r.traits.dayToDaySd) return 1;
  return Math.exp(normal(fork(r.daySeed, `day:${day}`), 0, r.traits.dayToDaySd));
}

export function playerFor(r: Resident, ctx: PlayerContext, rng: Rng): PlayerModel {
  const t = r.traits;
  const day = dayFactor(r, ctx.day);
  const learning = 1 + t.learningGain * (1 - (ctx.roundsPlayed + 1) ** -t.learningRate);
  const fatigue = Math.max(0.5, 1 - t.fatiguePerMin * ctx.minutesIntoDay);
  const frustration = Math.max(0.5, 1 - t.frustrationPerFail * ctx.recentFails);
  const sharpness = Math.max(0.2, day * learning * fatigue * frustration);
  const spread = r.profile.endsWith('Bot') ? 0 : WITHIN_SPREAD;
  const time = (median: number) => logNormalMs(rng, median / sharpness, spread);
  const firstPlay = ctx.roundsPlayed === 0;
  return {
    traits: t,
    rng,
    sharpness,
    dayFactor: day,
    firstPlay,
    tapMs: () => time(t.motorMs),
    reactMs: () => time(t.reactMs),
    moveMs: () => time(t.moveMs),
    searchMs: (s) => time(t.searchMs[s]),
    recallChance(item, listLength, heldSeconds, similar) {
      const span = t.memorySpan * sharpness;
      const load = listLength <= span ? 1 : Math.max(0, 1 - (listLength - span) * 0.15);
      // Past the span, middle items are a little harder (primacy and recency).
      const middle = listLength > span && item > 0 && item < listLength - 1 ? 0.95 : 1;
      const fade = Math.exp(-(t.decayPerSecond / sharpness) * heldSeconds);
      const alike = similar ? 1 - t.similarityConfusion : 1;
      return Math.min(1, Math.max(0, load * middle * fade * alike));
    },
    confused: () => firstPlay && rng() < t.firstPlayConfusion,
    chance: (p) => rng() < p,
  };
}
