import type { AudioEngine } from './engine';

/** The synth voices, from the approved Baggage Sort prototype (v4). `at` is context time. */

export const midiHz = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

export function tone(
  e: AudioEngine, dest: AudioNode, at: number, freq: number, dur: number, type: OscillatorType,
  peak: number, attack = 0.005, endFreq?: number,
): void {
  const o = e.ctx.createOscillator();
  const g = e.ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(peak, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g);
  g.connect(dest);
  o.start(at);
  o.stop(at + dur + 0.05);
}

export function noiseBurst(
  e: AudioEngine, dest: AudioNode, at: number, dur: number, type: BiquadFilterType,
  freq: number, q: number, peak: number, endFreq?: number,
): void {
  const s = e.ctx.createBufferSource();
  const f = e.ctx.createBiquadFilter();
  const g = e.ctx.createGain();
  s.buffer = e.noise.white;
  f.type = type;
  f.frequency.setValueAtTime(freq, at);
  f.Q.value = q;
  if (endFreq) f.frequency.exponentialRampToValueAtTime(endFreq, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(peak, at + Math.min(0.01, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  s.connect(f);
  f.connect(g);
  g.connect(dest);
  s.start(at, Math.random() * 1.5);
  s.stop(at + dur + 0.05);
}

export function bell(e: AudioEngine, dest: AudioNode, at: number, freq: number, peak: number, len = 1.2): void {
  tone(e, dest, at, freq, len, 'sine', peak, 0.004);
  tone(e, dest, at, freq * 2.01, len * 0.5, 'sine', peak * 0.35, 0.004);
  tone(e, dest, at, freq * 3.02, len * 0.3, 'sine', peak * 0.12, 0.004);
}

export function epiano(e: AudioEngine, bus: GainNode, at: number, freq: number, dur: number, peak: number): void {
  const car = e.ctx.createOscillator();
  const mod = e.ctx.createOscillator();
  const mg = e.ctx.createGain();
  const g = e.ctx.createGain();
  car.type = 'sine';
  mod.type = 'sine';
  car.frequency.value = freq;
  mod.frequency.value = freq;
  mg.gain.setValueAtTime(freq * 1.2, at);
  mg.gain.exponentialRampToValueAtTime(freq * 0.08, at + 0.6);
  mod.connect(mg);
  mg.connect(car.frequency);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(peak, at + 0.012);
  g.gain.exponentialRampToValueAtTime(peak * 0.35, at + 0.5);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  car.connect(g);
  g.connect(bus);
  for (const o of [car, mod]) {
    o.start(at);
    o.stop(at + dur + 0.05);
  }
}

export function bass(e: AudioEngine, bus: GainNode, at: number, freq: number, dur: number, peak: number): void {
  const o = e.ctx.createOscillator();
  const lp = e.ctx.createBiquadFilter();
  const g = e.ctx.createGain();
  o.type = 'triangle';
  o.frequency.value = freq;
  lp.type = 'lowpass';
  lp.frequency.value = 400;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(peak, at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(lp);
  lp.connect(g);
  g.connect(bus);
  o.start(at);
  o.stop(at + dur + 0.05);
}

export function vibe(e: AudioEngine, bus: GainNode, at: number, freq: number, peak: number): void {
  const o = e.ctx.createOscillator();
  const g = e.ctx.createGain();
  const trem = e.ctx.createOscillator();
  const tg = e.ctx.createGain();
  o.type = 'sine';
  o.frequency.value = freq;
  trem.frequency.value = 5.5;
  tg.gain.value = 0.02;
  trem.connect(tg);
  tg.connect(g.gain);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.linearRampToValueAtTime(peak, at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 1.4);
  o.connect(g);
  g.connect(bus);
  for (const x of [o, trem]) {
    x.start(at);
    x.stop(at + 1.5);
  }
}

export function brush(e: AudioEngine, bus: GainNode, at: number, peak: number): void {
  noiseBurst(e, bus, at, 0.09, 'highpass', 6500, 0.7, peak);
}
