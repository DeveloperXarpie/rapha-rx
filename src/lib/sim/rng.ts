/** Seeded randomness for the resident simulator: the same seed always gives the same run. */
export type Rng = () => number;

/** mulberry32: small, fast, good enough for simulation. Returns values in [0, 1). */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A normal sample (Box-Muller). */
export function normal(rng: Rng, mean: number, sd: number): number {
  const u = 1 - rng();
  const v = rng();
  return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** A positive duration around `median`, right-skewed like human response times. */
export function logNormalMs(rng: Rng, median: number, spread: number): number {
  return median * Math.exp(normal(rng, 0, spread));
}

/**
 * Runs `fn` with `Math.random` replaced by the seeded stream, so game modules that call it
 * directly (Baggage Sort's toss spin, Spot Focus's board) stay deterministic. Restored after.
 */
export function withSeededMathRandom<T>(rng: Rng, fn: () => T): T {
  const original = Math.random;
  Math.random = rng;
  try {
    return fn();
  } finally {
    Math.random = original;
  }
}

/** An independent stream per label, so adding one stream never shifts another's dice. */
export function fork(seed: number, label: string): Rng {
  let h = seed >>> 0;
  for (let i = 0; i < label.length; i++) h = Math.imul(h ^ label.charCodeAt(i), 0x9e3779b1) >>> 0;
  return mulberry32(h);
}
