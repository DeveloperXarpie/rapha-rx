import { occasionally, rumble } from '../../../lib/audio/ambience';
import { dull, fanfare, knock, softBell, sparkle } from '../../../lib/audio/cues';
import type { AudioEngine } from '../../../lib/audio/engine';
import type { SoundSpec } from '../../../lib/audio/gameSound';
import { bell, noiseBurst, tone } from '../../../lib/audio/voices';

export type FishCue =
  | 'block' | 'fish' | 'cell' | 'knock' | 'clunk' | 'putBack' | 'restart' | 'hintReady' | 'hint'
  | 'noHint' | 'open' | 'swim' | 'escape' | 'freed';
export type FishLoop = 'scrape';

function bubble(e: AudioEngine, dest: AudioNode, at: number, hz: number, peak: number) {
  tone(e, dest, at, hz, 0.1, 'sine', peak, 0.01, hz * 2);
}

export const FISH_SOUNDS: SoundSpec<FishCue, FishLoop> = {
  samples: ['stone-scrape'],
  cues: {
    block: knock,
    fish: ({ e, at, out }) => bubble(e, out, at, 380, 0.2),
    cell: ({ e, at, out }) => noiseBurst(e, out, at, 0.025, 'bandpass', 1100, 3, 0.06),
    knock: ({ e, at, out, k, n }) => knock({ e, at, out, k, n: n + 1 }),
    clunk: ({ e, at, out, n }) => {
      knock({ e, at, out, k: 0.9, n });
      knock({ e, at: at + 0.07, out, k: 0.3, n: n + 1 });
    },
    putBack: ({ e, at, out }) => knock({ e, at, out, k: 0.35, n: 4 }),
    restart: ({ e, at, out }) => {
      [0, 0.08, 0.17, 0.25].forEach((d, i) => knock({ e, at: at + d, out, k: 0.45, n: 1 + i }));
    },
    hintReady: softBell,
    hint: sparkle,
    noHint: dull,
    open: ({ e, at }) => {
      bell(e, e.wet, at, 523.25, 0.18, 0.7);
      bell(e, e.wet, at + 0.13, 783.99, 0.18, 0.9);
    },
    swim: ({ e, at, out }) => {
      noiseBurst(e, out, at, 0.45, 'bandpass', 700, 1, 0.12, 1500);
      [0.08, 0.2, 0.32].forEach((d, i) => bubble(e, out, at + d, 360 + i * 70, 0.1));
    },
    escape: ({ e, at, out }) => {
      noiseBurst(e, out, at, 0.6, 'lowpass', 1800, 0.7, 0.18, 350);
      [0.1, 0.22, 0.31, 0.45, 0.6].forEach((d, i) => bubble(e, out, at + d, 320 + i * 60, 0.12));
    },
    freed: fanfare,
  },
  loops: {
    scrape: (e, out, samples) => {
      const s = e.ctx.createBufferSource();
      const f = e.ctx.createBiquadFilter();
      const g = e.ctx.createGain();
      const clip = samples['stone-scrape'];
      s.buffer = clip ?? e.noise.brown;
      s.loop = true;
      if (clip) {
        // Inside the mp3's silent padding and the clip's fades.
        s.loopStart = 0.15;
        s.loopEnd = clip.duration - 0.2;
      }
      f.type = 'lowpass';
      f.frequency.value = clip ? 3000 : 700;
      g.gain.value = clip ? 0.3 : 0.45;
      s.connect(f);
      f.connect(g);
      g.connect(out);
      s.start(0, clip ? 0.15 : 0);
      return () => s.stop();
    },
  },
  ambience: (e) => {
    rumble(e, 140, 0.12);
    return [occasionally(e, 5000, 8000, () =>
      bubble(e, e.buses.amb, e.ctx.currentTime, 260 + Math.random() * 160, 0.14))];
  },
};

/** Finger travel past a block's free run before it counts as pushing on something. */
const CONTACT_PX = 4;

export interface DragFeel {
  /** The cell the piece is over, relative to where it started. */
  cell: number;
  /** The end it is pressed against: -1, 0 or 1. */
  contact: -1 | 0 | 1;
}

/** Where a drag has got to, so the board can sound a change of cell or a fresh contact once. */
export function dragFeel(raw: number, min: number, max: number, cellPx: number): DragFeel {
  const offset = Math.max(min * cellPx, Math.min(max * cellPx, raw));
  return {
    cell: Math.round(offset / cellPx) || 0,
    contact: raw > max * cellPx + CONTACT_PX ? 1 : raw < min * cellPx - CONTACT_PX ? -1 : 0,
  };
}
