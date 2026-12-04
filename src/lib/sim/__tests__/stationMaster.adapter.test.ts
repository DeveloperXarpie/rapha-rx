import { describe, expect, it } from 'vitest';
import { fork, mulberry32 } from '../rng';
import { sampleResident, type Resident } from '../profiles';
import { playerFor } from '../player';
import { BASELINE } from '../variant';
import { stationMasterAdapter } from '../adapters/stationMaster';
import { studyMs, tapBusyMs } from '../rules/stationMaster';
import { ladderLength, ladderParams } from '../../ladders';
import { stationMasterOutcome } from '../../roundOutcome';

const ctx = { day: 0, minutesIntoDay: 0, recentFails: 0, roundsPlayed: 5 };
const play = (r: Resident, level: number, seed: number, trace?: (t: number) => void) =>
  stationMasterAdapter.playRound(level, BASELINE, playerFor(r, ctx, fork(seed, 'p')), fork(seed, 'g'), {
    idlePauseMs: BASELINE.idlePauseMs, trace,
  });
const bot = (id: 'perfectBot' | 'weakBot') => sampleResident(id, mulberry32(1), id);

describe('Station Master screen rules (copied)', () => {
  it('a tap keeps the board busy for run + feedback, plus the way back after a wrong one', () => {
    expect(tapBusyMs('correct')).toBe(1200 + 1700);
    expect(tapBusyMs('wrong')).toBe(1200 + 1700 + 1000);
  });

  it('study lasts stations x time per sign', () => {
    expect(studyMs({ stationCount: 5, signMsPerStation: 1875 })).toBe(9375);
  });
});

describe('Station Master adapter', () => {
  it('the perfect bot sends every train right first time, at level 1 and the top', () => {
    for (const level of [1, ladderLength('train-yard')]) {
      const x = play(bot('perfectBot'), level, 1);
      expect(x.outcome).toBe('clear');
      expect(x.metrics.wrongTaps).toBe(0);
    }
  });

  it('the weak bot (span 2) fails a level with 8 stations in most seeds', () => {
    const level = Array.from({ length: ladderLength('train-yard') }, (_, i) => i + 1)
      .find((l) => (ladderParams('train-yard', l) as { stationCount: number }).stationCount === 8)!;
    const fails = Array.from({ length: 10 }, (_, s) => play(bot('weakBot'), level, s)).filter((x) => x.outcome === 'fail');
    expect(fails.length).toBeGreaterThanOrEqual(8);
  });

  it('study and hold are study time, never idle, and come before the first tap', () => {
    const p = ladderParams('train-yard', 10) as { stationCount: number; signMsPerStation: number; retentionHoldMs: number };
    const times: number[] = [];
    const x = play(sampleResident('typical', mulberry32(3), 't'), 10, 1, (t) => times.push(t));
    expect(x.studySeconds).toBeCloseTo((studyMs(p) + p.retentionHoldMs) / 1000, 6);
    expect(times[0]).toBeGreaterThan(x.studySeconds);
  });

  it("judges with the game's own rule and is deterministic", () => {
    const r = sampleResident('mci', mulberry32(3), 'm');
    for (let s = 0; s < 10; s++) {
      const x = play(r, 1 + 2 * s, s);
      expect(x.outcome).toBe(stationMasterOutcome(x.metrics as never));
      expect(x.timedOut).toBe(false);
    }
    expect(play(r, 9, 2)).toEqual(play(r, 9, 2));
  });
});
