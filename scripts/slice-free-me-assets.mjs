/**
 * Cuts Free Me's six art styles into public/freeme-assets/: `npm run freeme:assets`.
 *
 * Each style comes as two pictures in assets-src/FreeMe_Assets_01: an empty board and a
 * sheet of eight blocks. Every block is a rounded rectangle, so it is cut with a drawn
 * rounded mask and not by its own edge. That trims the glow, the fringes and the smudged
 * borders the sheets were exported with in one step.
 *
 * The sheets have no three-cell across and no single cell, and few up-downs. Those are
 * spliced from what there is: a band is lifted out of, or repeated in, a block's middle and
 * the join cross-faded. Nothing is stretched, and nothing is laid on its side, so every
 * coral stays upright.
 *
 * Numbers are pixels on the source pictures. Exits non-zero if a style's blocks or fish
 * fall under 3:1 contrast with its floor.
 */

import { mkdirSync, rmSync, statSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const SRC = fileURLToPath(new URL('../assets-src/FreeMe_Assets_01/', import.meta.url));
const OUT = fileURLToPath(new URL('../public/freeme-assets/', import.meta.url));
const MIN_CONTRAST = 3;
/** Blocks are cut at source size and shipped at this many pixels to a cell. */
const CELL = 150;

/** Boxes are left, top, right, bottom. Blocks: a-c long across, d short across, e-h up-down. */
const STYLES = {
  stone: {
    board: 'UnderwaterStone_Grid_Board.png', sheet: 'UnderwaterStone_Grid_Boxes.png', radius: 46, inset: 5,
    h: [[47, 130, 526, 337], [46, 363, 526, 566], [559, 830, 983, 1042], [559, 1075, 984, 1279], [41, 865, 343, 1089]],
    v2: [786, 130, 978, 614], v3: [558, 130, 752, 794], v4: [365, 590, 537, 1355],
    railH: [322, 1354, 545, 1410], railV: [833, 650, 882, 1050], corner: [91, 437, 71], floor: [252, 621, 398, 768],
    fill: '#0f5560', hole: [40, 365, 900, 1475],
  },
  toy: {
    board: 'Colourful_Underwater_ToyPuzzle_Board.png', sheet: 'Colourful_Underwater_ToyPuzzle_Boxes.png', radius: 62, inset: 2,
    h: [[40, 139, 526, 344], [42, 381, 526, 575], [560, 853, 981, 1052], [561, 1096, 981, 1286], [37, 884, 334, 1088]],
    v2: [784, 138, 976, 632], v3: [562, 140, 750, 808], v4: [358, 615, 532, 1356],
    railH: [247, 1385, 544, 1440], railV: [54, 716, 107, 992], corner: [96, 451, 62], halfTurn: true, floor: [250, 643, 395, 797],
    fill: '#04285c', hole: [30, 385, 912, 1450],
  },
  castle: {
    board: 'FreeMe_Enchanted_Castle_Game_Board.png', sheet: 'FreeMe_Enchanted_Castle_Game_Boxes.png', radius: 36, inset: 4,
    h: [[48, 132, 522, 335], [48, 363, 523, 564], [559, 838, 980, 1043], [557, 1078, 979, 1272], [41, 866, 347, 1089]],
    v2: [785, 130, 979, 611], v3: [558, 130, 752, 793], v4: [365, 590, 541, 1352],
    railH: [243, 1390, 534, 1443], railV: [53, 700, 106, 1080], corner: [97, 461, 66], floor: [249, 956, 395, 1109],
    fill: '#05224a', hole: [30, 345, 912, 1455], patch: [270, 228, 326, 284],
  },
  watercolour: {
    board: 'Watercolour_UnderwaterArch_Board.png', sheet: 'Watercolour_UnderwaterArch_Boxes.png', radius: 54, inset: 4,
    h: [[44, 140, 528, 358], [44, 379, 528, 589], [555, 837, 984, 1060], [555, 1082, 984, 1297], [40, 887, 340, 1106]],
    v2: [780, 137, 980, 637], v3: [557, 137, 752, 814], v4: [358, 617, 537, 1365],
    railH: [200, 1367, 520, 1421], railV: [821, 600, 865, 900], corner: [99, 456, 55], floor: [395, 956, 541, 1111],
    fill: '#10335e', hole: [40, 335, 890, 1430],
  },
  wreck: {
    board: 'Underwater_Wreck_Board.png', sheet: 'Underwater_Wreck_Boxes.png', radius: 48, inset: 3,
    h: [[49, 130, 520, 333], [48, 361, 520, 560], [557, 834, 977, 1038], [559, 1073, 978, 1270], [45, 865, 342, 1085]],
    v2: [784, 129, 980, 608], v3: [558, 129, 750, 791], v4: [366, 593, 534, 1352],
    railH: [300, 430, 560, 474], railV: [836, 760, 878, 985], boss: true, floor: [250, 785, 395, 928],
    soften: 0.7, grid: '#0b7f88', fill: '#4fd8dc', hole: [20, 290, 905, 1465],
  },
  neon: {
    board: 'Neon_Underwater_Puzzle_Reef_Board.png.png', sheet: 'Neon_Underwater_Puzzle_Reef_Boxes.png', radius: 58, inset: 2,
    h: [[39, 145, 528, 353], [40, 388, 528, 581], [560, 856, 981, 1055], [560, 1089, 981, 1287], [38, 881, 335, 1092]],
    v2: [785, 145, 981, 622], v3: [560, 145, 753, 810], v4: [359, 614, 531, 1352],
    railH: [231, 1381, 686, 1427], railV: [833, 710, 869, 1067], corner: [93, 455, 64], halfTurn: true, floor: [392, 800, 538, 954],
    fill: '#f6d98a', hole: [10, 385, 915, 1440],
  },
};

const FISH = { sheet: 'FreeMe_Enchanted_Castle_Game_Boxes.png', box: [50, 607, 320, 836] };

// ─── Pixels ───────────────────────────────────────────────────────────────────

const raw = async (img) => {
  const { data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
};
const toSharp = ({ data, w, h }) => sharp(data, { raw: { width: w, height: h, channels: 4 } });
const svg = (w, h, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`);
const region = ([l, t, r, b]) => ({ left: l, top: t, width: r - l, height: b - t });
const crop = (file, box) => sharp(SRC + file).ensureAlpha().extract(region(box));

/** Cuts a block with a rounded mask of its own, `inset` pixels inside the sheet's edge. */
async function block(style, box) {
  const [l, t, r, b] = box;
  const inner = [l + style.inset, t + style.inset, r - style.inset, b - style.inset];
  const { width, height } = region(inner);
  const im = await raw(crop(style.sheet, inner));
  const mask = await raw(sharp(svg(width, height, `<rect width="${width}" height="${height}" rx="${style.radius}" fill="#fff"/>`)));
  // The block's own alpha is dropped: a sheet hole inside the mask takes the nearest pixel.
  for (let i = 0; i < width * height; i++) {
    if (im.data[i * 4 + 3] < 250 && mask.data[i * 4 + 3] > 0) borrow(im, i, inner);
  }
  for (let i = 0; i < width * height; i++) im.data[i * 4 + 3] = mask.data[i * 4 + 3];
  return im;
}

/** Colour for a see-through pixel: the first solid one on the way to the middle. */
function borrow(im, i) {
  let x = i % im.w;
  let y = Math.floor(i / im.w);
  for (let step = 0; step < 60; step++) {
    x += Math.sign(im.w / 2 - x) | 0;
    y += Math.sign(im.h / 2 - y) | 0;
    const at = (Math.round(y) * im.w + Math.round(x)) * 4;
    if (im.data[at + 3] >= 250) { im.data.copy(im.data, i * 4, at, at + 4); im.data[i * 4 + 3] = 1; return; }
  }
}

/** Changes a block's length without scaling it: see the note at the top. */
function splice(im, target, across, at = 0.5) {
  const length = across ? im.w : im.h;
  const other = across ? im.h : im.w;
  const px = (n, o) => (across ? o * im.w + n : n * im.w + o) * 4;
  const blend = 24;
  // Where each output line is read from, and for lines in the join a second source to fade to.
  const cut = Math.round(target < length ? target * at : length * at);
  const out = { w: across ? target : im.w, h: across ? im.h : target };
  out.data = Buffer.alloc(out.w * out.h * 4);
  const shift = length - target;
  const lines = [];
  if (shift >= 0) {
    for (let n = 0; n < target; n++) {
      const k = Math.max(0, Math.min(1, (n - cut + blend / 2) / blend));
      lines.push([Math.min(n, length - 1), Math.min(n + shift, length - 1), k]);
    }
  } else {
    const grow = -shift;
    for (let n = 0; n < target; n++) {
      const k = Math.max(0, Math.min(1, (n - (cut + grow / 2) + blend / 2) / blend));
      lines.push([Math.min(n, length - 1), Math.max(0, n - grow), k]);
    }
  }
  lines.forEach(([a, b, k], n) => {
    for (let o = 0; o < other; o++) {
      const to = (across ? o * out.w + n : n * out.w + o) * 4;
      for (let c = 0; c < 4; c++) out.data[to + c] = Math.round(im.data[px(a, o) + c] * (1 - k) + im.data[px(b, o) + c] * k);
    }
  });
  return out;
}

// ─── Contrast ─────────────────────────────────────────────────────────────────

const linear = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const lum = (d, i) => 0.2126 * linear(d[i]) + 0.7152 * linear(d[i + 1]) + 0.0722 * linear(d[i + 2]);
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const average = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const floorLum = (im) => average(Array.from({ length: im.w * im.h }, (_, i) => lum(im.data, i * 4)));

/** Mean luminance of the band `depth` pixels deep just inside a picture's solid edge. */
function rim(im, depth) {
  const solid = (x, y) => x >= 0 && y >= 0 && x < im.w && y < im.h && im.data[(y * im.w + x) * 4 + 3] > 200;
  const xs = [];
  for (let y = 0; y < im.h; y++) {
    for (let x = 0; x < im.w; x++) {
      if (solid(x, y) && !(solid(x - depth, y) && solid(x + depth, y) && solid(x, y - depth) && solid(x, y + depth))) {
        xs.push(lum(im.data, (y * im.w + x) * 4));
      }
    }
  }
  return average(xs);
}

/** A block with a ring drawn round its edge, for a style whose blocks fade into its floor. */
async function ring(style, im, colour) {
  const s = 9;
  const body = `<rect x="${s / 2}" y="${s / 2}" width="${im.w - s}" height="${im.h - s}" rx="${style.radius - s / 2}" fill="none" stroke="${colour}" stroke-width="${s}"/>`;
  return raw(toSharp(im).composite([{ input: svg(im.w, im.h, body) }]));
}

// ─── The board picture ────────────────────────────────────────────────────────

async function floorTile(s) {
  let tile = await raw(crop(s.board, s.floor).resize(CELL, CELL, { fill: 'fill' }));
  if (s.soften) {
    const mean = [0, 1, 2].map((c) => average(Array.from({ length: CELL * CELL }, (_, i) => tile.data[i * 4 + c])));
    for (let i = 0; i < CELL * CELL; i++) for (let c = 0; c < 3; c++) tile.data[i * 4 + c] = tile.data[i * 4 + c] * (1 - s.soften) + mean[c] * s.soften;
  }
  if (s.grid) {
    tile = await raw(toSharp(tile).composite([{
      input: svg(CELL, CELL, `<rect x="1" y="1" width="${CELL - 2}" height="${CELL - 2}" rx="10" fill="none" stroke="${s.grid}" stroke-width="4"/>`),
    }]));
  }
  return tile;
}

/** The scene with its board painted out: each column runs smoothly from above it to below. */
async function backdrop(s) {
  const im = await raw(sharp(SRC + s.board));
  const soft = await raw(sharp(SRC + s.board).blur(28));
  const [l, t, r, b] = s.hole;
  const feather = 36;
  for (let y = t; y < b; y++) {
    for (let x = l; x < r; x++) {
      const k = (y - t) / (b - t);
      const edge = Math.min(x - l, r - x, y - t, b - y) / feather;
      const a = Math.max(0, Math.min(1, edge));
      const i = (y * im.w + x) * 4;
      const top = (Math.max(0, t - 30) * im.w + x) * 4;
      const bottom = (Math.min(im.h - 1, b + 30) * im.w + x) * 4;
      for (let c = 0; c < 3; c++) im.data[i + c] = im.data[i + c] * (1 - a) + (soft.data[top + c] * (1 - k) + soft.data[bottom + c] * k) * a;
    }
  }
  return sharp(await toSharp(im).png().toBuffer()).removeAlpha();
}

/** A riveted plate cut from the rail itself: the wreck's own corners are not round. */
async function boss(s) {
  const wide = await crop(s.board, s.railV).resize(120).png().toBuffer();
  const tile = await sharp(wide).extract({ left: 0, top: 0, width: 120, height: 120 }).png().toBuffer();
  const rivet = `<circle cx="60" cy="60" r="56" fill="none" stroke="#3a1d0c" stroke-width="8"/>
    <circle cx="60" cy="60" r="24" fill="#b5622a" stroke="#3a1d0c" stroke-width="6"/><circle cx="53" cy="52" r="8" fill="#eeb27c"/>`;
  const mask = svg(120, 120, '<circle cx="60" cy="60" r="59" fill="#fff"/>');
  return sharp(await sharp(tile).composite([{ input: svg(120, 120, rivet) }, { input: mask, blend: 'dest-in' }]).png().toBuffer());
}

async function corner(s) {
  if (s.boss) return boss(s);
  const [x, y, r] = s.corner;
  const d = r * 2;
  const im = crop(s.board, [x - r, y - r, x + r, y + r])
    .composite([{ input: svg(d, d, `<circle cx="${r}" cy="${r}" r="${r - 1}" fill="#fff"/>`), blend: 'dest-in' }]);
  const cut = await raw(sharp(await im.png().toBuffer()));
  // Where the frame laps the ornament, its inner half is the outer half turned round.
  if (s.halfTurn) {
    for (let i = 0; i < d * d; i++) {
      if (i % d + Math.floor(i / d) > d * 1.12) cut.data.copy(cut.data, i * 4, (d * d - 1 - i) * 4, (d * d - i) * 4);
    }
  }
  return sharp(await toSharp(cut).png().toBuffer());
}

// ─── The fish ─────────────────────────────────────────────────────────────────

/** One fish for all six: a white line and a dark one round it keep it clear on any floor. */
async function fish() {
  const pad = 14;
  const im = await raw(crop(FISH.sheet, FISH.box).extend({ top: pad, bottom: pad, left: pad, right: pad, background: '#0000' }));
  for (let i = 0; i < im.w * im.h; i++) if (im.data[i * 4 + 3] < 128) im.data[i * 4 + 3] = 0;
  const halo = (radius, [r, g, b]) => {
    const out = { w: im.w, h: im.h, data: Buffer.alloc(im.w * im.h * 4) };
    for (let y = 0; y < im.h; y++) {
      for (let x = 0; x < im.w; x++) {
        let near = 1e9;
        for (let dy = -radius; dy <= radius; dy++) {
          for (let dx = -radius; dx <= radius; dx++) {
            const [X, Y] = [x + dx, y + dy];
            if (X >= 0 && Y >= 0 && X < im.w && Y < im.h && im.data[(Y * im.w + X) * 4 + 3] > 0) near = Math.min(near, Math.hypot(dx, dy));
          }
        }
        const a = Math.max(0, Math.min(1, radius + 0.5 - near));
        out.data.set([r, g, b, Math.round(a * 255)], (y * im.w + x) * 4);
      }
    }
    return toSharp(out).png().toBuffer();
  };
  const dark = await halo(10, [38, 18, 10]);
  const light = await halo(5, [255, 250, 235]);
  const body = await toSharp(im).png().toBuffer();
  return sharp(dark).composite([{ input: light }, { input: body }]);
}

const ARROW = `<g fill="none" stroke-linecap="round" stroke-linejoin="round">
  <g stroke="#05324a" stroke-width="30"><path d="M30 30 L70 75 L30 120"/><path d="M80 30 L120 75 L80 120"/></g>
  <g stroke="#e8fdff" stroke-width="17"><path d="M30 30 L70 75 L30 120"/><path d="M80 30 L120 75 L80 120"/></g></g>`;

// ─── Run ──────────────────────────────────────────────────────────────────────

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const webp = (im, path, quality = 88) => im.webp({ quality, alphaQuality: 95 }).toFile(path);
let failed = false;

const fishPng = await (await fish()).png().toBuffer();
await webp(sharp(fishPng), `${OUT}fish.webp`, 92);
await webp(sharp(svg(150, 150, ARROW)), `${OUT}exit-arrow.webp`, 92);

for (const [name, s] of Object.entries(STYLES)) {
  const dir = `${OUT}${name}/`;
  mkdirSync(dir);
  const h = [];
  for (const box of s.h) h.push(await block(s, box));
  if (s.patch) {
    // A smudge on the sheet, painted over with the block just beside it.
    const [l, t, r, b] = s.patch;
    const [ox, oy] = [s.h[0][0] + s.inset, s.h[0][1] + s.inset];
    for (let y = t; y < b; y++) {
      for (let x = l; x < r; x++) {
        const a = Math.max(0, Math.min(1, Math.min(x - l, r - x, y - t, b - y) / 12));
        const to = ((y - oy) * h[0].w + x - ox) * 4;
        const from = ((y - oy) * h[0].w + x - ox - 70) * 4;
        for (let c = 0; c < 3; c++) h[0].data[to + c] = h[0].data[to + c] * (1 - a) + h[0].data[from + c] * a;
      }
    }
  }
  const [v2, v3, v4] = [await block(s, s.v2), await block(s, s.v3), await block(s, s.v4)];

  let blocks = {
    'h2-a': h[0], 'h2-b': h[1], 'h2-c': h[2], 'h2-d': h[3],
    'h3-a': splice(h[0], Math.round(h[0].h * 3.4), true), 'h3-b': splice(h[1], Math.round(h[1].h * 3.4), true),
    'v2-a': v2, 'v2-b': splice(v3, Math.round(v3.w * 2.5), false, 0.4),
    'v3-a': v3, 'v3-b': splice(v4, Math.round(v4.w * 3.55), false, 0.35),
    '1x1-a': splice(h[4], Math.round(h[4].h * 1.06), true), '1x1-b': splice(h[2], Math.round(h[2].h * 1.06), true),
  };

  const floor = await floorTile(s);
  const ground = floorLum(floor);
  const edge = () => Math.min(...Object.values(blocks).map((im) => ratio(rim(im, 8), ground)));
  const before = edge();
  if (before < MIN_CONTRAST) {
    const colour = ratio(1, ground) > ratio(0, ground) ? '#f4fbff' : '#061018';
    const ringed = {};
    for (const [k, im] of Object.entries(blocks)) ringed[k] = await ring(s, im, colour);
    blocks = ringed;
  }
  const after = edge();

  for (const [k, im] of Object.entries(blocks)) {
    const long = Math.max(im.w, im.h);
    const cells = k[0] === '1' ? 1 : Number(k[1]);
    const scale = Math.min(1, (CELL * cells) / long);
    await webp(sharp(await toSharp(im).png().toBuffer()).resize(Math.round(im.w * scale)), `${dir}block-${k}.webp`);
  }
  await webp(sharp(await toSharp(floor).png().toBuffer()).removeAlpha(), `${dir}floor-cell.webp`);
  await webp(crop(s.board, s.railH).removeAlpha(), `${dir}frame-rail-h.webp`);
  await webp(crop(s.board, s.railV).removeAlpha(), `${dir}frame-rail-v.webp`);
  await webp(await corner(s), `${dir}frame-corner.webp`);
  await webp(await backdrop(s), `${dir}backdrop.webp`, 78);

  // The fish's two outlines: whichever stands out from this floor is the one that counts.
  const outline = Math.max(ratio(1, ground), ratio(0.012, ground));
  const kb = readdirSync(dir).reduce((n, f) => n + statSync(dir + f).size, 0) / 1024;
  if (after < MIN_CONTRAST || outline < MIN_CONTRAST || kb > 1024) failed = true;
  console.log(`${name.padEnd(12)} block edge ${before.toFixed(1)}${after !== before ? ` -> ${after.toFixed(1)} (ringed)` : ''}, fish outline ${outline.toFixed(1)}, ${Math.round(kb)} KB, rails ${(s.railH[2] - s.railH[0]) / (s.railH[3] - s.railH[1])} ${(s.railV[3] - s.railV[1]) / (s.railV[2] - s.railV[0])}`);
}
if (failed) { console.error('a style is under 3:1 contrast or over 1 MB'); process.exit(1); }
