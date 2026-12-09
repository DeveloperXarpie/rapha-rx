/**
 * Everything that moves in a Baggage Sort round, without the DOM: the belts, the hand, the
 * lanes and the bins. The board advances it once a frame and draws what it finds; while the
 * board is paused nothing advances, so every timer here (spawns, the bin's glow) is paused too.
 * The motion is the approved prototype's (docs/baggage-sort/prototype-v4.html).
 */
import type { BaggageSortParams } from '../../../lib/dynamicDifficulty';
import {
  BAG_PX, BELT_END, BELT_Y, BIN_Y, CANVAS_W, LANES, LANE_TOP, laneAt, type Size,
} from './geometry';
import { isFull, laneScale, laneX, stopY } from './lanes';
import { BOUNCE, G, MAX_DT, bounce, launch, springs, step, type Body } from './physics';
import {
  SIZES_IN_PLAY, binned, createRound, drop, reachEnd, roundMetrics, type BagSpec, type BaggageSortMetrics,
  type RoundState,
} from './round';

export type BagState =
  | 'waiting' // not on the belt yet, or waiting to come round again
  | 'belt' | 'drag'
  | 'fly' // tossed back to the top belt
  | 'enter' // hopping onto its lane
  | 'lane'
  | 'tip' // falling off the lane's end into the bin
  | 'bin' | 'fade'
  | 'lost' // falling into the lost-luggage cart
  | 'gone';

export interface SimBag {
  index: number;
  size: Size;
  state: BagState;
  body: Body;
  scale: number;
  glow: boolean;
  /** The furthest along the belt it has been this lap: a toss never takes it back. */
  beltX: number;
  /** Flight: seconds left and where it lands. */
  t: number;
  tx: number;
  ty: number;
}

export interface SimEvents {
  tick(): void;
  pick(): void;
  whoosh(): void;
  thud(size: Size, k: number, rattle: boolean): void;
  bin(size: Size, k: number): void;
  chime(n: number): void;
  full(lane: Size): void;
  wrong(lane: Size): void;
  over(how: 'lives' | 'done'): void;
  /** The round state or a lane changed. */
  changed(): void;
}

export interface Sim {
  readonly round: RoundState;
  readonly bags: readonly SimBag[];
  readonly lanes: readonly (readonly number[])[];
  /** How far the belts have run, px. */
  readonly beltOffset: number;
  readonly laneOffset: number;
  advance(dt: number): void;
  /** False when the bag cannot be picked up, or a hand already holds one. */
  grab(bag: number, x: number, y: number): boolean;
  moveTo(x: number, y: number): void;
  release(): void;
  /** Lets go without dropping: back to the belt, nothing recorded. */
  cancel(): void;
  /** What the round logs. The duration is board time: no pauses, no loading, no end card. */
  metrics(): BaggageSortMetrics & { durationSeconds: number };
  /** The lane in play under the held bag. */
  aim(): Size | null;
}

/** A held bag is drawn this far above the finger. */
const LIFT = 30;
/** A bag held longer than this slips back to the belt, so a round always ends. */
export const MAX_HOLD_S = 10;
/** Where a bag on its second lap drops into the cart, which is drawn around this point. */
export const CART = { x: 880, y: 722 } as const;
const LOST_FALL_S = 0.35;
const GLOW_AFTER_S = 0.25;
const FADE_AFTER_S = 2.25;
export const FADE_S = 0.45;
/** Belt px between motor ticks: two slats. */
const TICK_PX = 68;
const ENTRY_AIR = 20;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export function createSim(
  params: BaggageSortParams, schedule: readonly BagSpec[], ev: SimEvents, reduced = false,
): Sim {
  const inPlay = SIZES_IN_PLAY[params.sizes];
  let round = createRound(schedule);
  let now = 0;
  let overAt: number | null = null;
  let beltOffset = 0;
  let laneOffset = 0;
  let tickAcc = 0;
  let sorted = 0;
  let nextSpawn = 0;
  let timers: { at: number; run: () => void }[] = [];
  /** Bags waiting to come round again, in the order they ran off. */
  let lapped: number[] = [];
  let held: { bag: SimBag; since: number; dx: number; dy: number; tx: number; ty: number } | null = null;

  const lanes: number[][] = [[], [], [], []];
  const bags: SimBag[] = schedule.map(({ index, size }) => ({
    index, size, state: 'waiting', scale: 1, glow: false, beltX: -Infinity, t: 0, tx: 0, ty: 0,
    body: { x: -BAG_PX[size].w / 2, y: BELT_Y, vx: 0, vy: 0, rot: 0, vrot: 0, squash: 0, vsquash: 0 },
  }));

  const after = (s: number, run: () => void) => { timers.push({ at: now + s, run }); };
  const setRound = (next: RoundState) => {
    const was = round.over;
    round = next;
    ev.changed();
    if (was !== null || next.over === null) return;
    overAt = now;
    ev.over(next.over);
  };
  const kick = (b: SimBag, amount: number) => { if (!reduced) b.body.vsquash += amount * 40; };
  const settle = (b: SimBag, dt: number, tilt = 0) => { if (!reduced) b.body = springs(b.body, dt, tilt); };
  const ease = (from: number, to: number, rate: number, dt: number) => from + (to - from) * Math.min(1, dt * rate);

  // ─── The top belt ──────────────────────────────────────────────────────────

  function enterBelt(b: SimBag) {
    b.state = 'belt';
    b.scale = 1;
    b.beltX = -Infinity;
    b.body = { ...b.body, x: -BAG_PX[b.size].w / 2, y: BELT_Y, vx: 0, vy: 0, rot: 0, vrot: 0, squash: 0, vsquash: 0 };
  }

  /** Room behind the last bag in, and time to be clear before the next scheduled one. */
  function canReenter(b: SimBag): boolean {
    const clear = bags.every((o) =>
      (o.state !== 'belt' && o.state !== 'fly') || o.body.x - BAG_PX[o.size].w / 2 >= ENTRY_AIR);
    if (!clear) return false;
    if (nextSpawn >= schedule.length) return true;
    const gapPx = ((schedule[nextSpawn].spawnAtMs / 1000) - now) * params.beltSpeed;
    return gapPx >= BAG_PX[b.size].w + ENTRY_AIR;
  }

  function bringIn() {
    while (nextSpawn < schedule.length && schedule[nextSpawn].spawnAtMs / 1000 <= now) {
      enterBelt(bags[nextSpawn]);
      nextSpawn++;
    }
    if (lapped.length > 0 && canReenter(bags[lapped[0]])) {
      enterBelt(bags[lapped[0]]);
      lapped = lapped.slice(1);
    }
  }

  /** A bag on its second lap leaves sooner, over the cart. */
  function pastEnd(b: SimBag, x: number): boolean {
    return round.laps[b.index] > 0 ? x >= CART.x : x - BAG_PX[b.size].w / 2 > CANVAS_W;
  }

  function offTheEnd(b: SimBag) {
    const r = reachEnd(round, b.index, now * 1000);
    if (r.result === 'lap') {
      b.state = 'waiting';
      lapped = [...lapped, b.index];
    } else if (r.result === 'lost') {
      b.state = reduced ? 'gone' : 'lost';
      if (reduced) ev.thud(b.size, 0.4, true);
      b.body = launch(b.body, CART.x + 20, CART.y, LOST_FALL_S);
      b.t = LOST_FALL_S;
    }
    setRound(r.state);
  }

  // ─── Flights ───────────────────────────────────────────────────────────────

  function fly(b: SimBag, tx: number, ty: number, t: number, state: 'fly' | 'enter') {
    b.state = state;
    b.t = t;
    b.tx = tx;
    b.ty = ty;
    b.body = { ...launch(b.body, tx, ty, t), vrot: (Math.random() < 0.5 ? -1 : 1) * 60 };
  }

  function tossToBelt(b: SimBag) {
    const tx = Math.max(b.beltX, clamp(b.body.x, 80, CANVAS_W - 160));
    if (reduced) {
      b.state = 'belt';
      b.scale = 1;
      b.body = { ...b.body, x: tx, y: BELT_Y, vx: 0, vy: 0 };
      ev.whoosh();
      return;
    }
    const t = clamp(0.3 + Math.abs(b.body.y - BELT_Y) / 1800, 0.3, 0.7);
    fly(b, tx + params.beltSpeed * t, BELT_Y, t, 'fly');
    ev.whoosh();
  }

  function sendDown(b: SimBag, lane: Size) {
    lanes[lane].push(b.index);
    const stop = stopY(lanes[lane].length - 1, b.size);
    const ty = clamp(b.body.y, LANE_TOP, Math.min(stop, BELT_END - 10));
    if (reduced) {
      b.state = 'lane';
      b.scale = laneScale(lane);
      b.body = { ...b.body, x: laneX(lane, ty), y: ty, vx: 0, vy: 0 };
      ev.thud(b.size, 0.55, true);
    } else {
      fly(b, laneX(lane, ty), ty, 0.32, 'enter');
    }
  }

  function inBin(b: SimBag) {
    b.state = 'bin';
    const n = ++sorted;
    after(GLOW_AFTER_S, () => { b.glow = true; ev.chime(n); });
    after(FADE_AFTER_S, () => {
      b.state = 'fade';
      setRound(binned(round, b.index));
    });
    after(FADE_AFTER_S + FADE_S, () => {
      b.state = 'gone';
      lanes[b.size] = lanes[b.size].filter((i) => i !== b.index);
      ev.changed();
    });
  }

  // ─── One bag, one frame ────────────────────────────────────────────────────

  function moveFlight(b: SimBag, dt: number) {
    b.body = step(b.body, dt);
    // The belt runs on under a bag in the air, or tapping it over and over would stop it.
    if (b.state === 'fly') b.beltX += params.beltSpeed * dt;
    b.body.rot += b.body.vrot * dt;
    b.body.vrot *= 0.9;
    b.t -= dt;
    b.scale = ease(b.scale, b.state === 'enter' ? laneScale(b.size) : 1, 10, dt);
    if (b.t > 0) return;
    const landed = bounce({ ...b.body, x: b.tx, y: b.ty }, b.ty, BOUNCE.belt);
    b.body = landed.body;
    kick(b, clamp(landed.speed / 9000, 0.06, 0.22));
    if (b.state === 'enter') {
      ev.thud(b.size, 0.55, true);
      b.state = 'lane';
      b.body.vy = 0;
      return;
    }
    ev.thud(b.size, clamp(landed.speed / 2200, 0.2, 1), true);
    if (landed.rests) {
      b.state = 'belt';
    } else {
      b.t = (2 * -b.body.vy) / G;
      b.body.vx = params.beltSpeed;
      b.tx = b.body.x + params.beltSpeed * b.t;
    }
  }

  function moveInLane(b: SimBag, dt: number) {
    const k = lanes[b.size].indexOf(b.index);
    const end = Math.min(stopY(k, b.size), BELT_END);
    if (b.body.y < end) {
      b.body.y = Math.min(end, b.body.y + params.slideSpeed * dt);
      if (b.body.y >= end && k > 0) {
        kick(b, 0.1); // bumps into the bag ahead
        ev.thud(b.size, 0.2, false);
      }
    }
    b.body.x = ease(b.body.x, laneX(b.size, b.body.y), 12, dt);
    b.scale = ease(b.scale, laneScale(b.size), 10, dt);
    settle(b, dt);
    if (k !== 0 || b.body.y < BELT_END - 0.5) return;
    if (reduced) {
      b.body = { ...b.body, x: LANES[b.size].bin, y: BIN_Y };
      ev.bin(b.size, 0.25);
      inBin(b);
      return;
    }
    b.state = 'tip';
    b.body = { ...b.body, vx: 0, vy: params.slideSpeed, vrot: 90 };
  }

  function moveTipping(b: SimBag, dt: number) {
    b.body = step(b.body, dt);
    b.body.x = ease(b.body.x, LANES[b.size].bin, 10, dt);
    b.body.rot += b.body.vrot * dt;
    b.body.vrot *= 0.92;
    const landed = bounce(b.body, BIN_Y, BOUNCE.bin);
    if (!landed.hit) return;
    b.body = landed.body;
    kick(b, clamp(landed.speed / 7000, 0.08, 0.25));
    ev.bin(b.size, clamp(landed.speed / 2600, 0.25, 1));
    if (landed.rests) inBin(b);
  }

  function moveHeld(b: SimBag, dt: number) {
    if (!held) return;
    if (now - held.since >= MAX_HOLD_S) {
      cancelHold();
      return;
    }
    const x = ease(b.body.x, held.tx, 22, dt);
    const vx = (x - b.body.x) / Math.max(dt, 1e-3);
    b.body.x = x;
    b.body.y = ease(b.body.y, held.ty, 22, dt);
    b.scale = ease(b.scale, 1.1, 12, dt);
    settle(b, dt, clamp(vx * 0.02, -16, 16));
  }

  function move(b: SimBag, dt: number) {
    switch (b.state) {
      case 'belt': {
        if (round.over !== null) return;
        b.body.x += params.beltSpeed * dt;
        b.beltX = Math.max(b.beltX, b.body.x);
        settle(b, dt);
        if (pastEnd(b, b.body.x)) offTheEnd(b);
        return;
      }
      case 'drag': moveHeld(b, dt); return;
      case 'fly': case 'enter': moveFlight(b, dt); return;
      case 'lane': moveInLane(b, dt); return;
      case 'tip': moveTipping(b, dt); return;
      case 'bin': b.body.x = ease(b.body.x, LANES[b.size].bin, 10, dt); settle(b, dt); return;
      case 'lost':
        b.body = step(b.body, dt);
        b.scale = ease(b.scale, 0.35, 6, dt);
        b.t -= dt;
        if (b.t <= 0) {
          ev.thud(b.size, 0.4, true);
          b.state = 'gone';
        }
        return;
      default:
    }
  }

  /** Ends the hold with the bag where the finger was. */
  function letGo(): SimBag | null {
    if (!held) return null;
    const { bag, tx, ty } = held;
    held = null;
    bag.body = { ...bag.body, x: tx, y: ty };
    if (reduced) bag.scale = 1;
    return bag;
  }

  function cancelHold() {
    const b = letGo();
    if (b) tossToBelt(b);
  }

  function laneUnder(b: SimBag, x: number, y: number): Size | null {
    const lane = laneAt(x, y - BAG_PX[b.size].h / 2);
    return lane !== null && inPlay.includes(lane) ? lane : null;
  }

  return {
    get round() { return round; },
    get bags() { return bags; },
    get lanes() { return lanes; },
    get beltOffset() { return beltOffset; },
    get laneOffset() { return laneOffset; },

    advance(frame) {
      const dt = Math.min(frame, MAX_DT);
      now += dt;
      if (round.over === null) {
        const moved = params.beltSpeed * dt;
        beltOffset += moved;
        laneOffset += params.slideSpeed * dt;
        tickAcc += moved;
        if (tickAcc >= TICK_PX) {
          tickAcc -= TICK_PX;
          ev.tick();
        }
        bringIn();
      }
      const due = timers.filter((x) => x.at <= now);
      timers = timers.filter((x) => x.at > now);
      due.forEach((x) => x.run());
      for (const b of bags) move(b, dt);
    },

    grab(index, x, y) {
      const bag = bags[index];
      if (held || round.over !== null || (bag.state !== 'belt' && bag.state !== 'fly')) return false;
      // No belt left under it: let it land and go.
      if (pastEnd(bag, Math.max(bag.beltX, bag.state === 'belt' ? bag.body.x : -Infinity))) return false;
      bag.beltX = Math.max(bag.beltX, bag.state === 'belt' ? bag.body.x : -Infinity);
      held = { bag, since: now, dx: bag.body.x - x, dy: bag.body.y - y, tx: bag.body.x, ty: bag.body.y - LIFT };
      bag.state = 'drag';
      kick(bag, -0.12);
      ev.pick();
      return true;
    },

    moveTo(x, y) {
      if (!held) return;
      held.tx = x + held.dx;
      held.ty = y + held.dy - LIFT;
    },

    release() {
      const b = letGo();
      if (!b) return;
      const lane = laneUnder(b, b.body.x, b.body.y);
      if (lane === null) {
        tossToBelt(b);
        return;
      }
      const r = drop(round, b.index, lane, isFull(lanes[lane], params.laneCapacity), now * 1000);
      if (r.result === 'accepted') {
        sendDown(b, lane);
      } else {
        tossToBelt(b);
        if (r.result === 'full') ev.full(lane);
        if (r.result === 'wrong') ev.wrong(lane);
      }
      setRound(r.state);
    },

    cancel: cancelHold,

    metrics() {
      return { ...roundMetrics(round), durationSeconds: Math.round(overAt ?? now) };
    },

    aim() {
      return held ? laneUnder(held.bag, held.tx, held.ty) : null;
    },
  };
}
