import type { AudioEngine } from './engine';
import { bass, brush, epiano, midiHz, vibe } from './voices';

/** Soft lounge music: electric piano chords, round bass, a few vibraphone notes, brushes. */

export const LOUNGE_BPM = 84;
const BEAT = 60 / LOUNGE_BPM;

/** One bar each: bass root, chord voicing (MIDI). */
export const SONG: readonly [number, readonly number[]][] = [
  [48, [64, 67, 71, 74]], [45, [64, 67, 69, 72]], [50, [65, 69, 72, 76]], [43, [65, 67, 71, 74]],
  [52, [62, 67, 71, 74]], [45, [61, 64, 67, 71]], [50, [65, 69, 72, 74]], [43, [62, 65, 67, 71]],
];
export const VIBE_SCALE: readonly number[] = [60, 62, 64, 67, 69, 72, 74, 76, 79];
const VIBE_START = 72;
const VIBE_STEPS = [-2, -1, -1, 1, 1, 2];

export interface NoteEvent {
  voice: 'epiano' | 'bass' | 'vibe' | 'brush';
  /** Beats from the bar's start. */
  beat: number;
  midi: readonly number[];
  vel: number;
  /** Beats. */
  dur: number;
}

/** One bar's notes. `lastVibe` is the melody's previous note, which the next steps from. */
export function loungeBar(bar: number, rng: () => number, lastVibe = VIBE_START): NoteEvent[] {
  const [root, chord] = SONG[bar % SONG.length];
  const notes: NoteEvent[] = [
    { voice: 'epiano', beat: 0, midi: chord, vel: 0.035, dur: 1.9 },
    { voice: 'epiano', beat: 2.5, midi: chord, vel: 0.022, dur: 1.3 },
    { voice: 'bass', beat: 0, midi: [root], vel: 0.16, dur: 1.8 },
    { voice: 'bass', beat: 2, midi: [root + 7], vel: 0.16, dur: 1.6 },
  ];
  for (let e = 0; e < 8; e++) {
    const off = e % 2 === 1;
    notes.push({ voice: 'brush', beat: e / 2 + (off ? 0.08 : 0), midi: [], vel: off ? 0.012 : 0.02, dur: 0 });
  }
  if (bar % 2 === 1 || rng() < 0.4) {
    let at = Math.max(0, VIBE_SCALE.indexOf(lastVibe));
    for (let e = 0; e < 8; e++) {
      if (rng() >= 0.28) continue;
      const move = VIBE_STEPS[Math.floor(rng() * VIBE_STEPS.length)];
      at = Math.max(0, Math.min(VIBE_SCALE.length - 1, at + move));
      notes.push({ voice: 'vibe', beat: e / 2, midi: [VIBE_SCALE[at]], vel: 0.06, dur: 0 });
    }
  }
  return notes;
}

function play(e: AudioEngine, n: NoteEvent, barAt: number): void {
  const at = barAt + n.beat * BEAT;
  const bus = e.buses.mus;
  switch (n.voice) {
    case 'epiano': n.midi.forEach((m) => epiano(e, bus, at, midiHz(m), n.dur * BEAT, n.vel)); break;
    case 'bass': bass(e, bus, at, midiHz(n.midi[0]), n.dur * BEAT, n.vel); break;
    case 'vibe': vibe(e, bus, at, midiHz(n.midi[0]), n.vel); break;
    case 'brush': brush(e, bus, at, n.vel); break;
  }
}

/** Schedules bars a little ahead of the context's clock, which stops when it is suspended. */
export function createLounge(e: AudioEngine): { start(): void; stop(): void } {
  let timer: ReturnType<typeof setInterval> | undefined;
  return {
    start() {
      if (timer !== undefined) return;
      let bar = 0;
      let next = e.ctx.currentTime + 0.3;
      let lastVibe = VIBE_START;
      timer = setInterval(() => {
        if (e.ctx.state !== 'running') return;
        while (next < e.ctx.currentTime + 0.5) {
          const notes = loungeBar(bar, Math.random, lastVibe);
          for (const n of notes) {
            play(e, n, next);
            if (n.voice === 'vibe') lastVibe = n.midi[0];
          }
          bar++;
          next += BEAT * 4;
        }
      }, 120);
    },
    stop() {
      clearInterval(timer);
      timer = undefined;
    },
  };
}
