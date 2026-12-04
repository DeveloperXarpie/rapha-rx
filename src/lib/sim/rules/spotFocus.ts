/**
 * Spot Focus rules that live only in its screen (the sim never changes the app; the
 * drift test holds these to the screen). GIVE_UP_DELAY_S is imported from timing.ts.
 */
export const SOURCE = 'src/games/attention/SpotFocus/index.tsx';

// copy of SpotFocus/index.tsx FOUND_MS and REVEAL_MS
export const FOUND_MS = 700;
export const REVEAL_MS = 1500;

/** The screen code this file copies, and its hash (drift test): taps, finds, give-up. */
export const REGIONS = [
  { from: 'function handleTap', to: 'function handleComplete', hash: '76ddbda40821' },
] as const;
