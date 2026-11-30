import { useEffect, useState } from 'react';
import { createBaggageSound, type BaggageSound } from './sound';

/**
 * The board's sound for as long as it is mounted. `paused` covers the exit dialog and a
 * hidden tab (GameShell's `chrome.paused`).
 */
export function useBaggageSound(soundOn: boolean, paused: boolean): BaggageSound {
  const [sound] = useState(() => createBaggageSound());
  useEffect(() => {
    sound.start();
    return () => sound.stop();
  }, [sound]);
  useEffect(() => { sound.setEnabled(soundOn); }, [sound, soundOn]);
  useEffect(() => { sound.pause(paused); }, [sound, paused]);
  return sound;
}
