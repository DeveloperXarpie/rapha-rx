import { murmur, rumble } from '../../../lib/audio/ambience';
import type { AudioEngine } from '../../../lib/audio/engine';
import { createLounge } from '../../../lib/audio/lounge';
import { createSoundCore, type SoundHooks } from '../../../lib/audio/soundCore';
import { bell, noiseBurst, tone } from '../../../lib/audio/voices';
import type { Size } from './geometry';

/**
 * Baggage Sort's sound: an airport hall, lounge music, the belts and the bags. Every level
 * and frequency is the approved prototype's (v4); `lifeLost` and `roundLost` are new.
 */
export interface BaggageSound {
  start(): void;
  pause(on: boolean): void;
  setEnabled(on: boolean): void;
  stop(): void;
  motor(running: boolean, speed: number): void;
  tick(): void;
  pick(): void;
  whoosh(): void;
  thud(size: Size, k?: number, rattle?: boolean): void;
  bin(size: Size, k?: number): void;
  chime(n: number): void;
  wrong(): void;
  lifeLost(): void;
  full(): void;
  fanfare(): void;
  roundLost(): void;
}

const LEVEL = { amb: 0.5, fx: 0.8, mus: 0.5 };
const PENT = [523.25, 587.33, 659.25, 783.99, 880];

/** The three-note airport announcement chime, far away in a big hall. */
function paChime(e: AudioEngine, at: number): void {
  const g = e.ctx.createGain();
  g.gain.value = 0.5;
  g.connect(e.buses.amb);
  e.reverbSend(g, 0.3);
  [523.25, 659.25, 783.99].forEach((f, i) => bell(e, g, at + i * 0.42, f, 0.16, 1.6));
}

/** Hall rumble, crowd murmur and the airport chime. Returns what stops its timers. */
function startAmbience(e: AudioEngine): () => void {
  rumble(e);
  const stopMurmur = murmur(e);

  let chimeTimer: ReturnType<typeof setTimeout>;
  const scheduleChime = (ms: number) => {
    chimeTimer = setTimeout(() => {
      if (e.ctx.state === 'running') paChime(e, e.ctx.currentTime);
      scheduleChime(26000 + Math.random() * 20000);
    }, ms);
  };
  scheduleChime(7000);

  return () => {
    stopMurmur();
    clearTimeout(chimeTimer);
  };
}

interface Motor {
  motorGain: GainNode;
  motorOscs: { o: OscillatorNode; base: number }[];
}

function startMotor(e: AudioEngine): Motor {
  const { ctx } = e;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 170;
  const motorGain = ctx.createGain();
  motorGain.gain.value = 0;
  const parts: [number, OscillatorType, number][] = [[46, 'sawtooth', 0.5], [92, 'square', 0.12], [47.3, 'sawtooth', 0.4]];
  const motorOscs = parts.map(([base, type, level]) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = base;
    g.gain.value = level;
    o.connect(g);
    g.connect(lp);
    o.start();
    return { o, base };
  });
  lp.connect(motorGain);
  motorGain.connect(e.buses.fx);
  return { motorGain, motorOscs };
}

export function createBaggageSound(hooks?: SoundHooks): BaggageSound {
  let motor: Motor | null = null;
  const core = createSoundCore(LEVEL, (e) => {
    const stopAmbience = startAmbience(e);
    const lounge = createLounge(e);
    lounge.start();
    motor = startMotor(e);
    return [stopAmbience, () => lounge.stop(), () => { motor = null; }];
  }, hooks);
  const { fx } = core;

  const sound: BaggageSound = {
    start: core.start,
    pause: core.pause,
    setEnabled: core.setEnabled,
    stop: core.stop,

    motor(running, speed) {
      const e = core.engine();
      if (!e || !motor) return;
      const t = e.ctx.currentTime;
      motor.motorGain.gain.setTargetAtTime(running ? 0.05 + (speed / 200) * 0.05 : 0, t, 0.25);
      for (const m of motor.motorOscs) m.o.frequency.setTargetAtTime(m.base * (0.75 + speed / 250), t, 0.3);
    },
    tick: () => fx((e, t, out) => {
      noiseBurst(e, out, t, 0.03, 'bandpass', 1500, 3, 0.05);
      tone(e, out, t, 130, 0.05, 'sine', 0.03);
    }),
    pick: () => fx((e, t, out) => {
      tone(e, out, t, 1700, 0.03, 'triangle', 0.05);
      noiseBurst(e, out, t, 0.16, 'bandpass', 600, 1.5, 0.08, 2400);
    }),
    whoosh: () => fx((e, t, out) => noiseBurst(e, out, t, 0.28, 'bandpass', 2200, 1.2, 0.07, 450)),
    thud: (size, k = 1, rattle = true) => fx((e, t, out) => {
      const f = 150 - size * 24;
      tone(e, out, t, f * 1.7, 0.18, 'sine', 0.5 * k, 0.003, f * 0.55);
      noiseBurst(e, out, t, 0.09, 'lowpass', 1000 - size * 150, 0.8, 0.35 * k);
      if (!rattle) return;
      [0.03, 0.06, 0.1].forEach((d, i) =>
        noiseBurst(e, out, t + d, 0.02, 'bandpass', 2800, 4, (0.07 * k) / (i + 1)));
    }),
    bin: (size, k = 1) => fx((e, t) => {
      const m = 1 - size * 0.08;
      sound.thud(size, k, false);
      [380, 1020, 1690].forEach((f, i) => tone(e, e.wet, t, f * m, 0.4 - i * 0.1, 'sine', 0.07 * k, 0.002));
    }),
    chime: (n) => fx((e, t) => {
      const base = PENT[(n - 1) % PENT.length];
      bell(e, e.wet, t, base, 0.22);
      bell(e, e.wet, t + 0.11, base * 1.5, 0.2);
    }),
    wrong: () => fx((e, t) => {
      tone(e, e.wet, t, 392, 0.24, 'triangle', 0.16);
      tone(e, e.wet, t + 0.17, 311.13, 0.34, 'triangle', 0.16);
    }),
    lifeLost: () => fx((e, t, out) => {
      sound.wrong();
      tone(e, out, t, 70, 0.15, 'sine', 0.3, 0.01);
    }),
    full: () => fx((e, t, out) => {
      tone(e, out, t, 440, 0.11, 'triangle', 0.13);
      tone(e, out, t + 0.17, 440, 0.11, 'triangle', 0.13);
    }),
    fanfare: () => fx((e, t) => {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(e, e.wet, t + i * 0.13, f, 0.22));
      [523.25, 659.25, 783.99].forEach((f) => bell(e, e.wet, t + 0.65, f, 0.16, 2));
      paChime(e, t + 2.2);
    }),
    roundLost: () => fx((e, t) => {
      [523.25, 440, 349.23].forEach((f, i) => tone(e, e.wet, t + i * 0.28, f, 0.5, 'triangle', 0.14, 0.02));
    }),
  };
  return sound;
}
