import type { AudioEngine } from './engine';

/** Room rumble: looped brown noise under a low-pass. */
export function rumble(e: AudioEngine, hz = 220, level = 0.1): void {
  const src = e.ctx.createBufferSource();
  src.buffer = e.noise.brown;
  src.loop = true;
  const lp = e.ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = hz;
  const g = e.ctx.createGain();
  g.gain.value = level;
  src.connect(lp);
  lp.connect(g);
  g.connect(e.buses.amb);
  src.start();
}

/** Crowd murmur: noise through moving voice-like bands. Returns what stops its timer. */
export function murmur(e: AudioEngine, level = 0.1): () => void {
  const { ctx } = e;
  const babble = ctx.createBufferSource();
  babble.buffer = e.noise.white;
  babble.loop = true;
  const crowd = ctx.createGain();
  crowd.gain.value = level;
  crowd.connect(e.buses.amb);
  e.reverbSend(crowd, 0.08);
  const bands = [450, 950, 1650].map((hz) => {
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = hz;
    f.Q.value = 5;
    const g = ctx.createGain();
    g.gain.value = 0.3;
    babble.connect(f);
    f.connect(g);
    g.connect(crowd);
    return { f, g, hz };
  });
  babble.start();
  const timer = setInterval(() => {
    const t = ctx.currentTime;
    for (const b of bands) {
      b.g.gain.setTargetAtTime(Math.pow(Math.random(), 2) * 0.8, t, 0.07);
      b.f.frequency.setTargetAtTime(b.hz * (0.85 + Math.random() * 0.3), t, 0.1);
    }
  }, 130);
  return () => clearInterval(timer);
}

/** Calls `play` every so often while the context runs. Returns what stops it. */
export function occasionally(e: AudioEngine, minMs: number, spreadMs: number, play: () => void): () => void {
  let timer: ReturnType<typeof setTimeout>;
  const again = () => {
    timer = setTimeout(() => {
      if (e.ctx.state === 'running') play();
      again();
    }, minMs + Math.random() * spreadMs);
  };
  again();
  return () => clearTimeout(timer);
}
