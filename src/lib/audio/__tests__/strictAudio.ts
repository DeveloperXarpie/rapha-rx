/** A fake Web Audio that refuses what a browser refuses, and counts what it is asked to play. */
const finite = (v: number, what: string) => {
  if (!Number.isFinite(v)) throw new TypeError(`${what} is not finite: ${v}`);
};

class Param {
  value: number;
  constructor(value = 0) { this.value = value; }
  private set(v: number, at: number) {
    finite(v, 'value');
    finite(at, 'time');
    if (at < 0) throw new RangeError(`time ${at}`);
    this.value = v;
  }
  setValueAtTime(v: number, at: number) { this.set(v, at); }
  setTargetAtTime(v: number, at: number, tau: number) {
    if (!(tau >= 0)) throw new RangeError(`time constant ${tau}`);
    this.set(v, at);
  }
  linearRampToValueAtTime(v: number, at: number) { this.set(v, at); }
  exponentialRampToValueAtTime(v: number, at: number) {
    if (v === 0) throw new RangeError('an exponential ramp cannot reach 0');
    this.set(v, at);
  }
  cancelScheduledValues(at: number) { finite(at, 'time'); }
}

class Node {
  gain = new Param(1);
  frequency = new Param();
  playbackRate = new Param(1);
  Q = new Param();
  type = '';
  buffer: unknown = null;
  loop = false;
  loopStart = 0;
  loopEnd = 0;
  targets: unknown[] = [];
  private owner: StrictContext;
  constructor(owner: StrictContext) { this.owner = owner; }
  connect(to: unknown) { this.targets.push(to); return to; }
  start(at = 0) {
    finite(at, 'start');
    if (at < 0) throw new RangeError(`start ${at}`);
    this.owner.starts.push(at);
  }
  stop(at = 0) { finite(at, 'stop'); }
}

export class StrictContext {
  state = 'running';
  currentTime = 5;
  sampleRate = 100;
  /** The time of everything told to sound. */
  starts: number[] = [];
  closes = 0;
  onstatechange: (() => void) | null = null;
  destination = new Node(this);
  createGain() { return new Node(this); }
  createOscillator() { return new Node(this); }
  createBufferSource() { return new Node(this); }
  createBiquadFilter() { return new Node(this); }
  createConvolver() { return new Node(this); }
  createBuffer(_channels: number, length: number) {
    return { getChannelData: () => new Float32Array(length) };
  }
  decodeAudioData() { return Promise.resolve({ duration: 1.4 }); }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
  resume() { this.state = 'running'; this.onstatechange?.(); return Promise.resolve(); }
  close() { this.closes++; this.state = 'closed'; return Promise.resolve(); }
}

export function strictHooks(state = 'running') {
  const made: StrictContext[] = [];
  return {
    made,
    hooks: {
      createContext: () => {
        const c = new StrictContext();
        c.state = state;
        made.push(c);
        return c as unknown as AudioContext;
      },
      onTouch: () => () => {},
    },
  };
}
