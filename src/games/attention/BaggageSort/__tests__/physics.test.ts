import { describe, it, expect } from 'vitest';
import { BOUNCE, MAX_DT, bounce, launch, springs, step, type Body } from '../physics';

const body = (over: Partial<Body> = {}): Body =>
  ({ x: 100, y: 900, vx: 0, vy: 0, rot: 0, vrot: 0, squash: 0, vsquash: 0, ...over });

describe('launch', () => {
  it('reaches its target after the given time', () => {
    const t = 0.5;
    let b = launch(body(), 400, 634, t);
    for (let i = 0; i < t * 120; i++) b = step(b, 1 / 120);
    expect(Math.abs(b.x - 400)).toBeLessThan(2);
    expect(Math.abs(b.y - 634)).toBeLessThan(2);
  });
});

describe('step', () => {
  it('never moves a body further than the longest frame allows', () => {
    const b = body({ vx: 300, vy: 300 });
    expect(step(b, 1)).toEqual(step(b, MAX_DT));
    expect(MAX_DT).toBe(0.05);
  });
});

describe('springs', () => {
  it.each([1 / 60, MAX_DT])('settle squash and tilt within 1.5 s at dt %f', (dt) => {
    let b = body({ squash: 0.3, rot: 16 });
    for (let t = 0; t < 1.5; t += dt) b = springs(b, dt);
    expect(Math.abs(b.squash)).toBeLessThan(0.01);
    expect(Math.abs(b.rot)).toBeLessThan(0.5);
  });
  it('keeps the squash inside the drawable range', () => {
    let b = body({ vsquash: 100 });
    b = springs(b, 1 / 60);
    expect(b.squash).toBeLessThanOrEqual(0.3);
  });
  it('tilts toward a target', () => {
    let b = body();
    for (let i = 0; i < 120; i++) b = springs(b, 1 / 60, 10);
    expect(b.rot).toBeCloseTo(10, 0);
  });
});

describe('bounce', () => {
  it('reflects a fast body off the floor, scaled by the restitution', () => {
    const r = bounce(body({ y: 640, vy: 1000 }), 634, BOUNCE.belt);
    expect(r).toMatchObject({ hit: true, speed: 1000, rests: false });
    expect(r.body.vy).toBeCloseTo(-280);
    expect(r.body.y).toBe(634);
  });
  it('lets a slow body rest', () => {
    const r = bounce(body({ y: 640, vy: 500 }), 634, BOUNCE.belt);
    expect(r).toMatchObject({ hit: true, rests: true });
    expect(r.body.vy).toBe(0);
  });
  it('leaves a body above the floor alone', () => {
    const b = body({ y: 600, vy: 1000 });
    expect(bounce(b, 634, BOUNCE.belt)).toEqual({ body: b, hit: false, speed: 1000, rests: false });
  });
});
