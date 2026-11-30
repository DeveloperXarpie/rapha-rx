/**
 * Baggage Sort smoke test: drives the real board in a browser.
 *
 *   npm run dev
 *   node scripts/baggage-smoke.mjs                  (SMOKE_BASE and SMOKE_OUT are optional)
 *
 * Checks, on a phone and a tablet: a right drop bins, a wrong drop empties one heart, a
 * second finger changes nothing, a paused round (exit dialog, hidden tab) stands still and
 * resumes without a jump, leaving mid-round completes no level, three wrong drops end the
 * round with Replay, and the console stays clean. Screenshots go to SMOKE_OUT.
 */
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

const BASE = process.env.SMOKE_BASE ?? 'http://localhost:5173';
const OUT = process.env.SMOKE_OUT ?? join(tmpdir(), 'baggage-smoke');
mkdirSync(OUT, { recursive: true });

const LANE_X = [103, 343, 590, 838];
const CANVAS_W = 941;

const today = new Date().toISOString().slice(0, 10);
const seed = (language) => JSON.stringify({
  state: {
    activeProfile: {
      userId: 'smoke-user', firstName: 'Smoke', lastName: 'Test', careHomeId: 'smoke-home',
      language, createdAt: Date.now(), soundEnabled: true, textSize: 'normal',
    },
    currentSession: {
      date: today, categoriesCompleted: [], secondsInCurrentCategory: 0, gamesPlayed: [],
      unlocksSeen: [], educationSeen: true,
    },
    settings: { language, textSize: 'normal', soundEnabled: true },
  },
  version: 0,
});

const failures = [];
const check = (ok, what) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`);
  if (!ok) failures.push(what);
};

const browser = await chromium.launch();

async function openBoard(vp, { level = 1, language = 'en' } = {}) {
  const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, hasTouch: true });
  const page = await context.newPage();
  const noise = [];
  const ends = [];
  page.on('request', (r) => {
    if (/amplitude\.com\/2\/httpapi/.test(r.url())) ends.push(...((r.postData() ?? '').match(/level_(not_)?completed/g) ?? []));
  });
  page.on('console', (m) => {
    // Local builds have a placeholder analytics key, which Amplitude refuses.
    if (m.type() === 'error' && !/amplitude/i.test(m.location().url + m.text())) noise.push(`${m.text()} ${m.location().url}`);
  });
  page.on('pageerror', (e) => noise.push(String(e)));
  await page.addInitScript(([s, lng]) => {
    localStorage.setItem('brain-training-store', s);
    localStorage.setItem('i18nextLng', lng);
  }, [seed(language), language]);
  await page.goto(`${BASE}/app/game/baggage-sort?debugLevel=${level}`);
  await page.waitForSelector('[data-bag][data-state=belt]', { timeout: 30000 });
  return { context, page, noise, ends };
}

const bag = (page) => page.evaluate(() => {
  // Only a bag whose middle is on the board: one still coming in is clipped.
  const board = document.querySelector('[data-board]').getBoundingClientRect();
  const left = Math.max(board.left, 0) + 30;
  const right = Math.min(board.right, innerWidth) - 10;
  const el = [...document.querySelectorAll('[data-bag][data-state=belt]')].find((e) => {
    const r = e.querySelector('img').getBoundingClientRect();
    const x = r.left + r.width / 2;
    return x > left && x < right;
  });
  if (!el) return null;
  const r = el.querySelector('img').getBoundingClientRect();
  return { id: el.dataset.bag, size: Number(el.dataset.size), x: r.left + r.width / 2, y: r.top + r.height / 2 };
});
const stateOf = (page, id) => page.getAttribute(`[data-bag="${id}"]`, 'data-state');
const lives = async (page) => Number(await page.getAttribute('[data-lives]', 'data-lives'));
const transforms = (page) => page.$$eval('[data-bag]', (els) => els.map((e) => e.style.transform).join('|'));

async function laneSpot(page, lane) {
  const r = await page.$eval('[data-board]', (el) => {
    const b = el.getBoundingClientRect();
    return { left: b.left, top: b.top, width: b.width };
  });
  const k = r.width / CANVAS_W;
  return { x: r.left + LANE_X[lane] * k, y: r.top + 1100 * k };
}

/** A bag on the belt and far enough in to be picked up. */
async function nextBag(page) {
  for (let i = 0; i < 80; i++) {
    const b = await bag(page);
    if (b) return b;
    await page.waitForTimeout(250);
  }
  throw new Error('no bag came in');
}

async function dragTo(page, b, lane) {
  const to = await laneSpot(page, lane);
  await page.mouse.move(b.x, b.y);
  await page.mouse.down();
  await page.mouse.move((b.x + to.x) / 2, (b.y + to.y) / 2, { steps: 5 });
  await page.mouse.move(to.x, to.y, { steps: 5 });
  await page.waitForTimeout(80);
  await page.mouse.up();
}

/** Level 1 plays Tiny and Large. */
const wrongLane = (b) => (b.size === 0 ? 3 : 0);

for (const vp of [{ name: 'phone', width: 390, height: 844 }, { name: 'tablet', width: 820, height: 1180 }]) {
  const { context, page, noise, ends } = await openBoard(vp);

  const touch = await page.$eval('[data-bag][data-state=belt] > div', (el) => {
    const r = el.getBoundingClientRect();
    return Math.min(r.width, r.height);
  });
  check(touch >= 79, `${vp.name}: bag touch area ${Math.round(touch)} px`);

  let b = await nextBag(page);
  await page.screenshot({ path: join(OUT, `${vp.name}-board.png`) });

  // A second finger, while the first holds a bag.
  await page.mouse.move(b.x, b.y);
  await page.mouse.down();
  await page.waitForTimeout(6800);
  const other = await bag(page);
  if (other) {
    await page.evaluate(({ id, x, y }) => {
      document.querySelector(`[data-bag="${id}"]`).dispatchEvent(new PointerEvent('pointerdown', {
        pointerId: 77, bubbles: true, clientX: x, clientY: y,
      }));
    }, other);
    await page.waitForTimeout(150);
  }
  check(!!other && await stateOf(page, other.id) === 'belt', `${vp.name}: a second finger picks nothing up`);
  check(await stateOf(page, b.id) === 'drag', `${vp.name}: the first finger still holds its bag`);
  const spot = await laneSpot(page, b.size);
  await page.mouse.move(spot.x, spot.y, { steps: 6 });
  await page.waitForTimeout(80);
  await page.screenshot({ path: join(OUT, `${vp.name}-held.png`) });
  await page.mouse.up();
  await page.waitForTimeout(250);
  check(['enter', 'lane', 'tip', 'bin'].includes(await stateOf(page, b.id)), `${vp.name}: a right drop joins its lane`);
  check(await lives(page) === 3, `${vp.name}: a right drop costs nothing`);
  await page.waitForTimeout(3200);
  check(['bin', 'fade', 'gone'].includes(await stateOf(page, b.id)), `${vp.name}: it reaches the bin`);
  await page.screenshot({ path: join(OUT, `${vp.name}-bin.png`) });

  b = await nextBag(page);
  await dragTo(page, b, wrongLane(b));
  await page.waitForTimeout(150);
  check(await lives(page) === 2, `${vp.name}: a wrong drop empties one heart`);
  await page.screenshot({ path: join(OUT, `${vp.name}-wrong.png`) });
  await page.waitForTimeout(2600);
  const text = await page.textContent('[data-board]');
  check(/Drag each bag/.test(text), `${vp.name}: the message gives way to the instruction`);
  await page.waitForTimeout(2600);
  check(/Drag each bag/.test(await page.textContent('[data-board]')), `${vp.name}: and does not come back`);

  // A hidden tab.
  const setHidden = (hidden) => page.evaluate((h) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') });
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => h });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
  await nextBag(page);
  await setHidden(true);
  await page.waitForTimeout(200);
  let before = await transforms(page);
  await page.waitForTimeout(1000);
  check(before === await transforms(page), `${vp.name}: a hidden tab stands still`);
  const held = await bag(page);
  await setHidden(false);
  await page.waitForTimeout(120);
  const resumed = held && await page.$eval(`[data-bag="${held.id}"] img`, (el) => {
    const r = el.getBoundingClientRect();
    return r.left + r.width / 2;
  });
  check(resumed !== null && resumed - held.x < 30, `${vp.name}: it resumes without a jump`);

  // The exit dialog, cancelled then confirmed.
  await page.getByRole('button', { name: 'Exit' }).first().click();
  await page.waitForTimeout(300);
  before = await transforms(page);
  await page.waitForTimeout(1000);
  check(before === await transforms(page), `${vp.name}: the exit dialog stands still`);
  await page.screenshot({ path: join(OUT, `${vp.name}-exit.png`) });
  await page.locator('button').filter({ hasText: /leave|exit|yes|proceed|quit/i }).last().click();
  await page.waitForTimeout(3500);
  check(!page.url().includes('/game/'), `${vp.name}: leaving goes back (${page.url()})`);
  check(ends.length === 0, `${vp.name}: leaving completes no level`);
  check(noise.length === 0, `${vp.name}: console clean ${noise.slice(0, 3).join(' / ')}`);
  await context.close();
}

// The rotate gate: a tablet tilted mid-round stands still, and the round survives.
{
  const context = await browser.newContext({ viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.addInitScript((s) => localStorage.setItem('brain-training-store', s), seed('en'));
  await page.goto(`${BASE}/app/game/baggage-sort?debugLevel=1`);
  await page.waitForSelector('[data-bag][data-state=belt]', { timeout: 30000 });
  await page.setViewportSize({ width: 1180, height: 820 });
  await page.waitForTimeout(500);
  check(await page.isVisible('.rotate-gate'), 'rotate: the gate covers the board');
  const still = await transforms(page);
  await page.waitForTimeout(1000);
  check(still === await transforms(page), 'rotate: the round stands still behind it');
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.waitForTimeout(800);
  check(still !== await transforms(page), 'rotate: and goes on once upright');

  // A pointer the browser has already dropped must not leave the bag in a dead hand.
  const b = await nextBag(page);
  await page.evaluate(({ id, x, y }) => {
    document.querySelector(`[data-bag="${id}"]`).dispatchEvent(new PointerEvent('pointerdown', {
      pointerId: 99, bubbles: true, clientX: x, clientY: y,
    }));
  }, b);
  await page.waitForTimeout(100);
  check(await stateOf(page, b.id) !== 'drag', 'lost pointer: the bag is not stuck in the hand');
  await context.close();
}

// A round lost on lives.
{
  const { context, page, noise, ends } = await openBoard({ width: 390, height: 844 });
  for (let i = 0; i < 3; i++) {
    const b = await nextBag(page);
    await dragTo(page, b, wrongLane(b));
    await page.waitForTimeout(1200);
  }
  check(await lives(page) === 0, 'lost round: no lives left');
  await page.waitForSelector('[role=dialog]', { timeout: 5000 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(OUT, 'lost-card.png') });
  await page.getByRole('button', { name: 'Replay' }).click();
  await page.waitForSelector('[data-lives="3"]', { timeout: 10000 });
  check(true, 'lost round: Replay deals a fresh round');
  await page.waitForTimeout(3500);
  // The positive control for "leaving completes no level".
  check(ends.length === 1 && ends[0] === 'level_not_completed', `lost round: reports one lost level (${ends})`);
  check(noise.length === 0, `lost round: console clean ${noise.slice(0, 3).join(' / ')}`);
  await context.close();
}

// A round played to the end, with no wrong drops.
{
  const { context, page, noise } = await openBoard({ width: 390, height: 844 });
  for (let i = 0; i < 400 && !(await page.$('[role=dialog]')); i++) {
    const b = await bag(page);
    if (b) await dragTo(page, b, b.size);
    await page.waitForTimeout(400);
  }
  check(!!(await page.$('[role=dialog]')), 'full round: reaches the end');
  await page.screenshot({ path: join(OUT, 'clear-card.png') });
  check(/12 of 12/.test(await page.textContent('[role=dialog]')), 'full round: 12 of 12 first time');
  check(noise.length === 0, `full round: console clean ${noise.slice(0, 3).join(' / ')}`);
  await context.close();
}

// The top level, and the longest copy, on the smallest phone.
for (const [language, level] of [['en', 28], ['hi', 11], ['kn', 11]]) {
  const { context, page, noise } = await openBoard({ width: 360, height: 640 }, { level, language });
  await page.waitForTimeout(6000);
  await page.screenshot({ path: join(OUT, `small-${language}-l${level}.png`) });
  check(noise.length === 0, `360x640 ${language}: console clean ${noise.slice(0, 3).join(' / ')}`);
  await context.close();
}

await browser.close();
console.log(failures.length ? `\n${failures.length} failed. Shots: ${OUT}` : `\nAll passed. Shots: ${OUT}`);
process.exit(failures.length ? 1 : 0);
