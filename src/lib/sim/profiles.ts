import type { Rng } from './rng';
import { normal } from './rng';

/**
 * Who the simulated residents are. Every number here is an ASSUMPTION (spec section 6):
 * the owner gave no population data, so these are informed guesses from general ageing
 * research, for comparing variants with each other, not clinical claims. The pilot
 * calibrates round time, give-up time and a difficulty offset (spec section 0.7).
 * Sharp and Frail profiles are deferred (spec section 0.8).
 */
export type ProfileId = 'typical' | 'mci' | 'perfectBot' | 'weakBot';

export interface Traits {
  /** Time for one deliberate tap or grab. */
  motorMs: number;
  /** Where a drag lands, spread in board pixels. */
  dragErrorPx: number;
  /** Chance a drag is let go before the target (Baggage Sort). */
  earlyDropChance: number;
  /** Time to notice one difference, by how visible it is (Spot Focus). */
  searchMs: { bold: number; medium: number; subtle: number };
  /** Wrong taps per second of searching. */
  falseTapRate: number;
  /** Items held reliably. */
  memorySpan: number;
  /** Memory fading per second held. */
  decayPerSecond: number;
  /** Chance a look-alike is taken for the target. */
  similarityConfusion: number;
  /** Chance of seeing the right move in a sliding puzzle (Free Me). */
  planningSkill: number;
  /** Time to choose and make one puzzle move. */
  moveMs: number;
  /** Things watched at once (Tiffin Time). */
  multitaskSlots: number;
  /** Time to notice something that needs a response. */
  reactMs: number;
  /** Study time per list item before READY. */
  studyMsPerItem: number;
  /** Seconds of no progress before giving up, taking a hint or starting over. */
  persistenceS: number;
  /** Fraction slower per minute into the day. */
  fatiguePerMin: number;
  /** Chance per minute of pausing (chat, distraction). */
  idleChancePerMin: number;
  idleLengthS: number;
  /** Fraction worse per recent fail. */
  frustrationPerFail: number;
  /** Chance per round, after two fails in a row, of leaving the board. */
  leaveChanceAfterFails: number;
  /** Chance staff step in and help when the resident is stuck. */
  staffHelpChance: number;
  /** Chance per round, on first play of a game, of misreading its rules. */
  firstPlayConfusion: number;
  /** Day-to-day spread in how sharp the resident is (sleep, medication). */
  dayToDaySd: number;
  /** Best-case improvement from practice in one game (0.25 = 25% better). */
  learningGain: number;
  /** How quickly practice pays (power-law exponent): higher is faster early learning. */
  learningRate: number;
}

interface Profile {
  label: string;
  /** Share of a default cohort. Bots are bounds, not residents. */
  share: number;
  traits: Traits;
  /** Spread between residents of this profile (log scale for times); 0 for bots. */
  spread: number;
}

export const PROFILES: Record<ProfileId, Profile> = {
  typical: {
    label: 'Typical (age-related slowing)',
    share: 0.55, // assumption
    spread: 0.15, // assumption
    traits: {
      motorMs: 1200, // assumption: older adults on a tablet, 0.8-2.5 s range
      dragErrorPx: 25, // assumption
      earlyDropChance: 0.03, // assumption
      searchMs: { bold: 900, medium: 2200, subtle: 5000 }, // assumption
      falseTapRate: 0.02, // assumption
      memorySpan: 5, // assumption: forward span of healthy older adults
      decayPerSecond: 0.012, // assumption
      similarityConfusion: 0.12, // assumption
      planningSkill: 0.7, // assumption
      moveMs: 3500, // assumption
      multitaskSlots: 2, // assumption
      reactMs: 1500, // assumption
      studyMsPerItem: 1800, // assumption
      persistenceS: 90, // assumption
      fatiguePerMin: 0.004, // assumption: about 10% slower by minute 25
      idleChancePerMin: 0.1, // assumption
      idleLengthS: 40, // assumption
      frustrationPerFail: 0.04, // assumption
      leaveChanceAfterFails: 0.05, // assumption
      staffHelpChance: 0.3, // assumption
      firstPlayConfusion: 0.3, // assumption
      dayToDaySd: 0.07, // assumption
      learningGain: 0.25, // assumption
      learningRate: 0.5, // assumption
    },
  },
  mci: {
    label: 'MCI (mild cognitive impairment)',
    share: 0.45, // assumption
    spread: 0.2, // assumption
    traits: {
      motorMs: 1700, // assumption
      dragErrorPx: 40, // assumption
      earlyDropChance: 0.07, // assumption
      searchMs: { bold: 1600, medium: 4000, subtle: 9000 }, // assumption: about x1.8 Typical
      falseTapRate: 0.04, // assumption
      memorySpan: 4, // assumption
      decayPerSecond: 0.03, // assumption
      similarityConfusion: 0.25, // assumption
      planningSkill: 0.45, // assumption
      moveMs: 5500, // assumption
      multitaskSlots: 1, // assumption
      reactMs: 2500, // assumption
      studyMsPerItem: 2600, // assumption
      persistenceS: 75, // assumption
      fatiguePerMin: 0.008, // assumption
      idleChancePerMin: 0.2, // assumption
      idleLengthS: 45, // assumption
      frustrationPerFail: 0.07, // assumption
      leaveChanceAfterFails: 0.1, // assumption
      staffHelpChance: 0.4, // assumption
      firstPlayConfusion: 0.5, // assumption
      dayToDaySd: 0.14, // assumption: MCI days vary more
      learningGain: 0.2, // assumption
      learningRate: 0.4, // assumption
    },
  },
  perfectBot: {
    label: 'Perfect bot (upper bound)',
    share: 0,
    spread: 0,
    traits: {
      motorMs: 1, dragErrorPx: 0, earlyDropChance: 0, searchMs: { bold: 1, medium: 1, subtle: 1 },
      falseTapRate: 0, memorySpan: 99, decayPerSecond: 0, similarityConfusion: 0, planningSkill: 1,
      moveMs: 1, multitaskSlots: 99, reactMs: 1, studyMsPerItem: 1, persistenceS: 1e9,
      fatiguePerMin: 0, idleChancePerMin: 0, idleLengthS: 0, frustrationPerFail: 0,
      leaveChanceAfterFails: 0, staffHelpChance: 0, firstPlayConfusion: 0, dayToDaySd: 0,
      learningGain: 0, learningRate: 0,
    },
  },
  weakBot: {
    label: 'Weak bot (lower bound)',
    share: 0,
    spread: 0,
    traits: {
      motorMs: 3000, dragErrorPx: 120, earlyDropChance: 0.3, searchMs: { bold: 8000, medium: 20000, subtle: 40000 },
      falseTapRate: 0.15, memorySpan: 2, decayPerSecond: 0.1, similarityConfusion: 0.6, planningSkill: 0.1,
      moveMs: 9000, multitaskSlots: 1, reactMs: 5000, studyMsPerItem: 4000, persistenceS: 60,
      fatiguePerMin: 0, idleChancePerMin: 0, idleLengthS: 0, frustrationPerFail: 0,
      leaveChanceAfterFails: 0, staffHelpChance: 0, firstPlayConfusion: 0, dayToDaySd: 0,
      learningGain: 0, learningRate: 0,
    },
  },
};

export interface Resident {
  id: string;
  profile: ProfileId;
  traits: Traits;
  /** Drawn from the run's seed: picks this resident's good and bad days. */
  daySeed: number;
}

const PROBABILITIES: (keyof Traits)[] = [
  'earlyDropChance', 'similarityConfusion', 'planningSkill', 'leaveChanceAfterFails', 'staffHelpChance',
  'firstPlayConfusion',
];

/** One resident: each trait jittered around the profile's value. */
export function sampleResident(profile: ProfileId, rng: Rng, id: string): Resident {
  const p = PROFILES[profile];
  const jitter = (v: number) => (p.spread ? v * Math.exp(normal(rng, 0, p.spread)) : v);
  const t = p.traits;
  const traits: Traits = { ...t, searchMs: { ...t.searchMs } };
  for (const key of Object.keys(t) as (keyof Traits)[]) {
    if (key === 'searchMs') continue;
    (traits[key] as number) = jitter(t[key] as number);
  }
  const s = jitter(1);
  traits.searchMs = { bold: t.searchMs.bold * s, medium: t.searchMs.medium * s, subtle: t.searchMs.subtle * s };
  if (p.spread) traits.memorySpan = Math.max(2, t.memorySpan + normal(rng, 0, 0.7));
  traits.multitaskSlots = Math.max(1, Math.round(traits.multitaskSlots));
  for (const key of PROBABILITIES) (traits[key] as number) = Math.min(1, Math.max(0, traits[key] as number));
  return { id, profile, traits, daySeed: Math.floor(rng() * 2 ** 32) };
}
