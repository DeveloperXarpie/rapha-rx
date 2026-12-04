import { v4 as uuidv4 } from 'uuid';
import pkg from '../../../package.json';
import { appDb, type AppEnv } from '../db';

export type { AppEnv };

/** The live site. Everything else is a Preview build or a developer's machine. */
export const PRODUCTION_HOST = 'rapha-rx.vercel.app';

/** The app version every event and round carries. */
export const APP_VERSION: string = pkg.version;

const PRIVATE_IPV4 = /^(10\.\d+|192\.168|172\.(1[6-9]|2\d|3[01]))\.\d+\.\d+$/;

/**
 * Which build this is, from the page's host name. Production events go to the live
 * project; preview and local ones only to the test project, so testing never mixes
 * with residents' data.
 */
export function detectEnv(hostname: string): AppEnv {
  if (hostname === PRODUCTION_HOST) return 'production';
  if (['localhost', '127.0.0.1', '::1', '[::1]'].includes(hostname) || PRIVATE_IPV4.test(hostname)) {
    return 'local';
  }
  return 'preview';
}

let installId: string | null = null;

/**
 * A random id made once per install and never changed. It is the Amplitude device
 * id, and Amplitude only drops a repeated event when it comes from the same device id
 * within 7 days, so changing it would let resent events count twice.
 */
export async function getInstallId(): Promise<string> {
  if (installId) return installId;
  const id = await appDb.transaction('rw', appDb.meta, async () => {
    const row = await appDb.meta.get('installId');
    if (typeof row?.value === 'string') return row.value;
    const fresh = uuidv4();
    await appDb.meta.put({ key: 'installId', value: fresh });
    return fresh;
  });
  installId = id;
  return id;
}

export function resetInstallIdCacheForTests(): void {
  installId = null;
}
