import { createContext } from 'react';

/**
 * A game's round-end card is up (QC bug 31). GameShell turns the exit off until the
 * player presses Continue or Replay: leaving from there would have recorded a finished
 * round as left, so it would never be scored. Games say so with <RoundOverMark />.
 */
export const RoundOver = createContext<(over: boolean) => void>(() => {});
