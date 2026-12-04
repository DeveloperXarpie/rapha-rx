import 'fake-indexeddb/auto';
import { describe, it, expect } from 'vitest';
import { detectEnv, getInstallId, resetInstallIdCacheForTests, APP_VERSION } from '../env';
import { appDb } from '../../db';
import pkg from '../../../../package.json';

describe('detectEnv', () => {
  it.each([
    ['rapha-rx.vercel.app', 'production'],
    ['localhost', 'local'],
    ['127.0.0.1', 'local'],
    ['::1', 'local'],
    ['[::1]', 'local'],
    ['192.168.1.20', 'local'],
    ['10.0.0.5', 'local'],
    ['172.16.4.2', 'local'],
    ['172.31.255.1', 'local'],
    ['172.32.0.1', 'preview'],
    ['rapha-rx-git-feat-x-team.vercel.app', 'preview'],
    ['example.com', 'preview'],
  ])('%s is %s', (host, env) => {
    expect(detectEnv(host)).toBe(env);
  });
});

describe('APP_VERSION', () => {
  it('is the package version', () => {
    expect(APP_VERSION).toBe(pkg.version);
  });
});

describe('getInstallId', () => {
  it('makes one id and keeps it, also after the module cache is cleared', async () => {
    const first = await getInstallId();
    expect(first).toMatch(/^[0-9a-f-]{36}$/);
    expect(await getInstallId()).toBe(first);
    resetInstallIdCacheForTests();
    expect(await getInstallId()).toBe(first);
    expect((await appDb.meta.get('installId'))?.value).toBe(first);
  });
});
