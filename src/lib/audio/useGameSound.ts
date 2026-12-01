import { useContext, useEffect, useState } from 'react';
import { useAppStore } from '../../store';
import { BoardPaused } from '../boardPaused';
import { createGameSound, type GameSound, type SoundSpec } from './gameSound';

/** The board's sound for as long as it is mounted. It stops for whatever GameShell pauses for. */
export function useGameSound<C extends string, L extends string = never>(
  spec: SoundSpec<C, L>,
): GameSound<C, L> {
  const soundOn = useAppStore((s) => s.settings.soundEnabled);
  const paused = useContext(BoardPaused);
  const [sound] = useState(() => createGameSound(spec));
  // Before the board's own effects, so a cue played as the round opens has a context.
  useEffect(() => {
    sound.start();
    return () => sound.stop();
  }, [sound]);
  useEffect(() => { sound.setEnabled(soundOn); }, [sound, soundOn]);
  useEffect(() => { sound.pause(paused); }, [sound, paused]);
  return sound;
}
