import { aggregate } from './metrics';
import type { Traits } from './profiles';
import { runCohort, type CohortOptions } from './session';
import { flags, type Flag } from './targets';

/**
 * Which flags depend on which invented trait (spec 0.6): each trait scaled down and up by
 * `delta`, every other setting the same (same seed, same residents), and the flags that
 * appear or clear against the unscaled run. A flag that flips under a 30% change rests on
 * that assumption; one that never flips is robust to it.
 */
export interface SensitivityRow {
  trait: keyof Traits;
  factor: number;
  appeared: Flag[];
  cleared: Flag[];
}

const key = (f: Flag) => `${f.rule}|${f.profile}|${f.gameId ?? f.category}`;

export const SWEPT_TRAITS: (keyof Traits)[] = [
  'motorMs', 'reactMs', 'searchMs', 'memorySpan', 'decayPerSecond', 'similarityConfusion', 'planningSkill',
  'persistenceS', 'studyMsPerItem', 'idleChancePerMin',
];

export function sensitivity(base: CohortOptions, traits: (keyof Traits)[] = SWEPT_TRAITS, delta = 0.3): SensitivityRow[] {
  const baseFlags = flags(aggregate(runCohort(base)));
  const baseKeys = new Set(baseFlags.map(key));
  const rows: SensitivityRow[] = [];
  for (const trait of traits) {
    for (const factor of [1 - delta, 1 + delta]) {
      const f = flags(aggregate(runCohort({ ...base, traitScale: { [trait]: factor } })));
      const keys = new Set(f.map(key));
      rows.push({
        trait,
        factor: Math.round(factor * 100) / 100,
        appeared: f.filter((x) => !baseKeys.has(key(x))),
        cleared: baseFlags.filter((x) => !keys.has(key(x))),
      });
    }
  }
  return rows;
}
