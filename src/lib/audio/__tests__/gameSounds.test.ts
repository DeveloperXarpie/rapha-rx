import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { MARKET_SOUNDS } from '../../../games/memory/MarketMemory/sound';
import { STATION_SOUNDS } from '../../../games/memory/TrainYard/sound';
import { SPOT_SOUNDS } from '../../../games/attention/SpotFocus/sound';
import { TIFFIN_SOUNDS } from '../../../games/executive/ServeTheGuests/sound';
import { FISH_SOUNDS } from '../../../games/executive/ClearTheWay/sound';
import { SOUND_DECISIONS } from '../decisions';
import { createGameSound, type SoundSpec } from '../gameSound';
import { SAMPLES } from '../samples';
import { strictHooks } from './strictAudio';

type AnySpec = SoundSpec<string, string>;
const GAMES: [string, AnySpec, string[]][] = [
  ['memory/MarketMemory', MARKET_SOUNDS as AnySpec, ['index.tsx']],
  ['memory/TrainYard', STATION_SOUNDS as AnySpec, ['index.tsx']],
  ['attention/SpotFocus', SPOT_SOUNDS as AnySpec, ['index.tsx']],
  ['executive/ServeTheGuests', TIFFIN_SOUNDS as AnySpec, ['index.tsx', 'sound.ts']],
  ['executive/ClearTheWay', FISH_SOUNDS as AnySpec, ['index.tsx']],
];
const root = process.cwd();

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe.each(GAMES)('%s', (dir, spec, files) => {
  it('sounds every cue, from stand-ins alone, at the time asked for', () => {
    const { hooks, made } = strictHooks();
    const sound = createGameSound(spec, hooks);
    sound.start();
    for (const cue of Object.keys(spec.cues)) {
      for (const n of [1, 6, 40]) {
        const before = made[0].starts.length;
        sound.play(cue, { n, k: 0.5, delay: 2 });
        const played = made[0].starts.slice(before);
        expect(played.length, cue).toBeGreaterThan(0);
        for (const at of played) expect(at, cue).toBeGreaterThanOrEqual(7);
      }
    }
    sound.stop();
  });

  it('plays every cue it defines', () => {
    const source = files.map((f) => readFileSync(join(root, 'src/games', dir, f), 'utf8')).join('\n')
      // A cue's own definition is not a use of it.
      .replace(/export type \w+Cue =[^;]+;/g, '');
    // A round's end plays its outcome by value.
    const byOutcome = ['clear', 'hold', 'fail'];
    for (const cue of Object.keys(spec.cues)) {
      if (!byOutcome.includes(cue)) expect(source, cue).toContain(`'${cue}'`);
    }
    for (const loop of Object.keys(spec.loops ?? {})) {
      expect(source, loop).toMatch(new RegExp(`(loop|pulse)\\('${loop}'`));
    }
  });

  it('leaves no timer and no sound after stop', () => {
    const { hooks, made } = strictHooks();
    const sound = createGameSound(spec, hooks);
    sound.start();
    sound.stop();
    const before = made[0].starts.length;
    for (const cue of Object.keys(spec.cues)) sound.play(cue);
    vi.advanceTimersByTime(60_000);
    expect(made[0].starts.length).toBe(before);
    expect(vi.getTimerCount()).toBe(0);
    expect(made[0].closes).toBe(1);
  });
});

describe('createGameSound', () => {
  const spec: SoundSpec<'a'> = { cues: { a: ({ e, at }) => e.ctx.createOscillator().start(at) } };

  it('drops a cue while paused', () => {
    const { hooks, made } = strictHooks();
    const sound = createGameSound(spec, hooks);
    sound.start();
    sound.pause(true);
    sound.play('a');
    sound.pause(false);
    expect(made[0].starts).toEqual([]);
  });

  it('drops a lone cue if the context wakes long after', () => {
    const { hooks, made } = strictHooks('suspended');
    const sound = createGameSound(spec, hooks);
    sound.start();
    sound.play('a');
    vi.advanceTimersByTime(1000);
    void made[0].resume();
    expect(made[0].starts).toEqual([]);
  });

  it('plays a cue late if the context wakes soon, and not if it wakes long after', () => {
    const { hooks, made } = strictHooks('suspended');
    const sound = createGameSound(spec, hooks);
    sound.start();
    sound.play('a');
    vi.advanceTimersByTime(1000);
    sound.play('a');
    expect(made[0].starts).toEqual([]);
    vi.advanceTimersByTime(100);
    void made[0].resume();
    expect(made[0].starts).toHaveLength(1);
  });
});

describe('recorded clips', () => {
  it('are in the app, small, credited and saved for offline use', () => {
    const credits = readFileSync(join(root, 'docs/redesign-v2/audio-credits.md'), 'utf8');
    const config = readFileSync(join(root, 'vite.config.ts'), 'utf8');
    const precached = /globPatterns: \['\*\*\/\*\.\{([^}]+)\}'/.exec(config)![1].split(',');
    for (const src of Object.values(SAMPLES)) {
      const file = join(root, 'public', src);
      expect(existsSync(file), src).toBe(true);
      expect(statSync(file).size).toBeLessThan(100_000);
      expect(credits).toContain(src.split('/').pop());
      expect(precached).toContain(src.split('.').pop());
    }
  });

  it('are used once loaded', async () => {
    vi.stubGlobal('fetch', () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) }));
    const { hooks, made } = strictHooks();
    const sound = createGameSound(STATION_SOUNDS, hooks);
    sound.start();
    sound.play('run');
    const standIn = made[0].starts.length;
    expect(standIn).toBeGreaterThan(1);
    await vi.advanceTimersByTimeAsync(1);
    sound.play('run');
    expect(made[0].starts.length - standIn).toBe(1);
    sound.stop();
  });
});

describe('open decisions', () => {
  // Turning one on changes what a score measures: do it with the owner's answer in hand.
  it('are all off', () => {
    expect(SOUND_DECISIONS).toEqual({ memoryStudySound: false, spotFocusWrongTap: false, tiffinWarnings: false });
  });
});
