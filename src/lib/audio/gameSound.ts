import type { AudioEngine } from './engine';
import type { CueArgs } from './cues';
import { createSoundCore, type Levels, type SoundHooks } from './soundCore';
import { loadSamples, type SampleId, type SampleSet } from './samples';

/** One game's sounds. Cue names are the game's own; `GameSound.play` is typed by them. */
export interface SoundSpec<C extends string, L extends string = never> {
  samples?: readonly SampleId[];
  cues: Record<C, (a: CueArgs, samples: SampleSet) => void>;
  /**
   * A sound that runs the whole round, silent until asked for. Built again if one of the
   * game's clips arrives later, so it returns what stops it.
   */
  loops?: Record<L, (e: AudioEngine, out: GainNode, samples: SampleSet) => () => void>;
  /** Background. Returns what stops its timers. */
  ambience?: (e: AudioEngine) => (() => void)[];
}

export interface PlayOptions {
  /** Seconds from now on the sound's own clock, so a pause holds it. */
  delay?: number;
  k?: number;
  n?: number;
}

export interface GameSound<C extends string, L extends string = never> {
  start(): void;
  pause(on: boolean): void;
  setEnabled(on: boolean): void;
  stop(): void;
  play(cue: C, opts?: PlayOptions): void;
  /** Sets a loop's level, 0-1. */
  loop(name: L, level: number): void;
  /** Raises a loop for a moment; call it again to keep it going. */
  pulse(name: L, level: number): void;
  fadeAmbience(): void;
}

const LEVELS: Levels = { amb: 0.4, fx: 0.8, mus: 0.5 };

export function createGameSound<C extends string, L extends string = never>(
  spec: SoundSpec<C, L>, hooks?: SoundHooks,
): GameSound<C, L> {
  let samples: SampleSet = {};
  let gains: Partial<Record<L, GainNode>> = {};

  const core = createSoundCore(LEVELS, (e) => {
    const set: SampleSet = {};
    let live = true;
    samples = set;
    gains = {};

    const names = Object.keys(spec.loops ?? {}) as L[];
    const stopLoop: Partial<Record<L, () => void>> = {};
    const build = (name: L) => {
      stopLoop[name]?.();
      stopLoop[name] = spec.loops![name](e, gains[name]!, set);
    };
    for (const name of names) {
      const g = e.ctx.createGain();
      g.gain.value = 0;
      g.connect(e.buses.fx);
      gains[name] = g;
      build(name);
    }
    loadSamples(e.ctx, spec.samples ?? [], set, () => { if (live) names.forEach(build); });

    return [() => { live = false; }, ...(spec.ambience?.(e) ?? [])];
  }, hooks);

  return {
    start: core.start,
    pause: core.pause,
    setEnabled: core.setEnabled,
    stop: core.stop,
    play(cue, { delay = 0, k = 1, n = 1 } = {}) {
      core.fx((e, at, out) => spec.cues[cue]({ e, at: at + delay, out, k, n }, samples));
    },
    loop(name, level) {
      const e = core.engine();
      if (e) gains[name]?.gain.setTargetAtTime(level, e.ctx.currentTime, 0.15);
    },
    pulse(name, level) {
      const e = core.engine();
      const gain = gains[name]?.gain;
      if (!e || !gain) return;
      const t = e.ctx.currentTime;
      gain.cancelScheduledValues(t);
      gain.setTargetAtTime(level, t, 0.03);
      gain.setTargetAtTime(0, t + 0.09, 0.05);
    },
    fadeAmbience() {
      const e = core.engine();
      if (e) e.buses.amb.gain.setTargetAtTime(0, e.ctx.currentTime, 0.4);
    },
  };
}
