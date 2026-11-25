import { describe, it, expect } from 'vitest';
import { fitBoard } from '../../../../lib/fitScale';
import {
  CANVAS_W, CANVAS_H, SAFE_X, HEADER, HEADER_HIT, JUNCTION, TRAIN_WAIT, SIGNALS,
  STATION_SPRITE, ENGINE, WAIT_AT, stationLayout, trackPath, slotBox, engineRoute,
  type StationSlot,
} from '../geometry';

const COUNTS = [3, 4, 5, 6, 7, 8];
/** What a 360 x 640 box gives the board. */
const fit = fitBoard(360, 640, CANVAS_W, CANVAS_H, SAFE_X[0], SAFE_X[1]);

function overlap(a: StationSlot, b: StationSlot) {
  const p = slotBox(a);
  const q = slotBox(b);
  return p.left < q.left + q.width && q.left < p.left + p.width
    && p.top < q.top + q.height && q.top < p.top + p.height;
}

describe('station layout', () => {
  it('uses the background size as the canvas', () => {
    expect(CANVAS_W).toBe(941);
    expect(CANVAS_H).toBe(1672);
  });

  for (const n of COUNTS) {
    describe(`${n} stations`, () => {
      const slots = stationLayout(n);

      it('returns one slot each, inside the canvas and below the header', () => {
        expect(slots).toHaveLength(n);
        const headerBottom = Math.max(HEADER.back.y + HEADER.back.h, HEADER.pill.y + HEADER.pill.h, HEADER.sound.y + HEADER.sound.h);
        for (const s of slots) {
          const b = slotBox(s);
          expect(b.left).toBeGreaterThanOrEqual(0);
          expect(b.left + b.width).toBeLessThanOrEqual(CANVAS_W);
          expect(b.top).toBeGreaterThanOrEqual(headerBottom);
          expect(b.top + b.height).toBeLessThanOrEqual(JUNCTION.y);
        }
      });

      it('keeps the hit areas apart', () => {
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) expect(overlap(slots[i], slots[j])).toBe(false);
        }
      });

      it('has hit areas of at least 80 x 80 CSS px on a 360 x 640 box', () => {
        for (const s of slots) {
          expect(s.w * fit.scale).toBeGreaterThanOrEqual(80);
          expect(s.h * fit.scale).toBeGreaterThanOrEqual(80);
        }
      });

      it('keeps each station sprite inside its hit area and inside the safe band', () => {
        for (const s of slots) {
          const b = slotBox(s);
          expect(STATION_SPRITE.w).toBeLessThanOrEqual(b.width);
          expect(STATION_SPRITE.h).toBeLessThanOrEqual(b.height);
          expect(s.x - STATION_SPRITE.w / 2).toBeGreaterThanOrEqual(SAFE_X[0]);
          expect(s.x + STATION_SPRITE.w / 2).toBeLessThanOrEqual(SAFE_X[1]);
        }
      });

      it('starts every track at the junction and ends it at the mouth', () => {
        for (const s of slots) {
          const p = trackPath(s);
          expect(p[0]).toEqual(JUNCTION);
          expect(p[p.length - 1]).toEqual({ x: s.x, y: s.y });
        }
      });
    });
  }

  it('uses one row for 3-4 stations, centred', () => {
    for (const n of [3, 4]) {
      const slots = stationLayout(n);
      expect(new Set(slots.map((s) => s.row)).size).toBe(1);
      const mean = slots.reduce((a, s) => a + s.x, 0) / n;
      expect(mean).toBeCloseTo(CANVAS_W / 2, 5);
    }
  });

  it('uses two rows for 5-8 stations, back above front, front row centred', () => {
    for (const n of [5, 6, 7, 8]) {
      const slots = stationLayout(n);
      const back = slots.filter((s) => s.row === 0);
      const front = slots.filter((s) => s.row === 1);
      expect(back.length).toBeGreaterThan(0);
      expect(front.length).toBeGreaterThan(0);
      expect(Math.max(...back.map((s) => s.y))).toBeLessThan(Math.min(...front.map((s) => s.y)));
      const mean = front.reduce((a, s) => a + s.x, 0) / front.length;
      expect(mean).toBeCloseTo(CANVAS_W / 2, 5);
    }
  });

  it('centres the back row too except where the column grid cannot (7)', () => {
    for (const n of [5, 6, 8]) {
      const back = stationLayout(n).filter((s) => s.row === 0);
      const mean = back.reduce((a, s) => a + s.x, 0) / back.length;
      expect(mean).toBeCloseTo(CANVAS_W / 2, 5);
    }
  });

  it('puts every back-row station in a front-row column', () => {
    for (const n of [5, 6, 7, 8]) {
      const slots = stationLayout(n);
      const frontX = slots.filter((s) => s.row === 1).map((s) => s.x);
      for (const b of slots.filter((s) => s.row === 0)) expect(frontX).toContain(b.x);
    }
  });

  it('keeps header, signals and train inside the safe band and canvas', () => {
    for (const h of [HEADER.back, HEADER.pill, HEADER.sound]) {
      expect(h.x).toBeGreaterThanOrEqual(SAFE_X[0]);
      expect(h.x + h.w).toBeLessThanOrEqual(SAFE_X[1]);
    }
    for (const p of [TRAIN_WAIT, ...SIGNALS]) {
      expect(p.x).toBeGreaterThan(SAFE_X[0]);
      expect(p.x).toBeLessThan(SAFE_X[1]);
      expect(p.y).toBeLessThanOrEqual(CANVAS_H);
    }
  });

  describe('header buttons', () => {
    const hits = [
      { sprite: HEADER.back, hit: HEADER_HIT.back },
      { sprite: HEADER.sound, hit: HEADER_HIT.sound },
    ];

    it('have hit areas of at least 80 x 80 CSS px on a 360 x 640 box', () => {
      for (const { hit } of hits) {
        expect(hit.w * fit.scale).toBeGreaterThanOrEqual(80);
        expect(hit.h * fit.scale).toBeGreaterThanOrEqual(80);
      }
    });

    it('cover their sprite and stay inside the safe band and canvas', () => {
      for (const { sprite, hit } of hits) {
        expect(hit.x).toBeLessThanOrEqual(sprite.x);
        expect(hit.y).toBeLessThanOrEqual(sprite.y);
        expect(hit.x + hit.w).toBeGreaterThanOrEqual(sprite.x + sprite.w);
        expect(hit.y + hit.h).toBeGreaterThanOrEqual(sprite.y + sprite.h);
        expect(hit.x).toBeGreaterThanOrEqual(SAFE_X[0]);
        expect(hit.x + hit.w).toBeLessThanOrEqual(SAFE_X[1]);
        expect(hit.y).toBeGreaterThanOrEqual(0);
      }
    });

    it('never cover a station hit area, at any count', () => {
      for (const n of COUNTS) {
        for (const s of stationLayout(n)) {
          const b = slotBox(s);
          for (const { hit } of hits) {
            const apart = hit.x + hit.w <= b.left || b.left + b.width <= hit.x
              || hit.y + hit.h <= b.top || b.top + b.height <= hit.y;
            expect(apart, `${n} stations`).toBe(true);
          }
        }
      }
    });

    it('do not overlap each other', () => {
      expect(HEADER_HIT.back.x + HEADER_HIT.back.w).toBeLessThanOrEqual(HEADER_HIT.sound.x);
    });
  });

  describe('engine route', () => {
    it('waits at the same distance on every route, below the junction', () => {
      for (const n of COUNTS) {
        for (const s of stationLayout(n)) {
          const r = engineRoute(s);
          expect(r.waitAt).toBeCloseTo(WAIT_AT, 6);
          expect(r.stopAt).toBeGreaterThan(r.waitAt + (TRAIN_WAIT.y - JUNCTION.y) - 0.001);
          expect(r.intoAt).toBeCloseTo(r.stopAt + ENGINE.h - 12, 6);
        }
      }
    });

    it('starts below the canvas so a new engine runs in from the bottom edge', () => {
      expect(TRAIN_WAIT.y + WAIT_AT - ENGINE.h / 2).toBeGreaterThanOrEqual(CANVAS_H);
    });

    it('runs in on the stem and ends inside the arch', () => {
      const s = stationLayout(4)[0];
      const d = engineRoute(s).d;
      expect(d.startsWith(`M ${TRAIN_WAIT.x} `)).toBe(true);
      expect(d.endsWith(`L ${s.x} ${s.y - ENGINE.h / 2}`)).toBe(true);
    });
  });

  it('rejects counts outside 3-8', () => {
    expect(() => stationLayout(2)).toThrow();
    expect(() => stationLayout(9)).toThrow();
  });
});
