import { appDb, type UserProfile } from './db';

export interface MirrorDeps {
  signIn: () => Promise<unknown>;
  write: (profile: UserProfile) => Promise<unknown>;
}

/** The real Firebase calls, loaded only when used so tests never start Firebase. */
async function firebaseDeps(): Promise<MirrorDeps> {
  const [{ doc, setDoc }, { db, ensureAnonymousAuth }] = await Promise.all([
    import('firebase/firestore'),
    import('./firebase'),
  ]);
  return {
    signIn: ensureAnonymousAuth,
    write: (p) => setDoc(doc(db, 'users', p.userId), p),
  };
}

/** A profile waiting for its copy to reach Firestore, one `meta` row per resident. */
const PENDING = 'profileMirror:';

/**
 * Tries one copy. On success the pending row is cleared, unless a newer copy of the
 * same profile was saved meanwhile (a sign-in on this tablet); that one stays for
 * the next try. Never rejects.
 */
async function attempt(profile: UserProfile, deps?: MirrorDeps): Promise<void> {
  try {
    const d = deps ?? await firebaseDeps();
    await d.signIn();
    await d.write(profile);
    const key = PENDING + profile.userId;
    await appDb.transaction('rw', appDb.meta, async () => {
      const row = await appDb.meta.get(key);
      if (row && JSON.stringify(row.value) === JSON.stringify(profile)) await appDb.meta.delete(key);
    });
  } catch {
    // Offline or refused: the row stays pending and the next retry tries again.
  }
}

/**
 * Copies a profile to Firestore in the background (launch plan B3). Signup and
 * sign-in call it without waiting: offline, Firebase's anonymous sign-in fails and a
 * Firestore write does not resolve until the server answers, which on care-home wifi
 * could be never. Dexie is the source of truth.
 *
 * The profile is first saved as pending, so a copy that fails (above all the very
 * first anonymous sign-in, which needs a connection) is retried by
 * `retryProfileMirrors` on the next start and whenever the device comes online.
 * The returned promise is for tests and never rejects.
 */
export function mirrorProfile(profile: UserProfile, deps?: MirrorDeps): Promise<void> {
  return (async () => {
    try {
      await appDb.meta.put({ key: PENDING + profile.userId, value: profile });
    } catch {
      // Still try the copy; only the retry is lost.
    }
    await attempt(profile, deps);
  })();
}

/** Tries again every profile still pending. Never rejects. */
export async function retryProfileMirrors(deps?: MirrorDeps): Promise<void> {
  let pending: UserProfile[];
  try {
    pending = (await appDb.meta.where('key').startsWith(PENDING).toArray()).map((r) => r.value as UserProfile);
  } catch {
    return;
  }
  for (const profile of pending) await attempt(profile, deps);
}

/** Start-up: retry now and each time the device comes back online. */
export function startProfileMirror(): void {
  void retryProfileMirrors();
  window.addEventListener('online', () => { void retryProfileMirrors(); });
}
