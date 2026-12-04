import { describe, expect, it } from 'vitest';
import { fork, mulberry32 } from '../rng';
import { sampleResident, type Resident } from '../profiles';
import { playerFor } from '../player';
import { BASELINE } from '../variant';
import { serveGuestsAdapter } from '../adapters/serveGuests';
import { roundConfigFrom } from '../rules/serveGuests';
import { ladderLength, ladderParams } from '../../ladders';
import { serveGuestsOutcome } from '../../roundOutcome';

const ctx = { day: 0, minutesIntoDay: 0, recentFails: 0, roundsPlayed: 5 };
const play = (r: Resident, level: number, seed: number) =>
  serveGuestsAdapter.playRound(level, BASELINE, playerFor(r, ctx, fork(seed, 'p')), fork(seed, 'g'), {
    idlePauseMs: BASELINE.idlePauseMs,
  });
const bot = (id: 'perfectBot' | 'weakBot') => sampleResident(id, mulberry32(1), id);

describe('Tiffin Time screen rules (copied)', () => {
  it('maps a ladder row to the round config the screen builds', () => {
    expect(roundConfigFrom(ladderParams('serve-guests', 1) as never)).toEqual({
      config: {
        totalGuests: 6, readyWindow: 16, patienceBase: 40, patiencePerItem: 10, seats: 2, counterSize: 3,
        minItems: 1, cookBand: 'short', respawnMin: 2.5, respawnMax: 4,
      },
      maxItemsPerGuest: 1,
      mix: { impatient: 0, patient: 0 },
    });
  });

  it('fills missing fields from the screen defaults', () => {
    const { config, maxItemsPerGuest } = roundConfigFrom({});
    expect(maxItemsPerGuest).toBe(2);
    expect(config.seats).toBe(4);
  });
});

describe('Tiffin Time adapter', () => {
  it('the perfect bot clears level 1 and the top level', () => {
    expect(play(bot('perfectBot'), 1, 1).outcome).toBe('clear');
    expect(play(bot('perfectBot'), ladderLength('serve-guests'), 1).outcome).toBe('clear');
  });

  it('the weak bot loses guests at the top level', () => {
    const round = play(bot('weakBot'), ladderLength('serve-guests'), 2);
    expect(round.metrics.walkouts).toBeGreaterThan(0);
    expect(round.outcome).not.toBe('clear');
  });

  it("judges every round with the game's own rule", () => {
    const r = sampleResident('mci', mulberry32(4), 'm');
    for (let s = 0; s < 12; s++) {
      const round = play(r, 1 + 2 * s, s);
      expect(round.outcome).toBe(serveGuestsOutcome(round.metrics as never));
      expect(round.boardSeconds).toBeGreaterThan(0);
      expect(round.timedOut).toBe(false);
    }
  });

  it('is deterministic per seed', () => {
    const r = sampleResident('typical', mulberry32(4), 't');
    expect(play(r, 10, 3)).toEqual(play(r, 10, 3));
  });
});

describe('Tiffin Time adapter: review fixes', () => {
  it('a tap lands only after the resident has noticed and reached (I2)', () => {
    const base = bot('perfectBot');
    const slow: Resident = { ...base, traits: { ...base.traits, reactMs: 3000 } };
    const times: number[] = [];
    serveGuestsAdapter.playRound(1, BASELINE, playerFor(slow, ctx, fork(1, 'p')), fork(1, 'g'), {
      idlePauseMs: BASELINE.idlePauseMs, trace: (t) => times.push(t),
    });
    expect(times.length).toBeGreaterThan(0);
    expect(times[0]).toBeGreaterThanOrEqual(3);
  });

  it('the round-end card is board time, as GameShell credits it (I1)', () => {
    const x = play(sampleResident('typical', mulberry32(4), 't'), 5, 1);
    expect(x.fixedSeconds).toBe(0);
  });
});
