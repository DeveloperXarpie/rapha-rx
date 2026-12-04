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
