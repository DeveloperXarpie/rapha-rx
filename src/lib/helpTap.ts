/*
 * The helper system's trigger (T3, docs/superpowers/specs/2026-12-09-helper-system-design.md):
 * 4 taps on a round's level plate, each within 2 s of the first, turn help on for the rest
 * of the round. Slower taps, such as a resident touching the plate now and then, do not.
 */
export const HELP_TAPS = 4;
export const HELP_TAP_WINDOW_MS = 2000;

/** Adds a tap at `now`. `fire` is true on the tap that completes the 4; the count then restarts. */
export function registerHelpTap(taps: readonly number[], now: number): { taps: number[]; fire: boolean } {
  const recent = [...taps.filter((t) => now - t < HELP_TAP_WINDOW_MS), now];
  return recent.length >= HELP_TAPS ? { taps: [], fire: true } : { taps: recent, fire: false };
}
