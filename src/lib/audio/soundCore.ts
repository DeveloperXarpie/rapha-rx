import { createEngine, type AudioEngine } from './engine';

/**
 * One board's sound lifecycle: the context, the touch that unlocks it, pause, mute and stop.
 * Every game's sound is built on this, so they cannot drift apart.
 */
export interface SoundHooks {
  /** Null where the browser has no Web Audio. */
  createContext: () => AudioContext | null;
  /** Calls back on every touch, down and up, until the returned function cancels it. */
  onTouch: (fn: () => void) => () => void;
}

const BROWSER_HOOKS: SoundHooks = {
  createContext: () => {
    const w = window as typeof window & { webkitAudioContext?: typeof AudioContext };
    const AC = w.AudioContext ?? w.webkitAudioContext;
    return AC ? new AC() : null;
  },
  onTouch: (fn) => {
    // A finger going down does not count as the user's say-so for audio; lifting it does.
    const types = ['pointerdown', 'pointerup', 'touchend'];
    types.forEach((type) => window.addEventListener(type, fn, true));
    return () => types.forEach((type) => window.removeEventListener(type, fn, true));
  },
};

export interface Levels { amb: number; mus: number; fx: number }

/** `at` is context time; `out` is the dry effects bus. */
export type Effect = (e: AudioEngine, at: number, out: GainNode) => void;

/** A cue asked for while the context is still waking plays if it wakes this soon. */
const WAKE_MS = 400;

export interface SoundCore {
  start(): void;
  pause(on: boolean): void;
  setEnabled(on: boolean): void;
  stop(): void;
  /** Plays an effect now; dropped while paused, stopped or never started. */
  fx(effect: Effect): void;
  /** The running engine, for loops that set their own levels. */
  engine(): AudioEngine | null;
}

/** `setup` builds the background and returns what stops it. */
export function createSoundCore(
  levels: Levels, setup: (e: AudioEngine) => (() => void)[], hooks: SoundHooks = BROWSER_HOOKS,
): SoundCore {
  let run: { ctx: AudioContext; e: AudioEngine; stops: (() => void)[] } | null = null;
  let enabled = true;
  let paused = false;
  let waking: { effect: Effect; at: number }[] = [];

  const applyPause = () => {
    if (!run) return;
    void (paused ? run.ctx.suspend() : run.ctx.resume()).catch(() => undefined);
  };
  const playNow = (effect: Effect) => {
    if (run) effect(run.e, run.ctx.currentTime, run.e.buses.fx);
  };

  return {
    start() {
      if (run) return;
      const ctx = hooks.createContext();
      if (!ctx) return;
      const e = createEngine(ctx);
      e.master.gain.value = enabled ? 1 : 0;
      e.buses.amb.gain.value = levels.amb;
      e.buses.mus.gain.value = levels.mus;
      e.buses.fx.gain.value = levels.fx;
      run = { ctx, e, stops: setup(e) };
      // A suspended context's clock stands still, so cues scheduled on it would all sound
      // together the moment it wakes. They wait here instead, and stale ones are dropped.
      ctx.onstatechange = () => {
        if (ctx.state !== 'running' || paused) return;
        const now = Date.now();
        const due = waking;
        waking = [];
        for (const w of due) if (now - w.at <= WAKE_MS) playNow(w.effect);
      };
      if (ctx.state === 'suspended') {
        // Blocked until a touch. A touch can be refused, so keep asking until it plays.
        const cancel = hooks.onTouch(() => {
          if (ctx.state === 'running') cancel();
          else if (!paused) applyPause();
        });
        run.stops.push(cancel);
      } else if (paused) {
        applyPause();
      }
    },
    pause(on) {
      if (paused === on) return;
      paused = on;
      if (on) waking = [];
      applyPause();
    },
    setEnabled(on) {
      enabled = on;
      if (run) run.e.master.gain.setTargetAtTime(on ? 1 : 0, run.ctx.currentTime, 0.05);
    },
    stop() {
      if (!run) return;
      const { ctx, e, stops } = run;
      run = null;
      waking = [];
      ctx.onstatechange = null;
      stops.forEach((s) => s());
      for (const g of [e.master, e.echo, ...Object.values(e.buses)]) {
        g.gain.cancelScheduledValues(ctx.currentTime);
        g.gain.setValueAtTime(0, ctx.currentTime);
      }
      void ctx.close().catch(() => undefined);
    },
    fx(effect) {
      if (!run || paused) return;
      if (run.ctx.state === 'running') {
        playNow(effect);
        return;
      }
      const now = Date.now();
      waking = [...waking.filter((w) => now - w.at <= WAKE_MS), { effect, at: now }];
    },
    engine: () => run?.e ?? null,
  };
}
