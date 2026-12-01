import { describe, it, expect, vi } from 'vitest';
import type { BaggageSortParams } from '../../../../lib/dynamicDifficulty';
import { BAG_PX, BELT_Y, CANVAS_W, LANES, LANE_SCALE, type Size } from '../geometry';
import type { BagSpec } from '../round';
import { MAX_HOLD_S, createSim, type Sim, type SimEvents } from '../sim';

const PARAMS: BaggageSortParams = {
  sizes: 4, colours: 1, beltSpeed: 100, spawnIntervalMs: 4000, bagCount: 12, laneCapacity: 2, slideSpeed: 200,
};

const bagsOf = (...sizes: Size[]): BagSpec[] =>
  sizes.map((size, index) => ({ index, size, colour: 1, spawnAtMs: index * PARAMS.spawnIntervalMs }));

function events() {
  return {
    tick: vi.fn(), pick: vi.fn(), whoosh: vi.fn(), thud: vi.fn(), bin: vi.fn(), chime: vi.fn(),
    full: vi.fn(), wrong: vi.fn(), over: vi.fn(), changed: vi.fn(),
  } satisfies SimEvents;
}

function setup(schedule: BagSpec[], over: Partial<BaggageSortParams> = {}, reduced = false) {
  const ev = events();
  const sim = createSim({ ...PARAMS, ...over }, schedule, ev, reduced);
  return { sim, ev };
}

const run = (sim: Sim, seconds: number) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) sim.advance(1 / 60);
};

/** Picks a bag up, carries it over a lane (or nowhere) and lets go. */
function carry(sim: Sim, bag: number, to: Size | 'belt') {
  const b = sim.bags[bag];
  expect(sim.grab(bag, b.body.x, b.body.y)).toBe(true);
  if (to === 'belt') sim.moveTo(400, 500);
  else sim.moveTo(LANES[to].bin, 1000);
  sim.advance(1 / 60);
  sim.release();
}

describe('the top belt', () => {
  it('brings bags in on schedule and moves them at belt speed', () => {
    const { sim } = setup(bagsOf(0, 3));
    run(sim, 1);
    expect(sim.bags.map((b) => b.state)).toEqual(['belt', 'waiting']);
    expect(sim.bags[0].body.x).toBeCloseTo(-BAG_PX[0].w / 2 + 100, -1);
    run(sim, 3.2);
    expect(sim.bags[1].state).toBe('belt');
  });

  it('does nothing while it is not advanced, so a pause costs no belt', () => {
    const { sim } = setup(bagsOf(0));
    run(sim, 1);
    const x = sim.bags[0].body.x;
    sim.advance(30); // the first frame after a long pause
    expect(sim.bags[0].body.x - x).toBeLessThanOrEqual(100 * 0.05 + 0.001);
  });

  it('brings a missed bag round once, then loses it', () => {
    const { sim, ev } = setup(bagsOf(0));
    run(sim, 11);
    expect(sim.round.laps[0]).toBe(1);
    expect(sim.round.outcome[0]).toBe('miss');
    expect(sim.bags[0].state).toBe('belt');
    expect(sim.bags[0].body.x).toBeLessThan(CANVAS_W / 2);
    run(sim, 12);
    expect(sim.round.over).toBe('done');
    expect(ev.over).toHaveBeenCalledExactlyOnceWith('done');
  });

  it('never lets a lapped bag take the place of a scheduled one', () => {
    // 220 px between bags: a Large lapped bag fits nowhere until the schedule is empty.
    const schedule = bagsOf(3, 3, 3, 3, 3, 3, 3, 3).map((b) => ({ ...b, spawnAtMs: b.index * 2200 }));
    const { sim } = setup(schedule, { spawnIntervalMs: 2200 });
    for (let f = 0; f < 60 * 30; f++) {
      sim.advance(1 / 60);
      const xs = sim.bags.filter((b) => b.state === 'belt').map((b) => b.body.x).sort((a, b) => a - b);
      for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1]).toBeGreaterThanOrEqual(BAG_PX[3].w);
    }
    expect(sim.round.laps.every((n) => n >= 1)).toBe(true);
  });
});

describe('dropping', () => {
  it('sends a right bag down its lane into the bin, then frees the lane', () => {
    const { sim, ev } = setup(bagsOf(0, 1));
    run(sim, 2);
    carry(sim, 0, 0);
    expect(sim.lanes[0]).toEqual([0]);
    expect(sim.bags[0].state).toBe('enter');
    run(sim, 3.2);
    expect(ev.bin).toHaveBeenCalled();
    expect(ev.chime).toHaveBeenCalledExactlyOnceWith(1);
    expect(sim.bags[0].body.x).toBeCloseTo(LANES[0].bin, 0);
    expect(sim.bags[0].scale).toBeCloseTo(LANE_SCALE, 1);
    run(sim, 3);
    expect(sim.bags[0].state).toBe('gone');
    expect(sim.lanes[0]).toEqual([]);
    expect(sim.round.done[0]).toBe(true);
  });

  it('tosses a wrong bag back and reports the lane dropped on', () => {
    const { sim, ev } = setup(bagsOf(0));
    run(sim, 2);
    carry(sim, 0, 3);
    expect(ev.wrong).toHaveBeenCalledExactlyOnceWith(3);
    expect(sim.round.lives).toBe(2);
    run(sim, 1.5);
    expect(sim.bags[0].state).toBe('belt');
    expect(sim.bags[0].body.y).toBe(BELT_Y);
  });

  it('keeps a full lane shut, at no cost', () => {
    const { sim, ev } = setup(bagsOf(0, 0), { laneCapacity: 1, spawnIntervalMs: 1500 });
    run(sim, 2);
    carry(sim, 0, 0);
    run(sim, 3);
    carry(sim, 1, 0);
    expect(ev.full).toHaveBeenCalledExactlyOnceWith(0);
    expect(sim.lanes[0]).toEqual([0]);
    expect(sim.round.lives).toBe(3);
  });

  it('does not count a drop outside the lanes, or on a lane not in play', () => {
    const { sim } = setup(bagsOf(0), { sizes: 2 });
    run(sim, 2);
    carry(sim, 0, 'belt');
    run(sim, 1.5);
    carry(sim, 0, 1); // Small is not in play with two sizes
    expect(sim.round.drops).toHaveLength(0);
    expect(sim.round.lives).toBe(3);
    run(sim, 1.5);
    expect(sim.bags[0].state).toBe('belt');
  });

  it('queues bags in a lane and sends the next one on', () => {
    const { sim } = setup(bagsOf(0, 0), { spawnIntervalMs: 1500 });
    run(sim, 2);
    carry(sim, 0, 0);
    run(sim, 3);
    carry(sim, 1, 0);
    expect(sim.lanes[0]).toEqual([0, 1]);
    run(sim, 15);
    expect(sim.round.over).toBe('done');
  });
});

describe('the hand', () => {
  it('holds one bag at a time', () => {
    const { sim } = setup(bagsOf(0, 1));
    run(sim, 5);
    expect(sim.grab(0, sim.bags[0].body.x, BELT_Y)).toBe(true);
    expect(sim.grab(1, sim.bags[1].body.x, BELT_Y)).toBe(false);
    expect(sim.bags[1].state).toBe('belt');
  });

  it('cannot pick up a bag that is not on the belt yet, or already in a lane', () => {
    const { sim } = setup(bagsOf(0, 1));
    run(sim, 2);
    expect(sim.grab(1, 0, BELT_Y)).toBe(false);
    carry(sim, 0, 0);
    expect(sim.grab(0, 0, 1000)).toBe(false);
  });

  it('a cancelled drag goes back to the belt and is not a drop', () => {
    const { sim } = setup(bagsOf(0));
    run(sim, 2);
    sim.grab(0, sim.bags[0].body.x, BELT_Y);
    sim.moveTo(LANES[3].bin, 1000);
    sim.cancel();
    expect(sim.round.drops).toHaveLength(0);
    expect(sim.round.lives).toBe(3);
    run(sim, 1.5);
    expect(sim.bags[0].state).toBe('belt');
  });

  it('a held bag stays off the belt, but not for ever', () => {
    const { sim } = setup(bagsOf(0));
    run(sim, 2);
    sim.grab(0, sim.bags[0].body.x, BELT_Y);
    run(sim, MAX_HOLD_S - 0.5);
    expect(sim.bags[0].state).toBe('drag');
    run(sim, 1);
    expect(sim.bags[0].state).not.toBe('drag');
    expect(sim.round.drops).toHaveLength(0);
    run(sim, 40);
    expect(sim.round.over).toBe('done');
  });

  it.each([0.1, 1])('a bag tapped every %f s still moves along, so the round ends', (every) => {
    for (const reduced of [false, true]) {
      const { sim } = setup(bagsOf(0), {}, reduced);
      for (let t = 0; t < 120 && sim.round.over === null; t += every) {
        const b = sim.bags[0];
        if (sim.grab(0, b.body.x, b.body.y)) {
          sim.advance(1 / 60);
          sim.release();
        }
        run(sim, every);
      }
      expect(sim.round.over, `reduced ${reduced}`).toBe('done');
      expect(sim.round.drops).toHaveLength(0);
    }
  });

  it('a bag grabbed on every possible frame still runs off the end', () => {
    for (const reduced of [false, true]) {
      const { sim } = setup(bagsOf(0), {}, reduced);
      for (let f = 0; f < 60 * 300 && sim.round.over === null; f++) {
        sim.advance(1 / 60);
        const b = sim.bags[0];
        if (sim.grab(0, b.body.x, b.body.y)) sim.release();
      }
      expect(sim.round.over, `reduced ${reduced}`).toBe('done');
    }
  });

  it('a bag tossed from a lane behind it lands no further back than it had got', () => {
    const { sim } = setup(bagsOf(3));
    run(sim, 7);
    const x = sim.bags[0].body.x;
    carry(sim, 0, 0);
    run(sim, 1.5);
    expect(sim.bags[0].state).toBe('belt');
    expect(sim.bags[0].body.x).toBeGreaterThanOrEqual(x);
  });

  it('reports the lane under the held bag', () => {
    const { sim } = setup(bagsOf(0));
    run(sim, 2);
    expect(sim.aim()).toBeNull();
    sim.grab(0, sim.bags[0].body.x, BELT_Y);
    sim.moveTo(LANES[2].bin, 1000);
    expect(sim.aim()).toBe(2);
    sim.release();
    expect(sim.aim()).toBeNull();
  });
});

describe('the end of the round', () => {
  function loseAll() {
    const { sim, ev } = setup(bagsOf(0, 0, 0, 0));
    run(sim, 2);
    for (let i = 0; i < 3; i++) {
      carry(sim, i, 3);
      if (i < 2) run(sim, 4);
    }
    return { sim, ev };
  }

  it('ends on the third wrong drop and stops the belt', () => {
    const { sim, ev } = loseAll();
    expect(sim.round.over).toBe('lives');
    expect(ev.over).toHaveBeenCalledExactlyOnceWith('lives');
    const x = sim.bags[1].body.x;
    run(sim, 2);
    expect(sim.bags[1].body.x).toBe(x);
    expect(sim.bags[3].state).toBe('waiting');
  });

  it('picks nothing up once it is over', () => {
    const { sim } = loseAll();
    expect(sim.grab(1, sim.bags[1].body.x, BELT_Y)).toBe(false);
  });
});

describe('metrics', () => {
  it('logs the board time the round took, and stops counting at its end', () => {
    const { sim } = setup(bagsOf(0));
    run(sim, 2);
    expect(sim.metrics().durationSeconds).toBe(2);
    run(sim, 40);
    const ended = sim.metrics().durationSeconds;
    expect(ended).toBeLessThan(30);
    run(sim, 5);
    expect(sim.metrics().durationSeconds).toBe(ended);
  });
});

describe('reduced motion', () => {
  it('keeps the sounds of a landing, a toss back and a lost bag', () => {
    const landed = setup(bagsOf(0), {}, true);
    run(landed.sim, 2);
    carry(landed.sim, 0, 0);
    expect(landed.ev.thud).toHaveBeenCalledWith(0, 0.55, true);

    const tossed = setup(bagsOf(0), {}, true);
    run(tossed.sim, 2);
    carry(tossed.sim, 0, 'belt');
    expect(tossed.ev.whoosh).toHaveBeenCalledOnce();

    const lost = setup(bagsOf(0), {}, true);
    run(lost.sim, 25);
    expect(lost.ev.thud).toHaveBeenCalledExactlyOnceWith(0, 0.4, true);
  });

  it('moves bags straight to their stops, with no bounce, squash or tilt', () => {
    const { sim } = setup(bagsOf(0), {}, true);
    run(sim, 2);
    carry(sim, 0, 3);
    expect(sim.bags[0].state).toBe('belt');
    expect(sim.bags[0].body.y).toBe(BELT_Y);
    carry(sim, 0, 0);
    expect(sim.bags[0].state).toBe('lane');
    for (let i = 0; i < 200; i++) {
      sim.advance(1 / 60);
      expect(sim.bags[0].body).toMatchObject({ rot: 0, squash: 0 });
    }
    expect(sim.bags[0].state).toBe('bin');
  });
});
