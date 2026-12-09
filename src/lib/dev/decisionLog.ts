/*
 * The dev decision panel's data (docs/superpowers/specs/2026-12-09-dev-decision-panel-design.md).
 *
 * The rule-making code writes one line per decision here; DecisionPanel shows it. Nothing
 * happens unless DecisionPanel turned the log on (dev mode: `npm run dev` or a test
 * profile), so a resident's build pays one boolean check per call. Writing never throws
 * and never waits, so it cannot change or delay a decision.
 */

export type DecisionKind = 'clock' | 'round' | 'ladder' | 'score' | 'category' | 'help' | 'day' | 'summary';

export interface Decision {
  at: number;
  kind: DecisionKind;
  text: string;
}

/** What the panel's top strip shows, kept current by GameShell. */
export interface LiveState {
  category?: string;
  seconds?: number;
  target?: number;
  clock?: string;
  game?: string;
  level?: string;
  failStreak?: number;
}

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export const DECISION_LOG_KEY = 'rapha-dev-decisions';
export const MAX_DECISIONS = 200;

let enabled = false;
/*
 * Until main.tsx says whether dev mode is on, lines are held here: the saved session is
 * restored (and a day change found) when the store loads, before anything can decide.
 */
let decided = false;
let early: Decision[] = [];
const MAX_EARLY = 20;
let storage: Store | null = null;
let decisions: Decision[] = [];
let live: LiveState = {};
const decisionListeners = new Set<() => void>();
const liveListeners = new Set<() => void>();

function browserStorage(): Store | null {
  try { return typeof sessionStorage !== 'undefined' ? sessionStorage : null; } catch { return null; }
}

/** Turns the log on (loading the saved entries) or off (forgetting the live state). */
export function setDecisionLogEnabled(on: boolean, store: Store | null = browserStorage()): void {
  enabled = on;
  storage = on ? store : null;
  const held = decided ? [] : early;
  decided = true;
  early = [];
  if (!on) {
    decisions = [];
    live = {};
    return;
  }
  try {
    const raw = storage?.getItem(DECISION_LOG_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    decisions = Array.isArray(parsed) ? (parsed as Decision[]).slice(0, MAX_DECISIONS) : [];
  } catch {
    decisions = [];
  }
  if (held.length > 0) {
    decisions = [...held, ...decisions].slice(0, MAX_DECISIONS);
    try { storage?.setItem(DECISION_LOG_KEY, JSON.stringify(decisions)); } catch { /* only the trail */ }
  }
  decisionListeners.forEach((f) => f());
}

export function isDecisionLogEnabled(): boolean {
  return enabled;
}

export function logDecision(kind: DecisionKind, text: string, now: number = Date.now()): void {
  if (!enabled) {
    if (!decided) early = [{ at: now, kind, text }, ...early].slice(0, MAX_EARLY);
    return;
  }
  decisions = [{ at: now, kind, text }, ...decisions].slice(0, MAX_DECISIONS);
  try { storage?.setItem(DECISION_LOG_KEY, JSON.stringify(decisions)); } catch { /* a full store only costs the trail */ }
  decisionListeners.forEach((f) => f());
}

/** Newest first. The same array until the log changes, for useSyncExternalStore. */
export function getDecisions(): Decision[] {
  return decisions;
}

export function clearDecisions(): void {
  decisions = [];
  try { storage?.removeItem(DECISION_LOG_KEY); } catch { /* nothing to keep */ }
  decisionListeners.forEach((f) => f());
}

export function subscribeDecisions(fn: () => void): () => void {
  decisionListeners.add(fn);
  return () => { decisionListeners.delete(fn); };
}

const two = (n: number) => String(n).padStart(2, '0');

/** One line per entry, in the order given: `HH:MM:SS kind: text`. */
export function decisionsAsText(list: Decision[]): string {
  return list.map((d) => {
    const t = new Date(d.at);
    return `${two(t.getHours())}:${two(t.getMinutes())}:${two(t.getSeconds())} ${d.kind}: ${d.text}`;
  }).join('\n');
}

/** Merges into the live state; listeners hear only a real change. */
export function setLive(patch: Partial<LiveState>): void {
  if (!enabled) return;
  const changed = (Object.keys(patch) as (keyof LiveState)[]).some((k) => live[k] !== patch[k]);
  if (!changed) return;
  live = { ...live, ...patch };
  liveListeners.forEach((f) => f());
}

export function getLive(): LiveState {
  return live;
}

export function subscribeLive(fn: () => void): () => void {
  liveListeners.add(fn);
  return () => { liveListeners.delete(fn); };
}
