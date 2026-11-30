/** Bag physics, ported from the approved prototype. Distances are stage px. */

/** Gravity, px/s^2. */
export const G = 3200;
/** The longest frame: a slow frame, or one after a pause, moves things no further. */
export const MAX_DT = 0.05;

/** What a landing gives back: the rebound share, and the speed under which it rests. */
export const BOUNCE = {
  belt: { restitution: 0.28, restBelow: 900 },
  bin: { restitution: 0.25, restBelow: 700 },
} as const;

export interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Degrees. */
  rot: number;
  vrot: number;
  /** 0 at rest; positive is wider and shorter. */
  squash: number;
  vsquash: number;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** The ballistic arc from where the body is to (tx, ty) in t seconds. */
export function launch(b: Body, tx: number, ty: number, t: number): Body {
  return { ...b, vx: (tx - b.x) / t, vy: (ty - b.y - 0.5 * G * t * t) / t };
}

/** One frame of free flight. Trapezoidal, so an arc lands where `launch` aimed it. */
export function step(b: Body, dt: number): Body {
  const d = Math.min(dt, MAX_DT);
  return { ...b, x: b.x + b.vx * d, y: b.y + b.vy * d + 0.5 * G * d * d, vy: b.vy + G * d };
}

/** Squash springs back to nothing, the tilt to `rotTarget`. */
export function springs(b: Body, dt: number, rotTarget = 0): Body {
  const d = Math.min(dt, MAX_DT);
  const vsquash = b.vsquash + (-520 * b.squash - 16 * b.vsquash) * d;
  const vrot = b.vrot + (180 * (rotTarget - b.rot) - 14 * b.vrot) * d;
  return {
    ...b,
    vsquash, squash: clamp(b.squash + vsquash * d, -0.25, 0.3),
    vrot, rot: b.rot + vrot * d,
  };
}

export function bounce(
  b: Body, floorY: number, surface: { restitution: number; restBelow: number },
): { body: Body; hit: boolean; speed: number; rests: boolean } {
  const speed = b.vy;
  if (b.y < floorY) return { body: b, hit: false, speed, rests: false };
  const rests = speed <= surface.restBelow;
  return { body: { ...b, y: floorY, vy: rests ? 0 : -speed * surface.restitution }, hit: true, speed, rests };
}
