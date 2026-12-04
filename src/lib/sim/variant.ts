import { isLadderGame, ladderLength, ladderParams } from '../ladders';
import { IDLE_PAUSE_MS } from '../idleClock';
import { CATEGORY_SESSION_SECONDS } from '../sessionLedger';
import { RULES, type RuleId } from './staircase';

/**
 * A variant is a "what if" the simulator plays instead of today's app: data, never a code
 * change in the app. The baseline reads today's values from the app's own modules.
 */
export interface Variant {
  name: string;
  /** Ladder movement rule (staircase.ts); 'baseline' is the app's. */
  rule: RuleId;
  /** 'one': level 1 every day (the app). 'yesterdayMinus': yesterday's last level minus `startLevelDrop`. */
  startLevel: 'one' | 'yesterdayMinus';
  startLevelDrop: number;
  idlePauseMs: number;
  sessionSeconds: number;
  /** 'stay': the next round is in the same game (the app); 'alternate': switch each round. */
  variety: 'stay' | 'alternate';
  /** gameId -> level -> parameters replacing that ladder row's. */
  ladderOverrides: Record<string, Record<number, Record<string, unknown>>>;
}

export const BASELINE: Variant = {
  name: 'baseline',
  rule: 'baseline',
  startLevel: 'one',
  startLevelDrop: 0,
  idlePauseMs: IDLE_PAUSE_MS,
  sessionSeconds: CATEGORY_SESSION_SECONDS,
  variety: 'stay',
  ladderOverrides: {},
};

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

export function loadVariant(raw: unknown): Variant {
  if (!isObj(raw) || typeof raw.name !== 'string' || !raw.name) throw new Error('variant: name is required');
  for (const key of Object.keys(raw)) {
    if (!(key in BASELINE)) throw new Error(`variant ${raw.name}: ${key} is not a variant setting`);
  }
  const v: Variant = { ...BASELINE, ladderOverrides: {}, ...raw } as Variant;
  for (const key of ['startLevelDrop', 'idlePauseMs', 'sessionSeconds'] as const) {
    if (typeof v[key] !== 'number' || !Number.isFinite(v[key])) throw new Error(`variant ${v.name}: ${key} must be a number`);
  }
  if (!RULES.some((r) => r.id === v.rule)) throw new Error(`variant ${v.name}: rule "${String(v.rule)}" is unknown`);
  if (v.startLevel !== 'one' && v.startLevel !== 'yesterdayMinus') throw new Error(`variant ${v.name}: startLevel`);
  if (!Number.isInteger(v.startLevelDrop) || v.startLevelDrop < 0) throw new Error(`variant ${v.name}: startLevelDrop`);
  if (!(v.idlePauseMs > 0)) throw new Error(`variant ${v.name}: idlePauseMs`);
  if (!(v.sessionSeconds > 0)) throw new Error(`variant ${v.name}: sessionSeconds`);
  if (v.variety !== 'stay' && v.variety !== 'alternate') throw new Error(`variant ${v.name}: variety`);
  if (!isObj(v.ladderOverrides)) throw new Error(`variant ${v.name}: ladderOverrides`);
  for (const [gameId, levels] of Object.entries(v.ladderOverrides)) {
    const at = `ladderOverrides.${gameId}`;
    if (!isLadderGame(gameId) || !isObj(levels)) throw new Error(`variant ${v.name}: ${at} is not a ladder game`);
    for (const [level, params] of Object.entries(levels)) {
      const n = Number(level);
      if (!Number.isInteger(n) || n < 1 || n > ladderLength(gameId)) {
        throw new Error(`variant ${v.name}: ${gameId}.${level} is outside the ladder`);
      }
      const known = ladderParams(gameId, n) as Record<string, unknown>;
      if (!isObj(params)) throw new Error(`variant ${v.name}: ${gameId}.${level} must be an object`);
      for (const [key, value] of Object.entries(params)) {
        const at2 = `${gameId}.${level}.${key}`;
        if (!(key in known)) throw new Error(`variant ${v.name}: ${at2} is not a ladder parameter`);
        if (typeof value !== typeof known[key]) throw new Error(`variant ${v.name}: ${at2} must be a ${typeof known[key]}`);
        if (typeof value === 'number' && (!Number.isFinite(value) || value < 0)) {
          throw new Error(`variant ${v.name}: ${at2} must be a number 0 or more`);
        }
      }
    }
  }
  return v;
}

/** The ladder row for a level, with the variant's override merged in. */
export function paramsFor(gameId: string, level: number, v: Variant): unknown {
  const row = ladderParams(gameId, level) as Record<string, unknown>;
  const over = v.ladderOverrides[gameId]?.[level];
  return over ? { ...row, ...over } : row;
}
