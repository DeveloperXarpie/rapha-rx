/**
 * Makes the category scorecard's trophy (owner 2026-12-10) from the artist's
 * "Keep Going Trophy with Laurels.png": the same picture with the words taken off the
 * ribbon, so the app can write the resident's accolade on it in their own language.
 * Idempotent - safe to re-run.
 *
 * The ribbon is a smooth vertical gradient under the text, so each text pixel is
 * repainted by blending, down its own column, between the nearest ribbon pixels above
 * and below the text. Writes public/ui/trophy.webp at half size.
 */
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = join(ROOT, 'assets-src', 'Keep Going Trophy with Laurels.png');
const OUT = join(ROOT, 'public', 'ui', 'trophy.webp');

/** The words' box in the 1774 x 887 source, found by their navy pixels, with a margin. */
const TEXT = { left: 370, right: 1420, top: 515, bottom: 735 };

/** Navy text or its anti-aliased edge: anything bluer or darker than the yellow ribbon. */
const isText = (r, g, b) => b > 100 || r < 215;

const { data, info } = await sharp(SOURCE).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, channels } = info;
const at = (x, y) => (y * width + x) * channels;

// The text mask, grown by GROW px so the letters' pale glow goes with them.
const GROW = 7;
const w = TEXT.right - TEXT.left + 1;
const h = TEXT.bottom - TEXT.top + 1;
const raw = new Uint8Array(w * h);
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    const i = at(TEXT.left + x, TEXT.top + y);
    raw[y * w + x] = data[i + 3] >= 200 && isText(data[i], data[i + 1], data[i + 2]) ? 1 : 0;
  }
}
const mask = new Uint8Array(w * h);
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    if (!raw[y * w + x]) continue;
    for (let dy = -GROW; dy <= GROW; dy++) {
      for (let dx = -GROW; dx <= GROW; dx++) {
        const yy = y + dy; const xx = x + dx;
        if (yy >= 0 && yy < h && xx >= 0 && xx < w) mask[yy * w + xx] = 1;
      }
    }
  }
}
// Only the ribbon is repainted, never the clear sky around its corners.
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    if (data[at(TEXT.left + x, TEXT.top + y) + 3] < 250) mask[y * w + x] = 0;
  }
}

// Down each column, blend each masked run between the ribbon pixels just outside it.
for (let x = 0; x < w; x++) {
  let y = 0;
  while (y < h) {
    if (!mask[y * w + x]) { y++; continue; }
    const start = y;
    while (y < h && mask[y * w + x]) y++;
    let above = at(TEXT.left + x, TEXT.top + start - 1);
    let below = at(TEXT.left + x, TEXT.top + y);
    // A run that meets the sky (the ribbon's corners) takes its colour from its other end.
    const solid = (i) => data[i + 3] >= 250;
    if (!solid(above) && !solid(below)) continue;
    if (!solid(above)) above = below;
    if (!solid(below)) below = above;
    const span = y - start + 1;
    for (let k = start; k < y; k++) {
      const f = (k - start + 1) / span;
      const j = at(TEXT.left + x, TEXT.top + k);
      for (let c = 0; c < 3; c++) data[j + c] = Math.round(data[above + c] * (1 - f) + data[below + c] * f);
      data[j + 3] = 255;
    }
  }
}

// Columns blended one by one leave faint streaks: smooth the repainted pixels sideways.
const BLUR = 8;
const copy = Buffer.from(data);
for (let y = 0; y < h; y++) {
  for (let x = 0; x < w; x++) {
    if (!mask[y * w + x]) continue;
    const sum = [0, 0, 0]; let n = 0;
    for (let dx = -BLUR; dx <= BLUR; dx++) {
      const xx = x + dx;
      if (xx < 0 || xx >= w) continue;
      const i = at(TEXT.left + xx, TEXT.top + y);
      for (let c = 0; c < 3; c++) sum[c] += copy[i + c];
      n++;
    }
    const j = at(TEXT.left + x, TEXT.top + y);
    for (let c = 0; c < 3; c++) data[j + c] = Math.round(sum[c] / n);
  }
}

await sharp(data, { raw: info })
  .resize({ width: Math.round(info.width / 2) })
  .webp({ quality: 90, alphaQuality: 90 })
  .toFile(OUT);
console.log(`wrote ${OUT}`);
