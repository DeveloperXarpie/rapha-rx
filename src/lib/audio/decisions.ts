/**
 * Sounds that could change what a score measures. Each stays off until the owner and the
 * research team answer (docs/redesign-v2/2026-11-30_game-sound-gap-list.md, section 10).
 */
export interface SoundDecisions {
  /** Q1: sound during the memory games' study and hold. */
  memoryStudySound: boolean;
  /** Q2: a wrong tap in Spot Focus is heard. */
  spotFocusWrongTap: boolean;
  /** Q3: Tiffin Time warns of ready and spoiling food and of impatience (and sizzles while cooking). */
  tiffinWarnings: boolean;
}

export const SOUND_DECISIONS: SoundDecisions = {
  memoryStudySound: false,
  spotFocusWrongTap: false,
  tiffinWarnings: false,
};
