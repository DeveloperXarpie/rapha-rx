import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { createBaggageSound } from '../sound';

/** Just enough of Web Audio to start the sound and watch what stop() does to it. */
class FakeParam {
  value: number;
  constructor(value = 0) { this.value = value; }
  setValueAtTime(v: number) { this.value = v; }
  setTargetAtTime(v: number) { this.value = v; }
  linearRampToValueAtTime(v: number) { this.value = v; }
  exponentialRampToValueAtTime(v: number) { this.value = v; }
  cancelScheduledValues() {}
}

class FakeNode {
  gain = new FakeParam(1);
  frequency = new FakeParam();
  Q = new FakeParam();
  type = '';
  buffer: unknown = null;
  loop = false;
  targets: unknown[] = [];
  connect(to: unknown) { this.targets.push(to); return to; }
  disconnect() {}
  start() {}
  stop() {}
}

class FakeContext {
  state = 'running';
  currentTime = 0;
  sampleRate = 100;
  destination = new FakeNode();
  gains: FakeNode[] = [];
  sources = 0;
  closes = 0;
  createGain() { const n = new FakeNode(); this.gains.push(n); return n; }
  createOscillator() { this.sources++; return new FakeNode(); }
  createBufferSource() { this.sources++; return new FakeNode(); }
  createBiquadFilter() { return new FakeNode(); }
  createConvolver() { return new FakeNode(); }
  createBuffer(_channels: number, length: number) {
    return { getChannelData: () => new Float32Array(length) };
  }
  suspend() { this.state = 'suspended'; return Promise.resolve(); }
  /** False while the browser does not count the touch as the user's say-so. */
  allowed = true;
  resume() { if (this.allowed) this.state = 'running'; return Promise.resolve(); }
  close() { this.closes++; this.state = 'closed'; return Promise.resolve(); }
  /** Everything wired straight to the speakers, and everything wired straight to that. */
  master() { return this.gains.find((g) => g.targets.includes(this.destination))!; }
  buses() { const m = this.master(); return this.gains.filter((g) => g.targets.includes(m)); }
}

function setup(state = 'running') {
  const made: FakeContext[] = [];
  const listeners = new Map<string, () => void>();
  const sound = createBaggageSound({
    createContext: () => {
      const c = new FakeContext();
      c.state = state;
      made.push(c);
      return c as unknown as AudioContext;
    },
    onTouch: (fn) => {
      listeners.set('touch', fn);
      return () => listeners.delete('touch');
    },
  });
  return { sound, made, touch: () => listeners.get('touch')?.(), waiting: () => listeners.has('touch') };
}

describe('createBaggageSound', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('makes no context until it starts, and ignores effects before that', () => {
    const { sound, made } = setup();
    sound.pick();
    sound.motor(true, 80);
    expect(made).toHaveLength(0);
  });

  it('stop() is idempotent and silences every bus', () => {
    const { sound, made } = setup();
    sound.start();
    const ctx = made[0];
    expect(ctx.buses().length).toBeGreaterThanOrEqual(3);
    sound.stop();
    sound.stop();
    expect(ctx.closes).toBe(1);
    for (const bus of ctx.buses()) expect(bus.gain.value).toBe(0);
    expect(ctx.master().gain.value).toBe(0);
  });

  it('schedules nothing after stop', () => {
    const { sound, made } = setup();
    sound.start();
    sound.stop();
    const before = made[0].sources;
    vi.advanceTimersByTime(120_000);
    sound.pick(); sound.wrong(); sound.fanfare(); sound.tick();
    expect(made[0].sources).toBe(before);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('starts afresh after a stop', () => {
    const { sound, made } = setup();
    sound.start(); sound.stop(); sound.start();
    expect(made).toHaveLength(2);
    expect(made[1].closes).toBe(0);
  });

  it('mutes and unmutes the master, and remembers it from before the start', () => {
    const { sound, made } = setup();
    sound.setEnabled(false);
    sound.start();
    expect(made[0].master().gain.value).toBe(0);
    sound.setEnabled(true);
    expect(made[0].master().gain.value).toBe(1);
  });

  it('suspends on pause and resumes after', () => {
    const { sound, made } = setup();
    sound.start();
    sound.pause(true);
    expect(made[0].state).toBe('suspended');
    sound.pause(false);
    expect(made[0].state).toBe('running');
  });

  it('plays no airport chime while paused', () => {
    const { sound, made } = setup();
    sound.start();
    sound.pause(true);
    const before = made[0].sources;
    vi.advanceTimersByTime(200_000);
    expect(made[0].sources).toBe(before);
  });

  it('stays silent when a touch arrives during a pause', () => {
    const { sound, made, touch } = setup('suspended');
    sound.start();
    sound.pause(true);
    touch();
    expect(made[0].state).toBe('suspended');
  });

  it('waits for a touch when the browser blocks audio, and stops waiting on stop', () => {
    const { sound, made, touch, waiting } = setup('suspended');
    sound.start();
    expect(waiting()).toBe(true);
    touch();
    expect(made[0].state).toBe('running');
    sound.stop();
    expect(waiting()).toBe(false);
  });

  it('keeps waiting when a touch is not yet enough, and stops waiting once it plays', () => {
    const { sound, made, touch, waiting } = setup('suspended');
    sound.start();
    made[0].allowed = false;
    touch(); // the finger going down
    expect(made[0].state).toBe('suspended');
    expect(waiting()).toBe(true);
    made[0].allowed = true;
    touch(); // the finger lifting
    expect(made[0].state).toBe('running');
    touch();
    expect(waiting()).toBe(false);
  });

  it('survives a browser without Web Audio', () => {
    const sound = createBaggageSound({ createContext: () => null, onTouch: () => () => {} });
    expect(() => { sound.start(); sound.pick(); sound.pause(true); sound.stop(); }).not.toThrow();
  });
});
