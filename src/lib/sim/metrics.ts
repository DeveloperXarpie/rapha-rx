import { ladderLength } from '../ladders';
import type { GameCategory } from '../../styles/tokens';
import type { ProfileId } from './profiles';
import type { CohortResult, SimRoundRecord } from './session';

/**
 * Turns a cohort run into the numbers the report shows (spec 0.3): per game and profile,
 * per category session and profile, and sample strips of how sessions went. Rounds the
 * sim stopped at its cap are left out of every rate and counted apart; second-trip rounds
 * (always a hold) are left out of the game's rates.
 */

export interface LevelStats {
  level: number;
  rounds: number;
  clear: number;
  hold: number;
  fail: number;
  medianRoundS: number | null;
}

export interface GameStats {
  gameId: string;
  profile: ProfileId;
  rounds: number;
  clearRate: number | null;
  clearOrHoldRate: number | null;
  /** Free Me: solved at all (a hint or restart included); other games: clear or hold. */
  feltSuccessRate: number | null;
  nearMissRate: number | null;
  gaveUpRate: number | null;
  timedOutRate: number | null;
  idleShare: number | null;
  medianRoundS: number | null;
  p90RoundS: number | null;
  failRuns3Per100: number | null;
  /** Median of each day's highest level. */
  peakLevelMedian: number | null;
  /** Share of days, after a resident's first, that beat their best day so far. */
  newBestShare: number | null;
  /** Highest level ever reached / ladder length. */
  ladderShare: number | null;
  byLevel: LevelStats[];
}

export interface CategoryStats {
  category: GameCategory;
  profile: ProfileId;
  sessions: number;
  completedShare: number | null;
  roundsPerSessionMedian: number | null;
  overrunMedianS: number | null;
  firstRoundClearShare: number | null;
  /** Credited seconds into the session when the first clear came. */
  timeToFirstClearMedianS: number | null;
  endsOnClearShare: number | null;
  longestFailRunMedian: number | null;
  failsPerSession: number | null;
  dropsPerSession: number | null;
  sessionsWithClearShare: number | null;
  leavesPerSession: number | null;
  quitShare: number | null;
  /** Clear share at round positions 1, 2, 3, 4 and 5 or later. */
  clearByPosition: (number | null)[];
}

export interface Metrics {
  games: GameStats[];
  categories: CategoryStats[];
  /** One resident per profile: each session as C(lear) H(old) F(ail) T(rip) X(stopped). */
  strips: { profile: ProfileId; residentId: string; strips: string[] }[];
}

export function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function quantile(xs: number[], q: number): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
}

const share = (part: number, whole: number) => (whole > 0 ? part / whole : null);
const LETTER = { clear: 'C', hold: 'H', fail: 'F' } as const;
const letter = (r: SimRoundRecord) => (r.timedOut ? 'X' : r.secondTrip ? 'T' : LETTER[r.outcome]);

function longestRun(rounds: SimRoundRecord[]): number {
  let best = 0, run = 0;
  for (const r of rounds) { run = r.outcome === 'fail' && !r.timedOut ? run + 1 : 0; best = Math.max(best, run); }
  return best;
}

export function aggregate(c: CohortResult): Metrics {
  const profiles = [...new Set(c.residents.map((x) => x.resident.profile))];
  const gameIds = [...new Set(c.residents.flatMap((x) => x.days.flatMap((d) => d.categories.flatMap((k) => k.rounds.map((r) => r.gameId)))))];

  const games: GameStats[] = [];
  for (const profile of profiles) {
    const people = c.residents.filter((x) => x.resident.profile === profile);
    for (const gameId of gameIds) {
      const all: SimRoundRecord[] = [];
      const peaks: number[] = [];
      let runs3 = 0, newBest = 0, laterDays = 0, highest = 0;
      for (const person of people) {
        let best = -Infinity;
        for (const day of person.days) {
          const rs = day.categories.flatMap((k) => k.rounds).filter((r) => r.gameId === gameId && !r.secondTrip);
          if (!rs.length) continue;
          all.push(...rs);
          const peak = Math.max(rs[0].level, ...rs.map((r) => r.levelAfter));
          peaks.push(peak);
          highest = Math.max(highest, peak);
          if (best > -Infinity) { laterDays++; if (peak > best) newBest++; }
          best = Math.max(best, peak);
          let run = 0;
          for (const r of rs.filter((x) => !x.timedOut)) {
            run = r.outcome === 'fail' ? run + 1 : 0;
            if (run === 3) runs3++;
          }
        }
      }
      if (!all.length) continue;
      const done = all.filter((r) => !r.timedOut);
      const n = done.length;
      const count = (f: (r: SimRoundRecord) => boolean) => done.filter(f).length;
      const levels = [...new Set(done.map((r) => r.level))].sort((a, b) => a - b);
      const board = all.reduce((s, r) => s + r.boardSeconds, 0);
      games.push({
        gameId, profile, rounds: n,
        clearRate: share(count((r) => r.outcome === 'clear'), n),
        clearOrHoldRate: share(count((r) => r.outcome !== 'fail'), n),
        feltSuccessRate: share(count((r) => (gameId === 'clear-the-way' ? !r.gaveUp : r.outcome !== 'fail')), n),
        nearMissRate: share(count((r) => r.nearMiss), n),
        gaveUpRate: share(count((r) => r.gaveUp), n),
        timedOutRate: share(all.length - n, all.length),
        idleShare: share(all.reduce((s, r) => s + r.idleSeconds, 0), board),
        medianRoundS: median(done.map((r) => r.boardSeconds)),
        p90RoundS: quantile(done.map((r) => r.boardSeconds), 0.9),
        failRuns3Per100: n ? (runs3 / n) * 100 : null,
        peakLevelMedian: median(peaks),
        newBestShare: share(newBest, laterDays),
        ladderShare: share(highest, ladderLength(gameId)),
        byLevel: levels.map((level) => {
          const at = done.filter((r) => r.level === level);
          return {
            level, rounds: at.length,
            clear: at.filter((r) => r.outcome === 'clear').length,
            hold: at.filter((r) => r.outcome === 'hold').length,
            fail: at.filter((r) => r.outcome === 'fail').length,
            medianRoundS: median(at.map((r) => r.boardSeconds)),
          };
        }),
      });
    }
  }

  const categories: CategoryStats[] = [];
  for (const profile of profiles) {
    const sessions = c.residents.filter((x) => x.resident.profile === profile)
      .flatMap((x) => x.days.flatMap((d) => d.categories)).filter((k) => k.rounds.length);
    for (const category of [...new Set(sessions.map((k) => k.category))]) {
      const ks = sessions.filter((k) => k.category === category);
      const main = (k: (typeof ks)[0]) => k.rounds.filter((r) => !r.secondTrip && !r.timedOut);
      const firstClear = ks.map((k) => main(k).find((r) => r.outcome === 'clear')).filter((r): r is SimRoundRecord => !!r);
      const position = (i: number) => {
        const at = ks.flatMap((k) => main(k).filter((r) => (i < 4 ? r.index === i + 1 : r.index >= 5)));
        return share(at.filter((r) => r.outcome === 'clear').length, at.length);
      };
      categories.push({
        category, profile, sessions: ks.length,
        completedShare: share(ks.filter((k) => k.completed).length, ks.length),
        roundsPerSessionMedian: median(ks.map((k) => k.rounds.length)),
        overrunMedianS: median(ks.filter((k) => k.completed).map((k) => k.overrunSeconds)),
        firstRoundClearShare: share(ks.filter((k) => main(k)[0]?.outcome === 'clear').length, ks.length),
        timeToFirstClearMedianS: median(firstClear.map((r) => r.creditedSoFar)),
        // The last round the resident played before the score card (a round stopped at the cap counts as not a clear).
        endsOnClearShare: share(ks.filter((k) => {
          const last = k.rounds.filter((r) => !r.secondTrip).at(-1);
          return last?.outcome === 'clear' && !last.timedOut;
        }).length, ks.length),
        longestFailRunMedian: median(ks.map((k) => longestRun(main(k)))),
        failsPerSession: share(ks.reduce((s, k) => s + main(k).filter((r) => r.outcome === 'fail').length, 0), ks.length),
        dropsPerSession: share(ks.reduce((s, k) => s + main(k).filter((r) => r.levelAfter < r.level).length, 0), ks.length),
        sessionsWithClearShare: share(ks.filter((k) => main(k).some((r) => r.outcome === 'clear')).length, ks.length),
        leavesPerSession: share(ks.reduce((s, k) => s + k.leaves, 0), ks.length),
        quitShare: share(ks.filter((k) => k.quit).length, ks.length),
        clearByPosition: [0, 1, 2, 3, 4].map(position),
      });
    }
  }

  const strips = profiles.map((profile) => {
    const person = c.residents.find((x) => x.resident.profile === profile)!;
    return {
      profile,
      residentId: person.resident.id,
      strips: person.days.flatMap((d) => d.categories.map((k) => k.rounds.map(letter).join(' '))),
    };
  });

  return { games, categories, strips };
}
