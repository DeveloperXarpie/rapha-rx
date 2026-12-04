import { BY_ID } from '../../../games/memory/MarketMemory/items';
import { buildRound, buildRoundForList, scoreRound } from '../../../games/memory/MarketMemory/round';
import {
  firstRound, isSecondTripPending, markSecondTripDone, recordFirstRound, retentionScore,
} from '../../../games/memory/MarketMemory/secondTrip';
import { marketMemoryOutcome, THRESHOLDS } from '../../roundOutcome';
import { CARD_IN_S, tapCrate, walkMs } from '../rules/marketMemory';
import type { GameAdapter } from '../types';
import { paramsFor } from '../variant';
import { endCard, maybePause, TouchClock } from './harness';

interface MarketMemoryParams {
  listLength: number; retentionMs: number; similarPackaging: boolean; listCategory: boolean; hints: number;
}

/**
 * How a resident plays Shopping List: studies the list at their own pace, presses READY,
 * then on the shelf recalls each item with a chance that falls with list length, time
 * held and look-alike packaging (a look-alike may be picked instead). An item not
 * recalled may be replaced by a wrong guess. Recalling under half, they take a hint if
 * one is left. ASSUMPTION throughout.
 */
export const SHOP_POLICY = {
  /** Scanning the 16 crates for one remembered item, in "bold" search units. */
  scanItems: 2,
  /** Chance, for an item not recalled, of picking a wrong crate instead of leaving it. */
  guessShare: 0.35,
  /** Assumed seconds held for a second trip when the session does not say. */
  secondTripHeldS: 300,
};

export const marketMemoryAdapter: GameAdapter = {
  gameId: 'market-memory',
  category: 'memory',
  playRound(level, v, p, rng, ctx) {
    const params = paramsFor('market-memory', level, v) as MarketMemoryParams;
    const visit = ctx.visit;
    const first = visit && isSecondTripPending(visit.id) ? firstRound(visit.id) : undefined;
    const trip = first ? { firstCorrect: first.correct, list: first.list } : null;
    const built = { listLength: params.listLength, similarPackaging: params.similarPackaging, listCategory: params.listCategory };
    const round = trip ? buildRoundForList(trip.list, built, rng) : buildRound(built, rng);
    const n = round.list.length;
    const t = p.traits;
    const clock = new TouchClock(v.idlePauseMs);

    // Studying the list (no list on a second trip), then READY, the cover and the walk.
    const study = trip ? 0 : (n * t.studyMsPerItem) / p.sharpness / 1000;
    clock.tick(0, study, true);
    let now = study;
    if (!trip) {
      now += p.tapMs() / 1000;
      clock.touch(now);
      const walk = walkMs(params.retentionMs) / 1000;
      clock.tick(now, walk, false);
      now += walk;
    }
    const heldAtShelf = trip ? (ctx.secondTripHeldSeconds ?? SHOP_POLICY.secondTripHeldS) : now - study;

    let picked: string[] = [];
    let actions = 0;
    let hintsLeft = trip ? 0 : params.hints;
    let hintsUsed = 0;
    const others = round.crates.filter((id) => !round.list.includes(id));
    const pick = (id: string) => {
      const pause = maybePause(p, 1);
      if (pause) { clock.tick(now, pause, false); now += pause; }
      const s = (p.searchMs('bold') * SHOP_POLICY.scanItems + p.tapMs()) / 1000;
      clock.tick(now, s, false);
      now += s;
      picked = tapCrate(picked, id, n);
      actions++;
      clock.touch(now);
    };

    const recalled: string[] = [];
    round.list.forEach((id, i) => {
      if (p.chance(p.recallChance(i, n, heldAtShelf, params.similarPackaging))) recalled.push(id);
    });
    for (const id of round.list) {
      if (recalled.includes(id)) {
        const twin = BY_ID[id].twin;
        const fooled = params.similarPackaging && twin && round.crates.includes(twin) && p.chance(t.similarityConfusion);
        pick(fooled ? twin : id);
      } else if (p.chance(SHOP_POLICY.guessShare) && others.length) {
        pick(others[Math.floor(rng() * others.length)]);
      }
    }
    if (hintsLeft > 0 && recalled.length < n / 2) {
      const remaining = round.list.filter((id) => !picked.includes(id));
      if (remaining.length) {
        hintsLeft--;
        hintsUsed++;
        now += p.tapMs() / 1000;
        clock.touch(now);
        // The hint shows one remaining item for HINT_MS; the resident picks it while it shows.
        pick(remaining[Math.floor(rng() * remaining.length)]);
      }
    }
    // DONE needs one pick: a resident who remembers nothing takes a guess.
    if (picked.length === 0) pick(round.crates[Math.floor(rng() * round.crates.length)]);
    now += p.tapMs() / 1000;
    clock.touch(now);
    now = endCard(clock, now, p, CARD_IN_S * 1000);

    const score = scoreRound(round.list, picked);
    if (visit && visit.round === 0 && !trip) recordFirstRound(visit.id, round.list, score.correct.length);
    if (visit && trip) markSecondTripDone(visit.id);
    const metrics = {
      ...(trip ? { secondTrip: true, firstCorrect: trip.firstCorrect, retention: retentionScore(score.correct.length, trip.firstCorrect) } : {}),
      correct: score.correct.length, wrong: score.wrong.length, missed: score.missed.length, listLength: n, hintsUsed,
    };
    const graded = marketMemoryOutcome(metrics);
    const outcome = trip ? 'hold' : graded;
    return {
      gameId: 'market-memory',
      level,
      outcome,
      metrics,
      boardSeconds: now,
      studySeconds: study,
      idleSeconds: clock.idleSeconds,
      fixedSeconds: 0,
      actions,
      gaveUp: false,
      timedOut: false,
      nearMiss: !trip && outcome !== 'clear'
        && (score.correct.length + 1) / n >= THRESHOLDS.marketMemoryClearAt && score.wrong.length <= 1,
    };
  },
};
