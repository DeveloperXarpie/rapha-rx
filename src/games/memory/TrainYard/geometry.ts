/**
 * Station Master board geometry, in the background's own pixel space (941 x 1672), taken
 * from the art reference. The whole board is laid out at these coordinates and scaled to
 * the play box with `fitBoard`.
 */

export const CANVAS_W = 941;
export const CANVAS_H = 1672;

/**
 * The band that must stay on screen: the header buttons (35..911) and the outer station
 * hit areas (40..900) with a little air. Trees, bushes and the board's edge grass may be
 * cropped on a narrow phone.
 */
export const SAFE_X = [30, 911] as const;

/** Edge colours of the background art, for the leftover height above and below. */
export const GROUND = { top: '#53BDFD', bottom: '#86BF10' } as const;

export interface Box { x: number; y: number; w: number; h: number }

/** Top-left boxes of the three header pieces, from the sprite sizes in manifest.json. */
export const HEADER = {
  back: { x: 35, y: 34, w: 100, h: 103 },
  pill: { x: 190, y: 30, w: 560, h: 140 },
  sound: { x: 809, y: 33, w: 102, h: 104 },
} as const satisfies Record<string, Box>;

/**
 * Invisible tap areas for the two header buttons. The sprites are about 38 CSS px on a
 * 360 x 640 phone, so each button reaches inward and down to 210 design px square, which
 * is 80 CSS px at that fit. They stop where the back row's hit areas start (y = 210).
 */
export const HEADER_HIT = {
  back: { x: SAFE_X[0], y: 0, w: 210, h: 210 },
  sound: { x: SAFE_X[1] - 210, y: 0, w: 210, h: 210 },
} as const satisfies Record<string, Box>;

/** Where the branch tracks meet the stem. */
export const JUNCTION = { x: 470, y: 1065 } as const;
/** Centre of the waiting engine (engine sprites are about 127 x 216). */
export const TRAIN_WAIT = { x: 470, y: 1440 } as const;
/** Centres of the two signals, either side of the stem. */
export const SIGNALS = [{ x: 345, y: 1160 }, { x: 595, y: 1160 }] as const;

/** Station sprite draw size (manifest.json: station-*.png are 178-184 x 193-195). */
export const STATION_SPRITE = { w: 184, h: 195 } as const;
/** The painted flowers hang a little below the arch's mouth. */
export const SPRITE_BELOW_MOUTH = 14;

/**
 * Row mouths (bottom of the arch). Back row is row 0, front row is row 1. The back row
 * sits low enough that its hit areas start below the header buttons' (HEADER_HIT).
 */
const ROW_Y = [401, 685] as const;
/** Column pitch. 215 design px is 82 CSS px at the 0.383 a 360 x 640 box gives. */
const PITCH = 215;
const MID = CANVAS_W / 2;
/** Where the branch turns from the diagonal to the vertical run into the mouth. */
const BEND_Y = 800;

export interface StationSlot {
  /** Centre-bottom of the arch, i.e. the track's mouth. */
  x: number;
  y: number;
  /** The tap HIT AREA, not the sprite. The sprite is drawn inside it, centred. */
  w: number;
  h: number;
  row: 0 | 1;
}

/** `n` columns centred on the canvas, `PITCH` apart. */
function columns(n: number): number[] {
  return Array.from({ length: n }, (_, i) => MID + (i - (n - 1) / 2) * PITCH);
}

function slot(x: number, row: 0 | 1): StationSlot {
  return { x, y: ROW_Y[row], w: PITCH, h: PITCH, row };
}

/**
 * Where each count sits. Back-row stations always share a column with a front-row one, so
 * their track runs through that column. 5-8 split (spec 9, our call): 2+3, 3+3, 3+4, 4+4.
 * Seven cannot be centred in both rows on a four-column grid that has to stay 215 apart,
 * so its back row takes the three left columns.
 */
export function stationLayout(count: number): StationSlot[] {
  if (!Number.isInteger(count) || count < 3 || count > 8) {
    throw new RangeError(`Station Master plays 3-8 stations, got ${count}`);
  }
  if (count <= 4) return columns(count).map((x) => slot(x, 1));

  const three = columns(3);
  const four = columns(4);
  switch (count) {
    case 5: return [slot(three[0], 0), slot(three[2], 0), ...three.map((x) => slot(x, 1))];
    case 6: return [...three.map((x) => slot(x, 0)), ...three.map((x) => slot(x, 1))];
    case 7: return [...four.slice(0, 3).map((x) => slot(x, 0)), ...four.map((x) => slot(x, 1))];
    default: return [...four.map((x) => slot(x, 0)), ...four.map((x) => slot(x, 1))];
  }
}

/**
 * The tap box in canvas px. It is centred on the sprite, which sits `SPRITE_BELOW_MOUTH`
 * below the mouth.
 */
export function slotBox(s: StationSlot): { left: number; top: number; width: number; height: number } {
  const cy = s.y + SPRITE_BELOW_MOUTH - STATION_SPRITE.h / 2;
  return { left: s.x - s.w / 2, top: cy - s.h / 2, width: s.w, height: s.h };
}

/** Polyline from the junction out along the diagonal, then straight up into the mouth. */
export function trackPath(s: StationSlot): { x: number; y: number }[] {
  return [{ x: JUNCTION.x, y: JUNCTION.y }, { x: s.x, y: BEND_Y }, { x: s.x, y: s.y }];
}

/** Engine draw size: the sprites are about 127 x 216, drawn at 0.85. */
export const ENGINE = { w: 108, h: 184 } as const;
/** Where a new engine starts: just below the bottom edge, on the stem. */
export const ENGINE_START = { x: TRAIN_WAIT.x, y: CANVAS_H + ENGINE.h / 2 } as const;
/** How far the engine's centre stops below a mouth, so its nose sits in the arch. */
const ENGINE_STOP_BELOW_MOUTH = ENGINE.h / 2 - 12;

type Point = { x: number; y: number };

function length(points: readonly Point[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  }
  return total;
}

/** An SVG / CSS `path()` string through the points. */
export function svgPath(points: readonly Point[]): string {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
}

/** The stem the engine arrives on and waits on, from below the board to the junction. */
export const STEM: readonly Point[] = [ENGINE_START, TRAIN_WAIT, JUNCTION];

/**
 * An engine's whole route to one station, as one path the board moves the engine along
 * by distance: in from below the board, wait at the signals, up the branch, stop at the
 * mouth, then on into the arch (where the station sprite hides it).
 *
 * Every route starts with the same stem, so `waitAt` is the same distance on all of them
 * and on `STEM`: swapping the path while the engine waits does not move it.
 */
export function engineRoute(s: StationSlot): { d: string; waitAt: number; stopAt: number; intoAt: number } {
  const stop = { x: s.x, y: s.y + ENGINE_STOP_BELOW_MOUTH };
  const into = { x: s.x, y: s.y - ENGINE.h / 2 };
  const toWait = [ENGINE_START, TRAIN_WAIT];
  const toStop = [...toWait, ...trackPath(s).slice(0, -1), stop];
  return {
    d: svgPath([...toStop, into]),
    waitAt: length(toWait),
    stopAt: length(toStop),
    intoAt: length([...toStop, into]),
  };
}

/** The stem's wait distance, the same number `engineRoute` gives for every station. */
export const WAIT_AT = ENGINE_START.y - TRAIN_WAIT.y;
