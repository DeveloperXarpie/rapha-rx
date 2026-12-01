import { murmur } from '../../../lib/audio/ambience';
import { END_CUES, chime, dull, knock, note, refuse, softBell } from '../../../lib/audio/cues';
import type { SoundSpec } from '../../../lib/audio/gameSound';
import { bell, noiseBurst, tone } from '../../../lib/audio/voices';
import type { GameState } from './model';

export type TiffinCue =
  | 'guest' | 'guestHurry' | 'order' | 'cook' | 'dull' | 'ready' | 'spoiling' | 'burnt' | 'dispose'
  | 'serve' | 'orderDone' | 'refuse' | 'impatient' | 'walkout' | 'leave' | 'clear' | 'hold' | 'fail';
export type TiffinLoop = 'sizzle';

export const TIFFIN_SOUNDS: SoundSpec<TiffinCue, TiffinLoop> = {
  cues: {
    ...END_CUES,
    dull,
    refuse,
    guest: softBell,
    guestHurry: (a) => {
      softBell(a);
      softBell({ ...a, at: a.at + 0.16 });
    },
    order: ({ e, at, out }) => tone(e, out, at, 400, 0.08, 'sine', 0.1, 0.004, 600),
    cook: ({ e, at, out }) => {
      knock({ e, at, out, k: 0.6, n: 1 });
      [410, 1130].forEach((f) => tone(e, e.wet, at, f, 0.22, 'sine', 0.05, 0.002));
      noiseBurst(e, out, at + 0.08, 0.5, 'bandpass', 2600, 0.7, 0.08);
    },
    ready: ({ e, at }) => bell(e, e.wet, at, 880, 0.2, 1.1),
    spoiling: ({ e, at, out }) => {
      [0, 0.2, 0.38].forEach((d) => tone(e, out, at + d, 130, 0.14, 'sine', 0.2, 0.02, 220));
    },
    burnt: ({ e, at, out }) => noiseBurst(e, out, at, 0.5, 'lowpass', 1400, 0.7, 0.14, 200),
    dispose: ({ e, at, out }) => {
      noiseBurst(e, out, at, 0.18, 'bandpass', 1500, 1.2, 0.1, 800);
      knock({ e, at: at + 0.18, out, k: 0.6, n: 5 });
    },
    serve: (a) => {
      knock({ ...a, k: 0.5, n: 2 });
      note({ ...a, at: a.at + 0.06 });
    },
    orderDone: (a) => chime({ ...a, at: a.at + 0.18 }),
    impatient: ({ e, at, out }) => {
      [0, 0.16].forEach((d) => noiseBurst(e, out, at + d, 0.1, 'bandpass', 420, 2.5, 0.2, 300));
    },
    walkout: ({ e, at }) => {
      [392, 329.63, 293.66].forEach((f, i) => tone(e, e.wet, at + i * 0.18, f, 0.3, 'triangle', 0.11, 0.02));
    },
    leave: ({ e, at, out }) => noiseBurst(e, out, at, 0.18, 'bandpass', 500, 1.5, 0.06, 350),
  },
  loops: {
    sizzle: (e, out) => {
      const s = e.ctx.createBufferSource();
      const f = e.ctx.createBiquadFilter();
      const g = e.ctx.createGain();
      s.buffer = e.noise.white;
      s.loop = true;
      f.type = 'bandpass';
      f.frequency.value = 2800;
      f.Q.value = 0.8;
      g.gain.value = 0.05;
      s.connect(f);
      f.connect(g);
      g.connect(out);
      s.start();
      return () => s.stop();
    },
  },
  ambience: (e) => [murmur(e, 0.05)],
};

export interface TiffinEvent {
  cue: TiffinCue;
  n?: number;
}

/** Patience below this share shows red (index.tsx's patienceTint). */
export const RED_PATIENCE = 0.28;
const low = (left: number, patience: number) => left / patience <= RED_PATIENCE;

/**
 * What is heard between two states. The board compares them after React has applied both,
 * because the model's steps run inside state updaters, which may run twice. Warnings are
 * the cues that make the game easier (decision Q3).
 */
export function tiffinEvents(
  a: GameState, b: GameState, warnings: boolean, spoiling: (s: GameState, i: number) => boolean,
): TiffinEvent[] {
  const out: TiffinEvent[] = [];
  if (a === b) return out;

  b.seats.forEach((now, i) => {
    const was = a.seats[i];
    if (!now) {
      if (was) out.push({ cue: 'leave' });
      return;
    }
    if (!was || was.id !== now.id) {
      out.push({ cue: now.type === 'impatient' ? 'guestHurry' : 'guest' });
      return;
    }
    if (was.phase === 'in' && now.phase === 'wait') out.push({ cue: 'order' });
    if (was.phase !== 'out' && now.phase === 'out') out.push({ cue: 'walkout' });
    if (warnings && now.phase === 'wait'
      && !low(was.left, was.patience) && low(now.left, now.patience)) out.push({ cue: 'impatient' });
  });

  b.dishes.forEach((now, i) => {
    const was = a.dishes[i];
    if (was.state === 'idle' && now.state === 'cooking') out.push({ cue: 'cook' });
    if (was.state === 'cooking' && now.state === 'ready' && warnings) out.push({ cue: 'ready' });
    if (was.state === 'ready' && now.state === 'burnt') out.push({ cue: 'burnt' });
    if (was.state === 'burnt' && now.state === 'idle') out.push({ cue: 'dispose' });
    if (now.nudgeUntil > was.nudgeUntil) out.push({ cue: 'refuse' });
    if (warnings && now.state === 'ready' && !spoiling(a, i) && spoiling(b, i)) out.push({ cue: 'spoiling' });
  });

  if (b.itemsServed > a.itemsServed) out.push({ cue: 'serve', n: b.itemsServed });
  if (b.guestsFullyServed > a.guestsFullyServed) out.push({ cue: 'orderDone', n: b.guestsFullyServed });
  return out;
}
