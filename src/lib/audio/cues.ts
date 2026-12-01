import type { AudioEngine } from './engine';
import { bell, noiseBurst, tone } from './voices';

/**
 * The sounds that mean the same thing in every game. Frequencies and levels are Baggage
 * Sort's where it has one. Nothing a resident must hear depends on energy above 3 kHz.
 */
export interface CueArgs {
  e: AudioEngine;
  at: number;
  /** The dry effects bus; `e.wet` is the same with the hall's echo. */
  out: GainNode;
  /** Loudness or impact, 0-1. */
  k: number;
  /** Position in a climbing run, from 1; or a size. */
  n: number;
}
export type Cue = (a: CueArgs) => void;

const PENT = [523.25, 587.33, 659.25, 783.99, 880];
const step = (n: number) => PENT[(Math.max(1, n) - 1) % PENT.length];

export const press: Cue = ({ e, at, out }) => {
  tone(e, out, at, 620, 0.07, 'triangle', 0.14, 0.003, 430);
  noiseBurst(e, out, at, 0.03, 'bandpass', 1200, 2, 0.06);
};

/** A touch that landed but does nothing. Neither right nor wrong. */
export const dull: Cue = ({ e, at, out }) => tone(e, out, at, 190, 0.09, 'sine', 0.16, 0.004, 130);

/** Not now, and no penalty. */
export const refuse: Cue = ({ e, at, out }) => {
  tone(e, out, at, 440, 0.11, 'triangle', 0.13);
  tone(e, out, at + 0.17, 440, 0.11, 'triangle', 0.13);
};

export const chime: Cue = ({ e, at, n }) => {
  bell(e, e.wet, at, step(n), 0.22);
  bell(e, e.wet, at + 0.11, step(n) * 1.5, 0.2);
};

export const note: Cue = ({ e, at, n }) => bell(e, e.wet, at, step(n), 0.18, 0.6);

export const wrong: Cue = ({ e, at }) => {
  tone(e, e.wet, at, 392, 0.24, 'triangle', 0.16);
  tone(e, e.wet, at + 0.17, 311.13, 0.34, 'triangle', 0.16);
};

export const fanfare: Cue = ({ e, at }) => {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(e, e.wet, at + i * 0.13, f, 0.22));
  [523.25, 659.25, 783.99].forEach((f) => bell(e, e.wet, at + 0.65, f, 0.16, 2));
};

/** A round that held: finished warmly, without the fanfare. */
export const warmClose: Cue = ({ e, at }) => {
  bell(e, e.wet, at, 392, 0.18, 1);
  [523.25, 659.25].forEach((f) => bell(e, e.wet, at + 0.22, f, 0.15, 1.6));
};

export const roundLost: Cue = ({ e, at }) => {
  [523.25, 440, 349.23].forEach((f, i) => tone(e, e.wet, at + i * 0.28, f, 0.5, 'triangle', 0.14, 0.02));
};

export const sparkle: Cue = ({ e, at }) => {
  [783.99, 987.77, 1174.66].forEach((f, i) => bell(e, e.wet, at + i * 0.07, f, 0.1, 0.5));
};

export const softBell: Cue = ({ e, at }) => bell(e, e.wet, at, 659.25, 0.17, 1.3);

export const swish: Cue = ({ e, at, out }) => noiseBurst(e, out, at, 0.28, 'bandpass', 2200, 1.2, 0.07, 450);

/** Something solid; `n` is its size, and a bigger one is lower. */
export const knock: Cue = ({ e, at, out, k, n }) => {
  const f = 240 - Math.min(5, n) * 24;
  tone(e, out, at, f * 1.5, 0.12, 'sine', 0.35 * k, 0.003, f * 0.7);
  noiseBurst(e, out, at, 0.05, 'lowpass', 900, 0.8, 0.22 * k);
};

/** A round's end, by its outcome (roundOutcome.ts). Spread into a game's cues. */
export const END_CUES = { clear: fanfare, hold: warmClose, fail: roundLost };
