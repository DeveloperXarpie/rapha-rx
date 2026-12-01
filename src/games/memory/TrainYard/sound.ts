import { rumble } from '../../../lib/audio/ambience';
import { END_CUES, chime, dull, knock, softBell, wrong, type CueArgs } from '../../../lib/audio/cues';
import { SOUND_DECISIONS } from '../../../lib/audio/decisions';
import type { SoundSpec } from '../../../lib/audio/gameSound';
import { playClip, type SampleSet } from '../../../lib/audio/samples';
import { bell, noiseBurst, tone } from '../../../lib/audio/voices';

/** No sound varies by colour or place: that would be a second way to remember the stations. */
export type StationCue =
  | 'study' | 'shutter' | 'arrive' | 'brake' | 'whistle' | 'tap' | 'lever' | 'run' | 'chime'
  | 'into' | 'wrong' | 'back' | 'dull' | 'home' | 'clear' | 'hold' | 'fail';

/** Steam puffs at `gaps` seconds apart, standing in until the recorded engine loads. */
function puffs({ e, at, out, k }: CueArgs, gaps: readonly number[]) {
  let t = at;
  for (const gap of gaps) {
    noiseBurst(e, out, t, 0.12, 'bandpass', 650, 0.9, 0.16 * k, 320);
    tone(e, out, t, 95, 0.09, 'sine', 0.1 * k);
    t += gap;
  }
}

function engine(a: CueArgs, set: SampleSet, level: number, rate: number, gaps: readonly number[]) {
  if (!playClip(a.e.ctx, a.out, set, 'train-run', a.at, level * a.k, rate)) puffs(a, gaps);
}

export const STATION_SOUNDS: SoundSpec<StationCue> = {
  samples: ['train-run', 'train-whistle'],
  cues: {
    ...END_CUES,
    chime,
    wrong,
    dull,
    study: softBell,
    shutter: ({ e, at, out }) => {
      noiseBurst(e, out, at, 0.22, 'bandpass', 1400, 1, 0.09, 400);
      knock({ e, at: at + 0.2, out, k: 0.4, n: 3 });
    },
    arrive: (a, set) => engine(a, set, 0.35, 1.3, [0.16, 0.19, 0.23, 0.28, 0.3]),
    run: (a, set) => engine(a, set, 0.4, 1.15, [0.28, 0.22, 0.18, 0.16, 0.14, 0.14]),
    back: (a, set) => engine(a, set, 0.3, 1.3, [0.3, 0.3, 0.3]),
    into: (a) => puffs({ ...a, k: 0.5 }, [0.16, 0.16, 0.16]),
    brake: ({ e, at, out }) => noiseBurst(e, out, at, 0.4, 'bandpass', 2000, 1.4, 0.07, 1100),
    whistle: ({ e, at, out, k }, set) => {
      if (playClip(e.ctx, out, set, 'train-whistle', at, 0.45 * k)) return;
      [740, 880].forEach((f) => tone(e, out, at, f, 0.4, 'triangle', 0.09 * k, 0.04));
    },
    tap: ({ e, at, out }) => knock({ e, at, out, k: 0.7, n: 1 }),
    lever: ({ e, at, out, k }) => {
      knock({ e, at, out, k: 0.5 * k, n: 2 });
      knock({ e, at: at + 0.09, out, k: 0.4 * k, n: 4 });
    },
    home: ({ e, at }) => {
      [261.63, 329.63, 392].forEach((f, i) => bell(e, e.wet, at + i * 0.1, f, 0.12, 1.4));
    },
  },
  ambience: (e) => {
    if (SOUND_DECISIONS.memoryStudySound) rumble(e, 160, 0.06);
    return [];
  },
};
