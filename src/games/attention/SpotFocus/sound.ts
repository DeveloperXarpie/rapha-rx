import { END_CUES, chime, dull, note, softBell } from '../../../lib/audio/cues';
import type { SoundSpec } from '../../../lib/audio/gameSound';
import { bell } from '../../../lib/audio/voices';

export type SpotCue =
  | 'open' | 'found' | 'missTap' | 'allFound' | 'giveUpReady' | 'reveal' | 'otherPicture'
  | 'clear' | 'hold' | 'fail';

export const SPOT_SOUNDS: SoundSpec<SpotCue> = {
  cues: {
    ...END_CUES,
    open: ({ e, at }) => {
      bell(e, e.wet, at, 392, 0.12, 0.8);
      bell(e, e.wet, at + 0.18, 523.25, 0.12, 1);
    },
    found: chime,
    missTap: dull,
    otherPicture: dull,
    allFound: ({ e, at }) => {
      [392, 523.25, 659.25].forEach((f, i) => bell(e, e.wet, at + 0.15 + i * 0.1, f, 0.16, 0.9));
    },
    giveUpReady: softBell,
    reveal: note,
  },
};
