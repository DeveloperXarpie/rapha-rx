import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Size } from '../geometry';
import { BOARD_SRC, bagSrc } from '../sprites';

const URLS = [
  BOARD_SRC,
  ...([0, 1, 2, 3] as Size[]).flatMap((s) => Array.from({ length: 7 }, (_, i) => bagSrc(s, i + 1))),
];

describe('Baggage Sort art', () => {
  it('exists for every size and colour', () => {
    for (const url of URLS) expect(existsSync(join(process.cwd(), 'public', url)), url).toBe(true);
  });

  // The lane signs are painted on the board: offline without it, every drop is a guess.
  it('is all precached, so it is there offline', () => {
    const config = readFileSync(join(process.cwd(), 'vite.config.ts'), 'utf8');
    const precached = /globPatterns: \['\*\*\/\*\.\{([^}]+)\}'/.exec(config)![1].split(',');
    for (const url of URLS) expect(precached, url).toContain(url.split('.').pop());
  });
});
