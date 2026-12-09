import { describe, it, expect } from 'vitest';
import { HELP_TAPS, HELP_TAP_WINDOW_MS, registerHelpTap } from '../helpTap';

/** T3 helper system: 4 taps on the level plate, each within 2 s of the first, turn help on. */
describe('registerHelpTap', () => {
  const play = (times: number[]) => {
    let s = { taps: [] as number[], fire: false };
    for (const t of times) s = registerHelpTap(s.taps, t);
    return s;
  };

  it('is 4 taps within 2 seconds', () => {
    expect(HELP_TAPS).toBe(4);
    expect(HELP_TAP_WINDOW_MS).toBe(2000);
  });

  it('fires on the fourth tap inside the window', () => {
    let s = { taps: [] as number[], fire: false };
    for (const t of [0, 300, 600]) {
      s = registerHelpTap(s.taps, t);
      expect(s.fire).toBe(false);
    }
    expect(registerHelpTap(s.taps, 900)).toEqual({ taps: [], fire: true });
  });

  it('ignores taps outside the window', () => {
    const s = play([0, 700, 1400, 2100]);
    expect(s.fire).toBe(false);
    expect(s.taps).toEqual([700, 1400, 2100]);
  });

  it('counts a fresh burst after a slow start', () => {
    expect(play([0, 5000, 5200, 5400, 5600]).fire).toBe(true);
  });
});
