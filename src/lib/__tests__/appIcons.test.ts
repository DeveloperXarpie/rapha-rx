import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/*
 * T2: the home-screen icon. Android offers to add the app only when the manifest's
 * icons exist, and iOS paints a transparent apple-touch-icon black, so both are held
 * here by reading the PNG headers directly.
 */
const root = resolve(__dirname, '../../..');
const publicPath = (src: string) => resolve(root, 'public', src.replace(/^\//, ''));
const viteConfig = readFileSync(resolve(root, 'vite.config.ts'), 'utf8');
const indexHtml = readFileSync(resolve(root, 'index.html'), 'utf8');

const header = (file: string) => readFileSync(publicPath(`icons/${file}`)).subarray(0, 26);
const pngSize = (file: string) => {
  const h = header(file);
  return { w: h.readUInt32BE(16), h: h.readUInt32BE(20) };
};
/** PNG colour type: 2 is RGB, 6 is RGB with alpha. */
const pngColourType = (file: string) => header(file)[25];
const manifestIconSrcs = () => [...viteConfig.matchAll(/src:\s*'(\/icons\/[^']+)'/g)].map((m) => m[1]);

describe('home-screen icons', () => {
  it.each([
    ['icon-192.png', 192],
    ['icon-512.png', 512],
    ['icon-maskable-512.png', 512],
    ['apple-touch-icon.png', 180],
  ])('%s is %i px square', (file, size) => expect(pngSize(file)).toEqual({ w: size, h: size }));

  it('apple-touch-icon has no alpha channel (iOS paints transparency black)', () => {
    expect(pngColourType('apple-touch-icon.png')).toBe(2);
  });

  it('every icon the manifest names exists', () => {
    const srcs = manifestIconSrcs();
    expect(srcs.length).toBeGreaterThanOrEqual(3);
    for (const src of srcs) expect(existsSync(publicPath(src))).toBe(true);
  });

  it('the manifest offers a maskable icon', () => {
    expect(viteConfig).toMatch(/purpose:\s*'maskable'/);
  });

  it('the app is called Rapha Rx', () => {
    expect(viteConfig).toMatch(/name:\s*'Rapha Rx'/);
    expect(viteConfig).toMatch(/short_name:\s*'Rapha Rx'/);
    expect(indexHtml).toContain('<title>Rapha Rx</title>');
    expect(indexHtml).toContain('name="apple-mobile-web-app-title" content="Rapha Rx"');
    expect(indexHtml).toContain('rel="apple-touch-icon" href="/icons/apple-touch-icon.png"');
  });
});
