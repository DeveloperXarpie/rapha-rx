import type { CategoryStats, GameStats, Metrics } from './metrics';
import { PROFILES, type ProfileId } from './profiles';
import type { CohortResult } from './session';
import { rule as ruleById } from './staircase';
import { TARGETS, type Flag } from './targets';

/**
 * The simulation report (Markdown), its CSVs and a JSON summary. Pure: returns strings;
 * the CLI writes them.
 */

const GAME_NAMES: Record<string, string> = {
  'market-memory': 'Shopping List', 'train-yard': 'Station Master', 'spot-focus': 'Spot Focus',
  'baggage-sort': 'Baggage Sort', 'serve-guests': 'Tiffin Time', 'clear-the-way': 'Free Me',
};
const CATEGORY_NAMES: Record<string, string> = { memory: 'Memory', attention: 'Attention', executive: 'Planning' };
const PROFILE_NAMES: Record<string, string> = { typical: 'Typical', mci: 'MCI', perfectBot: 'Perfect bot', weakBot: 'Weak bot' };
const RULE_TEXT: Record<Flag['rule'], string> = {
  clearOrHold: 'Clears or holds outside the target range',
  freeMeFeltSuccess: 'Too few puzzles solved at all',
  failRuns3Per100: 'Too many runs of three fails',
  sessionsWithClear: 'Sessions without a single clear',
  roundsPerSession: 'Too few rounds in a 10-minute session',
  medianRoundS: 'Rounds too short or too long',
  overrunMedian: 'The last round runs too far past 10 minutes',
  ladderReach: 'Most of the ladder is out of reach in a day',
};

const pct = (x: number | null) => (x === null ? '-' : `${Math.round(x * 100)}%`);
const num = (x: number | null, digits = 1) => (x === null ? '-' : x.toFixed(digits));
const secs = (x: number | null) => (x === null ? '-' : `${Math.round(x)} s`);
const gameName = (id?: string) => (id ? GAME_NAMES[id] ?? id : '');
const where = (f: Flag) => (f.gameId ? gameName(f.gameId) : CATEGORY_NAMES[f.category ?? ''] ?? '');
const flagValue = (f: Flag) => (f.rule === 'medianRoundS' || f.rule === 'overrunMedian' ? secs(f.value)
  : f.rule === 'failRuns3Per100' || f.rule === 'roundsPerSession' ? num(f.value) : pct(f.value));
const flagKey = (f: Flag) => `${f.rule}|${f.profile}|${f.gameId ?? f.category}`;

function table(head: string[], rows: string[][]): string[] {
  return [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`)];
}

export interface Comparison {
  name: string;
  metrics: Metrics;
  flags: Flag[];
}

export function renderReport(m: Metrics, fl: Flag[], meta: CohortResult['meta'], appVersion: string, compare?: Comparison): string {
  const today = new Date().toISOString().slice(0, 10);
  const v = meta.variant;
  const out: string[] = [];
  out.push(`# Resident simulator report: ${v.name}`, '');
  out.push(`**Date**: ${today}`, '**Content Type**: Simulation report', '');
  out.push(`- Variant: \`${v.name}\`: ${ruleById(v.rule).label}; start ${v.startLevel === 'one' ? 'at level 1 each day' : `at yesterday's level minus ${v.startLevelDrop}`}; idle pause ${v.idlePauseMs / 1000} s; session ${v.sessionSeconds / 60} min; ${v.variety === 'stay' ? 'stays in the chosen game' : 'switches game every round'}${Object.keys(v.ladderOverrides).length ? '; ladder overrides' : ''}.`);
  out.push(`- Run: seed ${meta.seed}, ${meta.days} days, ${meta.residentsPerProfile} residents per profile, tiredness ${meta.fatigue ? 'on' : 'off'}. App ${appVersion}, ladder ${meta.ladderVersion}.`);
  out.push('', '> **These numbers are uncalibrated.** The residents are invented (spec section 6): every number that depends on them is a hypothesis for the pilot to test, not a balance decision. A flag marked **structural** comes from the rules and fixed timings: the perfect bot breaks it too.', '');

  out.push('## 1. Flags', '');
  if (!fl.length) out.push('None against the proposed targets.', '');
  else out.push(...table(['What', 'Where', 'Who', 'Value', 'Target', 'Kind'],
    fl.map((f) => [RULE_TEXT[f.rule], where(f), PROFILE_NAMES[f.profile], flagValue(f), f.target, f.kind])), '');

  out.push('## 2. How a session feels', '');
  out.push('Per 10-minute category session. Ends on a clear: the last round before the score card. Drops: visible level drops.', '');
  const cats = [...m.categories].sort((a, b) => a.category.localeCompare(b.category) || a.profile.localeCompare(b.profile));
  out.push(...table(
    ['Category', 'Who', 'Sessions', 'Rounds', 'Overrun', 'First round clear', 'First clear at', 'Ends on a clear', 'Longest fail run', 'Drops', 'With a clear', 'Left a game', 'Stopped'],
    cats.map((c: CategoryStats) => [CATEGORY_NAMES[c.category], PROFILE_NAMES[c.profile], String(c.sessions), num(c.roundsPerSessionMedian),
      secs(c.overrunMedianS), pct(c.firstRoundClearShare), secs(c.timeToFirstClearMedianS), pct(c.endsOnClearShare),
      num(c.longestFailRunMedian), num(c.dropsPerSession), pct(c.sessionsWithClearShare), num(c.leavesPerSession, 2), pct(c.quitShare)]),
  ), '');
  out.push('Clear share by round position (1, 2, 3, 4, 5+):', '');
  out.push(...table(['Category', 'Who', '1', '2', '3', '4', '5+'],
    cats.map((c) => [CATEGORY_NAMES[c.category], PROFILE_NAMES[c.profile], ...c.clearByPosition.map(pct)])), '');

  out.push('## 3. Games', '');
  out.push('Felt success: Free Me counts a puzzle solved with a hint or restart; other games count clears and holds. Peak: median of each day\'s highest level.', '');
  const games = [...m.games].sort((a, b) => a.gameId.localeCompare(b.gameId) || a.profile.localeCompare(b.profile));
  out.push(...table(
    ['Game', 'Who', 'Rounds', 'Clear', 'Clear or hold', 'Felt success', 'Near miss', 'Gave up', 'Stopped at cap', 'Median round', 'p90 round', '3-fail runs /100', 'Idle', 'Peak level', 'Ladder reached', 'New best days'],
    games.map((g: GameStats) => [gameName(g.gameId), PROFILE_NAMES[g.profile], String(g.rounds), pct(g.clearRate), pct(g.clearOrHoldRate),
      pct(g.feltSuccessRate), pct(g.nearMissRate), pct(g.gaveUpRate), pct(g.timedOutRate), secs(g.medianRoundS), secs(g.p90RoundS),
      num(g.failRuns3Per100), pct(g.idleShare), num(g.peakLevelMedian), pct(g.ladderShare), pct(g.newBestShare)]),
  ), '');

  out.push('## 4. Clear / hold / fail by level', '');
  for (const gameId of [...new Set(games.map((g) => g.gameId))]) {
    const rows = games.filter((g) => g.gameId === gameId && g.profile !== 'perfectBot' && g.profile !== 'weakBot');
    const levels = [...new Set(rows.flatMap((g) => g.byLevel.map((l) => l.level)))].sort((a, b) => a - b);
    out.push(`### ${gameName(gameId)}`, '');
    out.push(...table(['Level', ...rows.map((g) => PROFILE_NAMES[g.profile])], levels.map((level) => [String(level), ...rows.map((g) => {
      const l = g.byLevel.find((x) => x.level === level);
      return l ? `${pct(l.clear / l.rounds)} / ${pct(l.hold / l.rounds)} / ${pct(l.fail / l.rounds)} (${l.rounds}, ${secs(l.medianRoundS)})` : '-';
    })])), '');
  }

  out.push('## 5. Sample sessions', '');
  out.push('One resident per profile, each category session in order: C clear, H hold, F fail, T second trip, X stopped at the cap.', '');
  for (const s of m.strips) {
    out.push(`- **${PROFILE_NAMES[s.profile]}** (${s.residentId}):`);
    s.strips.slice(0, 6).forEach((strip, i) => out.push(`  - day ${Math.floor(i / 3) + 1}, session ${(i % 3) + 1}: \`${strip || '-'}\``));
  }
  out.push('');

  if (compare) {
    out.push(`## 6. Compared with \`${compare.name}\``, '');
    const now = new Set(fl.map(flagKey));
    const before = new Set(compare.flags.map(flagKey));
    const cleared = compare.flags.filter((f) => !now.has(flagKey(f)));
    const appeared = fl.filter((f) => !before.has(flagKey(f)));
    out.push(`**Cleared** (${cleared.length}): ${cleared.map((f) => `${RULE_TEXT[f.rule]}, ${where(f)}, ${PROFILE_NAMES[f.profile]}`).join('; ') || 'none'}.`, '');
    out.push(`**New** (${appeared.length}): ${appeared.map((f) => `${RULE_TEXT[f.rule]}, ${where(f)}, ${PROFILE_NAMES[f.profile]}`).join('; ') || 'none'}.`, '');
    out.push(...table(['Category', 'Who', 'Ends on a clear', 'First clear at', 'Longest fail run', 'Rounds'], cats.map((c) => {
      const b = compare.metrics.categories.find((x) => x.category === c.category && x.profile === c.profile);
      const pair = (a: string, z: string) => `${z} -> ${a}`;
      return [CATEGORY_NAMES[c.category], PROFILE_NAMES[c.profile],
        pair(pct(c.endsOnClearShare), pct(b?.endsOnClearShare ?? null)),
        pair(secs(c.timeToFirstClearMedianS), secs(b?.timeToFirstClearMedianS ?? null)),
        pair(num(c.longestFailRunMedian), num(b?.longestFailRunMedian ?? null)),
        pair(num(c.roundsPerSessionMedian), num(b?.roundsPerSessionMedian ?? null))];
    })), '');
  }

  out.push('## Assumptions', '');
  out.push('Resident profiles (medians; every value an assumption, `src/lib/sim/profiles.ts`). Targets are proposals for the owner (`src/lib/sim/targets.ts`).', '');
  const shown: ProfileId[] = ['typical', 'mci'];
  const t = (p: ProfileId) => PROFILES[p].traits;
  out.push(...table(['Trait', ...shown.map((p) => PROFILE_NAMES[p])], [
    ['Tap', ...shown.map((p) => `${t(p).motorMs} ms`)],
    ['Notice', ...shown.map((p) => `${t(p).reactMs} ms`)],
    ['Memory span', ...shown.map((p) => String(t(p).memorySpan))],
    ['Look-alike confusion', ...shown.map((p) => pct(t(p).similarityConfusion))],
    ['Planning skill', ...shown.map((p) => pct(t(p).planningSkill))],
    ['Give-up patience', ...shown.map((p) => `${t(p).persistenceS} s`)],
    ['Pauses per minute', ...shown.map((p) => String(t(p).idleChancePerMin))],
    ['Share of cohort', ...shown.map((p) => pct(PROFILES[p].share))],
  ]), '');
  out.push(`Targets: clears or holds ${TARGETS.clearOrHold.join('-')}; Free Me solved >= ${TARGETS.freeMeFeltSuccessMin}; 3-fail runs per 100 <= ${TARGETS.failRuns3Per100Max.default} (Baggage Sort ${TARGETS.failRuns3Per100Max['baggage-sort']}); sessions with a clear >= ${TARGETS.sessionsWithClearMin}; rounds per session >= ${TARGETS.roundsPerSessionMin}; median round ${TARGETS.medianRoundS.join('-')} s; overrun <= ${TARGETS.overrunMedianMaxS} s.`, '');
  return out.join('\n');
}

const csvCell = (x: unknown) => (typeof x === 'string' && /[",\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : String(x));

export function toCsv(c: CohortResult): { rounds: string; sessions: string } {
  const rounds = [['resident', 'profile', 'day', 'category', 'index', 'game', 'level', 'levelAfter', 'outcome', 'boardSeconds', 'idleSeconds', 'creditedSoFar', 'nearMiss', 'gaveUp', 'timedOut', 'secondTrip'].join(',')];
  const sessions = [['resident', 'profile', 'day', 'category', 'rounds', 'creditedSeconds', 'wallSeconds', 'overrunSeconds', 'completed', 'leaves', 'quit'].join(',')];
  for (const { resident, days } of c.residents) {
    for (const d of days) {
      for (const k of d.categories) {
        sessions.push([resident.id, resident.profile, d.day, k.category, k.rounds.length, k.creditedSeconds.toFixed(1),
          k.wallSeconds.toFixed(1), k.overrunSeconds.toFixed(1), k.completed, k.leaves, k.quit].map(csvCell).join(','));
        for (const r of k.rounds) {
          rounds.push([resident.id, resident.profile, d.day, k.category, r.index, r.gameId, r.level, r.levelAfter, r.outcome,
            r.boardSeconds.toFixed(1), r.idleSeconds.toFixed(1), r.creditedSoFar.toFixed(1), r.nearMiss, r.gaveUp, r.timedOut,
            r.secondTrip].map(csvCell).join(','));
        }
      }
    }
  }
  return { rounds: `${rounds.join('\n')}\n`, sessions: `${sessions.join('\n')}\n` };
}

export function toSummaryJson(m: Metrics, fl: Flag[]): string {
  // Per-level rows stay in the report and rounds.csv; the summary keeps the headline numbers.
  const games = m.games.map((g) => ({ ...g, byLevel: undefined }));
  return `${JSON.stringify({ flags: fl, games, categories: m.categories }, null, 2)}\n`;
}

/**
 * The sim's predictions for the pilot's first day (spec 0.7), with blank columns to fill
 * from the pilot: rounds of each game per session, the round of the first fail, round
 * time and the highest level reached.
 */
export function renderPredictions(c: CohortResult, appVersion: string): string {
  const today = new Date().toISOString().slice(0, 10);
  const out: string[] = [];
  out.push('# Pilot predictions: day 1', '');
  out.push(`**Date**: ${today}`, '**Content Type**: Predictions (resident simulator, for the pilot to test)', '');
  out.push(`From the \`${c.meta.variant.name}\` run (seed ${c.meta.seed}, ${c.meta.residentsPerProfile} residents per profile, app ${appVersion}, ladder ${c.meta.ladderVersion}).`);
  out.push('The residents are invented, so these are hypotheses. Fill the pilot columns from the round data and the staff notes; where they disagree, the sim is wrong, and its profiles get calibrated (round time, give-up time, a difficulty offset for levels 1-5).', '');
  const rows: string[][] = [];
  for (const gameId of Object.keys(GAME_NAMES)) {
    for (const profile of ['typical', 'mci'] as ProfileId[]) {
      const sessions = c.residents.filter((x) => x.resident.profile === profile)
        .map((x) => x.days[0]?.categories.flatMap((k) => k.rounds).filter((r) => r.gameId === gameId && !r.secondTrip) ?? [])
        .filter((rs) => rs.length);
      if (!sessions.length) continue;
      const median = (xs: number[]) => {
        if (!xs.length) return null;
        const s = [...xs].sort((a, b) => a - b);
        const m = Math.floor(s.length / 2);
        return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
      };
      const firstFail = sessions.map((rs) => rs.findIndex((r) => r.outcome === 'fail')).filter((i) => i >= 0).map((i) => i + 1);
      rows.push([gameName(gameId), PROFILE_NAMES[profile], String(sessions.length),
        num(median(sessions.map((rs) => rs.length))),
        firstFail.length ? `${num(median(firstFail))} (${pct(firstFail.length / sessions.length)} of sessions)` : 'none',
        secs(median(sessions.flat().map((r) => r.boardSeconds))),
        num(median(sessions.map((rs) => Math.max(rs[0].level, ...rs.map((r) => r.levelAfter))))),
        '', '', '', '']);
    }
  }
  out.push(...table(['Game', 'Who', 'Sim sessions', 'Rounds', 'First fail at round', 'Round time', 'Highest level',
    'Pilot rounds', 'Pilot first fail', 'Pilot round time', 'Pilot highest level'], rows), '');
  return out.join('\n');
}
