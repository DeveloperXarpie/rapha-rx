import { dealSchedule, SIZES_IN_PLAY } from '../../../games/attention/BaggageSort/round';
import { createSim, type SimBag, type SimEvents } from '../../../games/attention/BaggageSort/sim';
import { CANVAS_W, LANE_TOP, type Size } from '../../../games/attention/BaggageSort/geometry';
import { laneX } from '../../../games/attention/BaggageSort/lanes';
import type { BaggageSortParams } from '../../dynamicDifficulty';
import { baggageSortOutcome, THRESHOLDS } from '../../roundOutcome';
import { normal, withSeededMathRandom } from '../rng';
import { END_CARD_MS } from '../rules/baggageSort';
import type { GameAdapter, SimRound } from '../types';
import { paramsFor } from '../variant';
import { endCard, maybePause, ROUND_CAP_S, TouchClock } from './harness';

const DT = 1 / 30;
const NOOP: SimEvents = {
  tick() {}, pick() {}, whoosh() {}, thud() {}, bin() {}, chime() {}, full() {}, wrong() {}, over() {}, changed() {},
};
/** Assumption: how alike the sizes in play look. Two sizes (tiny, large) are far apart. */
const SIZE_LIKENESS: Record<2 | 3 | 4, number> = { 2: 0.2, 3: 0.6, 4: 1 };
/** Assumption: a first-timer who misreads the rules guesses lanes for this many bags, then gets it. */
const CONFUSED_BAGS = 3;
/** Finger height for a drop, well inside the lanes. */
const DROP_Y = LANE_TOP + 150;

/** The bag a resident goes for: the one nearest the belt's end that can still be picked up. */
function target(bags: readonly SimBag[]): SimBag | null {
  let best: SimBag | null = null;
  for (const b of bags) {
    if ((b.state !== 'belt' && b.state !== 'fly') || b.body.x <= 0 || b.body.x >= CANVAS_W) continue;
    if (!best || b.body.x > best.body.x) best = b;
  }
  return best;
}

export const baggageSortAdapter: GameAdapter = {
  gameId: 'baggage-sort',
  category: 'attention',
  playRound(level, v, p, rng) {
    const params = paramsFor('baggage-sort', level, v) as BaggageSortParams;
    const inPlay = SIZES_IN_PLAY[params.sizes];
    const t = p.traits;
    const pWrong = Math.min(0.9,
      (t.similarityConfusion * SIZE_LIKENESS[params.sizes] * (1 + 0.15 * (params.colours - 2))) / p.sharpness);

    // First-play confusion is decided once per round, like the other games.
    let confusedBags = p.confused() ? CONFUSED_BAGS : 0;
    /** The lane this resident believes a bag belongs in. */
    const believedLane = (size: Size): Size => {
      if (confusedBags > 0) { confusedBags--; return inPlay[Math.floor(rng() * inPlay.length)]; }
      if (!p.chance(pWrong)) return size;
      const i = inPlay.indexOf(size);
      const near = [inPlay[i - 1], inPlay[i + 1]].filter((x): x is Size => x !== undefined);
      return near[Math.floor(rng() * near.length)];
    };

    return withSeededMathRandom(rng, (): SimRound => {
      const sim = createSim(params, dealSchedule(params, rng), NOOP, false);
      const clock = new TouchClock(v.idlePauseMs);
      let now = 0;
      let actions = 0;
      let pausedUntil = 0;
      let readyAt: number | null = null;
      let drag: { until: number; lane: Size; early: boolean } | null = null;

      while (sim.round.over === null && now < ROUND_CAP_S) {
        const pause = maybePause(p, DT);
        if (pause && now >= pausedUntil && !drag) pausedUntil = now + pause;
        if (now >= pausedUntil) {
          if (drag && now >= drag.until) {
            if (!drag.early) sim.moveTo(laneX(drag.lane, DROP_Y) + normal(rng, 0, t.dragErrorPx), DROP_Y);
            sim.release();
            clock.touch(now);
            drag = null;
            readyAt = now + p.reactMs() / 2000; // the next bag is already in view
          } else if (!drag) {
            const bag = target(sim.bags);
            if (bag && readyAt === null) readyAt = now + p.reactMs() / 1000;
            if (bag && readyAt !== null && now >= readyAt && sim.grab(bag.index, bag.body.x, bag.body.y)) {
              actions++;
              clock.touch(now);
              const travel = (p.tapMs() + t.motorMs / p.sharpness) / 1000;
              const early = p.chance(t.earlyDropChance);
              drag = { until: now + (early ? travel / 3 : travel), lane: believedLane(bag.size), early };
              readyAt = null;
            } else if (!bag) readyAt = null;
          }
        }
        sim.advance(DT);
        clock.tick(now, DT, false);
        now += DT;
      }

      const timedOut = sim.round.over === null;
      const metrics = sim.metrics();
      if (!timedOut) now = endCard(clock, now, p, END_CARD_MS);
      const outcome = baggageSortOutcome(metrics);
      const short = Math.ceil(THRESHOLDS.baggageSortClearAt * metrics.bagCount) - metrics.hits;
      return {
        gameId: 'baggage-sort',
        level,
        outcome,
        metrics,
        boardSeconds: now,
        studySeconds: 0,
        idleSeconds: clock.idleSeconds,
        fixedSeconds: 0,
        actions,
        gaveUp: false,
        timedOut,
        nearMiss: outcome !== 'clear' && short <= 1,
      };
    });
  },
};
