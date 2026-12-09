import { createContext, useContext, useEffect } from 'react';

/**
 * The idle pause (owner, 2026-12-03). A board nobody has touched for 30 seconds stops
 * counting toward the category's ten minutes, so a tablet left on a table does not
 * fill a resident's prescription (launch plan B8). Study phases are exempt: there a
 * game asks the resident to look and not touch.
 *
 * The same rule decides a round's `idle_seconds`, so the record and the clock agree.
 */
export const IDLE_PAUSE_MS = 30_000;

export function isIdleSecond(msSinceTouch: number, studying: boolean): boolean {
  return !studying && msSinceTouch > IDLE_PAUSE_MS;
}

/**
 * The one idle measure for a round, shared by the category clock and the round record.
 * The 30 s run from the last moment the board asked for a touch: the last touch, the
 * end of a study phase, or the end of a pause (exit dialog, hidden tab, rotate screen).
 * Counting from the last touch alone (QC bug 1) stopped the clock 15 s after Station
 * Master's study and hold, and kept it stopped after a long exit dialog until a tap.
 */
export class IdleTimer {
  private since = 0;
  private studying = false;

  touch(now: number): void {
    this.since = now;
  }

  setStudying(active: boolean, now: number): void {
    if (this.studying && !active) this.since = now;
    this.studying = active;
  }

  /** A pause ended. */
  resume(now: number): void {
    this.since = now;
  }

  isStudying(): boolean {
    return this.studying;
  }

  isIdle(now: number): boolean {
    return isIdleSecond(now - this.since, this.studying);
  }
}

/**
 * Whether the category clock runs this second, before the idle check: not for a level-jumper
 * probe, not while the board is paused (exit dialog, hidden tab, rotate screen) and not once
 * a helper has taken over the round (T3 helper system).
 */
export function boardClockRuns(a: { debug: boolean; paused: boolean; helped: boolean }): boolean {
  return !a.debug && !a.paused && !a.helped;
}

/** GameShell provides this; a game reports whether it is in a study phase. */
export const StudyPhase = createContext<(active: boolean) => void>(() => {});

/** Marks the board as a study phase while `active` (and clears it on unmount). */
export function useStudyPhase(active: boolean): void {
  const report = useContext(StudyPhase);
  useEffect(() => {
    report(active);
    return () => report(false);
  }, [active, report]);
}
