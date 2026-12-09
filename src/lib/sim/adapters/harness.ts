import type { PlayerModel } from '../player';
import { logNormalMs } from '../rng';

/** The sim's backstop: a round still running after this long is stopped and flagged. */
export const ROUND_CAP_S = 900;

/** Assumption: seconds to read a round-end card before pressing its button. */
export const CARD_READ_S = 2;

/**
 * The idle rule (idleClock.ts, IdleTimer): a second more than `idlePauseMs` after the last
 * touch, or after the end of a study phase, is not credited; study seconds never are.
 */
export class TouchClock {
  idleSeconds = 0;
  private last = 0;
  private readonly idlePauseMs: number;

  constructor(idlePauseMs: number) {
    this.idlePauseMs = idlePauseMs;
  }

  touch(t: number): void {
    this.last = t;
  }

  tick(t: number, dt: number, studying: boolean): void {
    if (studying) {
      // The 30 s start again when the study phase ends.
      this.last = Math.max(this.last, t + dt);
      return;
    }
    const over = t + dt - this.last - this.idlePauseMs / 1000;
    if (over > 0) this.idleSeconds += Math.min(dt, over);
  }
}

/** A resident's distraction: per step, maybe a pause of some seconds. */
export function maybePause(p: PlayerModel, dt: number): number {
  const t = p.traits;
  if (!t.idleChancePerMin || !p.chance((t.idleChancePerMin * dt) / 60)) return 0;
  return logNormalMs(p.rng, t.idleLengthS, 0.4);
}

/**
 * The round-end card: the game's end delay, reading the card, pressing its button. The card
 * is inside the game, so GameShell credits it like any board second (idle rule included).
 * Returns the board time at the press.
 */
export function endCard(clock: TouchClock, now: number, p: PlayerModel, endDelayMs: number): number {
  const s = endDelayMs / 1000 + CARD_READ_S / p.sharpness + (p.reactMs() + p.tapMs()) / 1000;
  clock.tick(now, s, false);
  clock.touch(now + s);
  return now + s;
}
