import { useAppStore } from '../../store';
import { note, press } from './cues';
import { createGameSound, type GameSound, type SoundSpec } from './gameSound';

/**
 * Button sounds. A board's own sound closes with it and stops behind the exit dialog, so a
 * Continue or an exit button needs one that outlives both. Made on the first press, which
 * also unlocks it, and put to sleep between presses.
 */
type UiCue = 'press' | 'note';

export const UI_SOUNDS: SoundSpec<UiCue> = { cues: { press, note } };

const SLEEP_MS = 3000;
let sound: GameSound<UiCue> | null = null;
let sleep: ReturnType<typeof setTimeout> | undefined;

function play(cue: UiCue) {
  if (!sound) {
    sound = createGameSound(UI_SOUNDS);
    sound.start();
  }
  clearTimeout(sleep);
  sound.pause(false);
  sound.play(cue);
  sleep = setTimeout(() => sound?.pause(true), SLEEP_MS);
}

/** A button press, if sound is on. */
export function uiPress(): void {
  if (useAppStore.getState().settings.soundEnabled) play('press');
}

/** Flips the app's sound setting, with a note when it turns on. */
export function toggleSound(): void {
  const { settings, updateSetting } = useAppStore.getState();
  const on = !settings.soundEnabled;
  updateSetting('soundEnabled', on);
  if (on) play('note');
}
