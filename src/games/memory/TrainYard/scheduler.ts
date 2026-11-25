/**
 * Every timer the board runs, in one place, so that all of them can be cancelled on
 * unmount and paused while the tab is hidden or the exit dialog is open: a study window that ran on
 * would be study time the resident never had. Pure, so it is tested with a fake clock.
 */

export interface Clock {
  now(): number;
  set(fn: () => void, ms: number): number;
  clear(id: number): void;
}

export const browserClock: Clock = {
  now: () => Date.now(),
  set: (fn, ms) => window.setTimeout(fn, ms),
  clear: (id) => window.clearTimeout(id),
};

export interface Scheduler {
  /** Runs `fn` after `ms` of unpaused time. Returns a cancel function. */
  later(fn: () => void, ms: number): () => void;
  pause(): void;
  resume(): void;
  cancelAll(): void;
}

interface Pending {
  fn: () => void;
  remaining: number;
  startedAt: number;
  id: number | null;
}

export function createScheduler(clock: Clock): Scheduler {
  const pending = new Set<Pending>();
  let paused = false;

  function arm(p: Pending) {
    p.startedAt = clock.now();
    p.id = clock.set(() => {
      pending.delete(p);
      p.fn();
    }, p.remaining);
  }

  return {
    later(fn, ms) {
      const p: Pending = { fn, remaining: Math.max(0, ms), startedAt: 0, id: null };
      pending.add(p);
      if (!paused) arm(p);
      return () => {
        if (p.id !== null) clock.clear(p.id);
        pending.delete(p);
      };
    },
    pause() {
      if (paused) return;
      paused = true;
      const now = clock.now();
      for (const p of pending) {
        if (p.id === null) continue;
        clock.clear(p.id);
        p.id = null;
        p.remaining = Math.max(0, p.remaining - (now - p.startedAt));
      }
    },
    resume() {
      if (!paused) return;
      paused = false;
      for (const p of pending) arm(p);
    },
    cancelAll() {
      for (const p of pending) if (p.id !== null) clock.clear(p.id);
      pending.clear();
    },
  };
}
