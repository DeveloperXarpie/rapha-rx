import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Launch plan B15: a cold deep link (a QR code to /app/home, a refresh on any route)
 * returned Vercel's 404, because nothing told Vercel this is a single-page app. The
 * rewrite sends app routes to index.html and leaves every file path alone, so a
 * missing script or JSON still 404s instead of quietly getting HTML.
 */
const config = JSON.parse(readFileSync(resolve(__dirname, '../../../vercel.json'), 'utf8')) as {
  rewrites: { source: string; destination: string }[];
};

const rewritten = (path: string) =>
  config.rewrites.some((r) => new RegExp(`^${r.source}$`).test(path) && r.destination === '/index.html');

describe('vercel.json rewrites', () => {
  it.each([
    '/app/home',
    '/app/game/spot-focus/intro',
    '/app/category-summary/memory',
    '/signin',
    '/login/care-home-1',
  ])('serves the app for %s', (path) => {
    expect(rewritten(path)).toBe(true);
  });

  it.each([
    '/assets/index-3f9a.js',
    '/sw.js',
    '/manifest.webmanifest',
    '/locales/en/common.json',
    '/audio/train-whistle.mp3',
    '/brand/logo-white.png',
  ])('leaves the file %s alone', (path) => {
    expect(rewritten(path)).toBe(false);
  });
});
