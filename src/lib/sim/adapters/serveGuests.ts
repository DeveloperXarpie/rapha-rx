import {
  createInitialState, tapDish, tick, type GameState, type Guest,
} from '../../../games/executive/ServeTheGuests/model';
import { serveGuestsOutcome, THRESHOLDS } from '../../roundOutcome';
import { roundConfigFrom, TICK_MS, type ServeGuestsParams } from '../rules/serveGuests';
import type { GameAdapter } from '../types';
import { paramsFor } from '../variant';
import { endCard, maybePause, ROUND_CAP_S, TouchClock } from './harness';

/**
 * How a resident plays Tiffin Time: one tap at a time, each after noticing what needs
 * doing. Priorities: serve a ready dish someone wants, clear a burnt one, start a dish a
 * waiting guest wants (the most urgent guest's, with a chance set by planning skill).
 * Noticing slows when more is cooking than the resident can keep in mind. A misreading
 * first-timer ignores ready dishes for a while. All of this is ASSUMPTION.
 */
export const TIFFIN_POLICY = {
  /** Chance per tap of tapping the wrong dish card. */
  slipPerConfusion: 0.4,
  /** Seconds a confused first-timer takes to understand "ready". */
  confusionS: 25,
};

const waiting = (s: GameState): Guest[] => s.seats.filter((g): g is Guest => !!g && g.phase === 'wait');

/** The dish card this resident means to tap now, or null. */
function choose(s: GameState, planningOk: boolean, serveReady: boolean, pick: () => number): number | null {
  const guests = waiting(s);
  const wanted = new Set(guests.flatMap((g) => g.items.filter((i) => !i.served).map((i) => i.dishId)));
  if (serveReady) {
    const ready = s.dishes.findIndex((d) => d.state === 'ready' && wanted.has(d.id));
    if (ready >= 0) return ready;
  }
  const burnt = s.dishes.findIndex((d) => d.state === 'burnt');
  if (burnt >= 0) return burnt;
  const onTheGo = new Set(s.dishes.filter((d) => d.state === 'cooking' || d.state === 'ready').map((d) => d.id));
  const needs = guests
    .map((g) => ({ g, ids: g.items.filter((i) => !i.served && !onTheGo.has(i.dishId)).map((i) => i.dishId) }))
    .filter((x) => x.ids.length > 0);
  if (!needs.length) return null;
  const pickFrom = planningOk ? needs.reduce((a, b) => (b.g.left < a.g.left ? b : a)) : needs[Math.floor(pick() * needs.length)];
  const index = s.dishes.findIndex((d) => d.id === pickFrom.ids[0] && d.state === 'idle');
  return index >= 0 ? index : null;
}

export const serveGuestsAdapter: GameAdapter = {
  gameId: 'serve-guests',
  category: 'executive',
  playRound(level, v, p, rng, ctx) {
    const { config, maxItemsPerGuest, mix } = roundConfigFrom(paramsFor('serve-guests', level, v) as Partial<ServeGuestsParams>);
    const t = p.traits;
    const dt = TICK_MS / 1000;
    const clock = new TouchClock(v.idlePauseMs);
    let s = createInitialState(rng, config);
    let busyUntil = 0;
    /** The tap the resident has decided on, landing once they have noticed and reached. */
    let pending: { index: number; at: number } | null = null;
    let pausedUntil = 0;
    let actions = 0;
    const confusedUntil = p.confused() ? TIFFIN_POLICY.confusionS / p.sharpness : 0;

    while (!s.done && s.t < ROUND_CAP_S) {
      const pause = maybePause(p, dt);
      if (pause && s.t >= pausedUntil) pausedUntil = s.t + pause;
      if (pending && s.t >= pending.at) {
        // The card is tapped as meant, even if it changed meanwhile; the game decides what that does.
        s = tapDish(s, pending.index);
        actions++;
        clock.touch(s.t);
        ctx.trace?.(s.t);
        pending = null;
      }
      if (!pending && s.t >= busyUntil && s.t >= pausedUntil) {
        const cooking = s.dishes.filter((d) => d.state === 'cooking').length;
        const overload = Math.max(0, cooking - t.multitaskSlots);
        const planningOk = p.chance(Math.min(1, t.planningSkill * p.sharpness));
        let index = choose(s, planningOk, s.t >= confusedUntil, rng);
        if (index !== null && p.chance(t.similarityConfusion * TIFFIN_POLICY.slipPerConfusion)) {
          index = Math.floor(rng() * s.dishes.length);
        }
        // Noticing (slower when more is cooking than the resident keeps in mind), then reaching.
        const notice = (p.reactMs() * (1 + overload)) / 1000;
        if (index !== null) pending = { index, at: s.t + notice + p.tapMs() / 1000 };
        else busyUntil = s.t + notice / 2;
      }
      clock.tick(s.t, dt, false);
      s = tick(s, dt, maxItemsPerGuest, rng, mix);
    }

    const timedOut = !s.done;
    const boardSeconds = timedOut ? s.t : endCard(clock, s.t, p, 0);
    const metrics = {
      itemsServed: s.itemsServed, itemsRequested: s.itemsRequested, walkouts: s.walkouts,
      guestsFullyServed: s.guestsFullyServed, dishesBurnt: s.dishesBurnt, ordersMultiDish: s.ordersMultiDish,
      ordersInOrder: s.ordersInOrder, choiceOpportunities: s.choiceOpportunities, urgentChoices: s.urgentChoices,
    };
    const outcome = serveGuestsOutcome(metrics);
    const servedIfOneMore = (s.itemsServed + 1) / Math.max(1, s.itemsRequested);
    return {
      gameId: 'serve-guests',
      level,
      outcome,
      metrics,
      boardSeconds,
      studySeconds: 0,
      idleSeconds: clock.idleSeconds,
      fixedSeconds: 0,
      actions,
      gaveUp: false,
      timedOut,
      nearMiss: outcome !== 'clear'
        && servedIfOneMore >= THRESHOLDS.serveGuestsClearAt && s.walkouts <= THRESHOLDS.serveGuestsClearMaxWalkouts + 1,
    };
  },
};
