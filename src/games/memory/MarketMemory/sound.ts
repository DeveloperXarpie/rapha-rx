import { END_CUES, dull, knock, note, refuse, softBell, sparkle, swish } from '../../../lib/audio/cues';
import type { SoundSpec } from '../../../lib/audio/gameSound';
import { noiseBurst, tone, bell } from '../../../lib/audio/voices';

/** A pick sounds the same whether it is on the list or not: the round is a memory test. */
export type MarketCue =
  | 'rustle' | 'cover' | 'footsteps' | 'shopBell' | 'pick' | 'unpick' | 'settle' | 'refuse'
  | 'sparkle' | 'hintEnds' | 'till' | 'card' | 'tick' | 'cross' | 'clear' | 'hold' | 'fail';

export const MARKET_SOUNDS: SoundSpec<MarketCue> = {
  cues: {
    ...END_CUES,
    refuse,
    sparkle,
    card: swish,
    tick: note,
    cross: dull,
    cover: swish,
    rustle: ({ e, at, out }) => {
      [0, 0.09, 0.2].forEach((d) => noiseBurst(e, out, at + d, 0.1, 'bandpass', 2400, 1, 0.05));
    },
    // Six steps over the shortest walk.
    footsteps: ({ e, at, out, n }) => {
      for (let i = 0; i < n; i++) knock({ e, at: at + i * 0.32, out, k: i % 2 ? 0.2 : 0.28, n: 5 });
    },
    shopBell: (a) => {
      softBell(a);
      softBell({ ...a, at: a.at + 0.16 });
    },
    pick: ({ e, at, out }) => {
      tone(e, out, at, 420, 0.1, 'sine', 0.22, 0.004, 700);
      knock({ e, at: at + 0.1, out, k: 0.4, n: 3 });
    },
    unpick: ({ e, at, out }) => tone(e, out, at, 640, 0.12, 'sine', 0.18, 0.004, 340),
    settle: ({ e, at, out }) => knock({ e, at, out, k: 0.35, n: 5 }),
    hintEnds: ({ e, at, out }) => tone(e, out, at, 520, 0.25, 'sine', 0.06, 0.02, 390),
    till: ({ e, at, out }) => {
      knock({ e, at, out, k: 0.5, n: 2 });
      bell(e, e.wet, at + 0.09, 987.77, 0.12, 0.7);
    },
  },
};
