/**
 * Cuts the home-screen icon (T2, owner 2026-12-08: "icon A", the blue tree on white)
 * from public/brand/logo-blue.png and writes public/icons/. Idempotent - safe to re-run.
 *
 * The logo is a wide wordmark, unreadable at icon size, so only the tree above the
 * wordmark is used. Every output is flattened on white: iOS paints a transparent
 * apple-touch-icon black, and Android's maskable crop wants a full-bleed square.
 */
import { mkdir } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = join(ROOT, 'public', 'brand', 'logo-blue.png');
const OUT = join(ROOT, 'public', 'icons');
const WHITE = { r: 255, g: 255, b: 255, alpha: 1 };

/** The tree in logo-blue.png (904 x 586), as approved in the preview. */
const TREE = { left: 270, top: 0, width: 390, height: 318 };

/** name, square size, share of the square the tree may fill */
const ICONS = [
  ['icon-192.png', 192, 0.7],
  ['icon-512.png', 512, 0.7],
  // Android crops maskable icons to a circle inside the central 80%; stay well inside it.
  ['icon-maskable-512.png', 512, 0.56],
  ['apple-touch-icon.png', 180, 0.7],
];

async function makeIcon(name, size, share) {
  const box = Math.round(size * share);
  const tree = await sharp(SOURCE)
    .extract(TREE)
    .resize(box, box, { fit: 'contain', background: { r: 255, g: 255, b: 255, alpha: 0 } })
    .png()
    .toBuffer();
  await sharp({ create: { width: size, height: size, channels: 4, background: WHITE } })
    .composite([{ input: tree, gravity: 'centre' }])
    .flatten({ background: WHITE })
    .removeAlpha()
    .png()
    .toFile(join(OUT, name));
  console.log(`icons/${name} ${size}x${size}`);
}

await mkdir(OUT, { recursive: true });
for (const [name, size, share] of ICONS) await makeIcon(name, size, share);
