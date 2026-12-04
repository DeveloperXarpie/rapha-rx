import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { mirrorProfile, retryProfileMirrors, type MirrorDeps } from '../profileMirror';
import { appDb, type UserProfile } from '../db';

const profile = { userId: 'u1', firstName: 'Meera', careHomeId: 'dr-anita-rao' } as UserProfile;
const never = () => new Promise<never>(() => {});
const offline: MirrorDeps = {
  signIn: async () => { throw new Error('auth/network-request-failed'); },
  write: async () => {},
};
const pendingKeys = async () =>
  (await appDb.meta.where('key').startsWith('profileMirror:').primaryKeys()).sort();

/**
 * Signup and sign-in must never wait on Firebase: offline, its sign-in fails and its
 * write never resolves (launch plan B3). The copy to Firebase happens behind the
 * resident's back, and its failures stay there - but it is not forgotten: a profile
 * stays pending on the device until a copy succeeds.
 */
describe('mirrorProfile', () => {
  beforeEach(async () => { await appDb.meta.clear(); });

  it('returns at once while Firebase sign-in never answers', () => {
    const before = Date.now();
    void mirrorProfile(profile, { signIn: never, write: never });
    expect(Date.now() - before).toBeLessThan(50);
  });

  it('swallows a failed sign-in, does not write, and keeps the profile pending', async () => {
    let wrote = false;
    const done = mirrorProfile(profile, { ...offline, write: async () => { wrote = true; } });
    await expect(done).resolves.toBeUndefined();
    expect(wrote).toBe(false);
    expect(await pendingKeys()).toEqual(['profileMirror:u1']);
  });

  it('writes the profile once signed in and clears it; a failed write stays pending', async () => {
    const written: UserProfile[] = [];
    await mirrorProfile(profile, { signIn: async () => {}, write: async (p) => { written.push(p); } });
    expect(written).toEqual([profile]);
    expect(await pendingKeys()).toEqual([]);

    await expect(mirrorProfile(profile, {
      signIn: async () => {},
      write: async () => { throw new Error('permission-denied'); },
    })).resolves.toBeUndefined();
    expect(await pendingKeys()).toEqual(['profileMirror:u1']);
  });
});

describe('retryProfileMirrors', () => {
  beforeEach(async () => { await appDb.meta.clear(); });

  it('copies every profile left pending offline, once back online', async () => {
    const other = { ...profile, userId: 'u2', firstName: 'Ravi' } as UserProfile;
    await mirrorProfile(profile, offline);
    await mirrorProfile(other, offline);

    const written: string[] = [];
    await retryProfileMirrors({ signIn: async () => {}, write: async (p) => { written.push(p.userId); } });
    expect(written.sort()).toEqual(['u1', 'u2']);
    expect(await pendingKeys()).toEqual([]);
  });

  it('keeps a newer copy that arrived while the older one was being written', async () => {
    await mirrorProfile(profile, offline);
    const newer = { ...profile, firstName: 'Meera R' } as UserProfile;
    await retryProfileMirrors({
      signIn: async () => {},
      // A sign-in on this tablet saves a newer copy mid-write.
      write: async () => { await appDb.meta.put({ key: 'profileMirror:u1', value: newer }); },
    });
    expect((await appDb.meta.get('profileMirror:u1'))?.value).toEqual(newer);
  });

  it('does nothing and never rejects when nothing is pending or still offline', async () => {
    await expect(retryProfileMirrors(offline)).resolves.toBeUndefined();
    await mirrorProfile(profile, offline);
    await expect(retryProfileMirrors(offline)).resolves.toBeUndefined();
    expect(await pendingKeys()).toEqual(['profileMirror:u1']);
  });
});
