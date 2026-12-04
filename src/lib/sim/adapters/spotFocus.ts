import { generateSpotFocusContent } from '../../contentGenerators/spotFocus';
import type { SpotFocusDynamicParams } from '../../dynamicDifficulty';
import { spotFocusOutcome, THRESHOLDS } from '../../roundOutcome';
import { GIVE_UP_DELAY_S } from '../../../games/attention/SpotFocus/timing';
import { withSeededMathRandom } from '../rng';
import { FOUND_MS, REVEAL_MS } from '../rules/spotFocus';
import type { GameAdapter } from '../types';
import { paramsFor } from '../variant';
import { endCard, maybePause, ROUND_CAP_S, TouchClock } from './harness';

/**
 * How a resident plays Spot Focus: scans the panels one difference at a time, the
 * boldest first, each after a time set by how visible it is and how many cards there
 * are; wrong taps come at a steady rate while
 * searching. Once the give-up button is there, a resident who has found nothing for a
 * while gives up. ASSUMPTION throughout.
 */
export const SPOT_POLICY = {
  /** Board size the search times are set for (3 x 3). */
  baseCards: 9,
  /** Give up after this share of `persistenceS` without a find. */
  noFindShare: 0.5,
};

const STEP = 0.5;

export const spotFocusAdapter: GameAdapter = {
  gameId: 'spot-focus',
  category: 'attention',
  playRound(level, v, p, rng) {
    const params = paramsFor('spot-focus', level, v) as SpotFocusDynamicParams;
    const scene = withSeededMathRandom(rng, () => generateSpotFocusContent(params));
    const total = scene.differenceCount;
    const t = p.traits;
    const cards = params.gridRows * params.gridCols;
    const tiers: ('bold' | 'medium' | 'subtle')[] = [
      ...Array<'subtle'>(params.subtleCount).fill('subtle'),
      ...Array<'medium'>(params.mediumCount).fill('medium'),
      ...Array<'bold'>(Math.max(0, total - params.subtleCount - params.mediumCount)).fill('bold'),
    ].slice(0, total);
    const confused = p.confused();
    // Serial search: each find comes after the time to spot that one, boldest first.
    let elapsed = 0;
    const findAt = [...tiers].reverse().map((tier) => {
      elapsed += (p.searchMs(tier) * (cards / SPOT_POLICY.baseCards) * (confused ? 2 : 1) + p.tapMs()) / 1000;
      return elapsed;
    });

    const clock = new TouchClock(v.idlePauseMs);
    let now = 0;
    let paused = 0;
    let found = 0;
    let falseTaps = 0;
    let lastFind = 0;
    let gaveUp = false;
    const findTimesMs: number[] = [];
    while (found < total && now < ROUND_CAP_S) {
      const pause = maybePause(p, STEP);
      if (pause) { clock.tick(now, pause, false); now += pause; paused += pause; }
      clock.tick(now, STEP, false);
      now += STEP;
      const searching = now - paused;
      while (found < total && findAt[found] <= searching) {
        found++;
        lastFind = now;
        findTimesMs.push(Math.round(now * 1000));
        clock.touch(now);
      }
      if (found < total && p.chance(t.falseTapRate * STEP * (confused ? 2 : 1))) {
        falseTaps++;
        clock.touch(now);
      }
      if (found < total && now >= Math.max(GIVE_UP_DELAY_S, t.persistenceS)
        && now - lastFind >= t.persistenceS * SPOT_POLICY.noFindShare) {
        gaveUp = true;
        now += p.tapMs() / 1000;
        clock.touch(now);
        break;
      }
    }
    const timedOut = found < total && !gaveUp;
    if (!timedOut) now = endCard(clock, now, p, gaveUp ? REVEAL_MS : FOUND_MS);
    const outcome = spotFocusOutcome({ found, total, falseTaps, gaveUp });
    return {
      gameId: 'spot-focus',
      level,
      outcome,
      metrics: { differencesFound: found, totalDifferences: total, falseTaps, gaveUp, findTimesMs },
      boardSeconds: now,
      studySeconds: 0,
      idleSeconds: clock.idleSeconds,
      fixedSeconds: 0,
      actions: found + falseTaps + (gaveUp ? 1 : 0),
      gaveUp,
      timedOut,
      nearMiss: outcome !== 'clear'
        && (found + 1 >= total) && falseTaps <= THRESHOLDS.spotFocusClearWrongTapFactor * total + 1,
    };
  },
};
