/**
 * The shared synth engine: one context's master, buses, reverb and noise. Everything is
 * synthesised with Web Audio, so there are no audio files. Levels are the approved Baggage
 * Sort prototype's (v4); a game sets its own bus levels.
 */

export interface AudioEngine {
  ctx: BaseAudioContext;
  master: GainNode;
  /** Ambience, music, effects. */
  buses: { amb: GainNode; mus: GainNode; fx: GainNode };
  /** The reverb's return. */
  echo: GainNode;
  /** Effects that want the hall's echo play into this; it feeds `fx` and the reverb. */
  wet: GainNode;
  /** Sends a share of a node's signal to the reverb. */
  reverbSend(from: AudioNode, amount: number): void;
  noise: { white: AudioBuffer; brown: AudioBuffer };
}

const REVERB_SECONDS = 1.3;
const REVERB_DECAY = 3.5;
const REVERB_RETURN = 0.18;

function makeNoise(ctx: BaseAudioContext, seconds: number, brown: boolean): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const d = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    last = (last + 0.02 * w) / 1.02;
    d[i] = brown ? last * 3.5 : w;
  }
  return buffer;
}

function makeImpulse(ctx: BaseAudioContext): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * REVERB_SECONDS);
  const buffer = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buffer.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, REVERB_DECAY);
  }
  return buffer;
}

export function createEngine(ctx: BaseAudioContext): AudioEngine {
  const into = (dest: AudioNode, level = 1) => {
    const g = ctx.createGain();
    g.gain.value = level;
    g.connect(dest);
    return g;
  };
  const master = into(ctx.destination);
  const buses = { amb: into(master), mus: into(master), fx: into(master) };

  const reverb = ctx.createConvolver();
  reverb.buffer = makeImpulse(ctx);
  const echo = into(master, REVERB_RETURN);
  reverb.connect(echo);
  const reverbSend = (from: AudioNode, amount: number) => { from.connect(into(reverb, amount)); };

  const wet = into(buses.fx);
  reverbSend(wet, 0.1);
  reverbSend(buses.mus, 0.06);

  return {
    ctx, master, buses, echo, wet, reverbSend,
    noise: { white: makeNoise(ctx, 2, false), brown: makeNoise(ctx, 4, true) },
  };
}
