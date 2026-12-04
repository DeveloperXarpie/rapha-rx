import { createRound, isDone, roundMetrics, settle, startRound, tap } from '../../../games/memory/TrainYard/round';
import { paletteFor } from '../../../games/memory/TrainYard/palette';
import { previousColours, rememberColours } from '../../../games/memory/TrainYard/visitMemory';
import type { StationMasterParams } from '../../dynamicDifficulty';
import { stationMasterOutcome, THRESHOLDS } from '../../roundOutcome';
import { ARRIVAL_MS, END_SOUND_S, studyMs, tapBusyMs } from '../rules/stationMaster';
import type { GameAdapter } from '../types';
import { paramsFor } from '../variant';
import { endCard, maybePause, TouchClock } from './harness';

/**
 * How a resident plays Station Master: studies the signs for as long as the board shows
 * them, then for each train recalls its station with a chance that falls with the number
 * of stations, the time since the study and look-alike colours; short study for the
 * resident's pace weakens every recall. A train not recalled is a guess among the stations
 * not yet tried for it; stations already used are grey again on the board, so each is
 * ruled out only with the resident's planning skill. ASSUMPTION throughout.
 */
export const STATION_POLICY = {
  /** Recall kept when the study was far too short for this resident. */
  rushedStudyFloor: 0.6,
};

export const stationMasterAdapter: GameAdapter = {
  gameId: 'train-yard',
  category: 'memory',
  playRound(level, v, p, rng, ctx) {
    const params = paramsFor('train-yard', level, v) as StationMasterParams;
    const palette = paletteFor(params.similarColours, params.stationCount);
    const setup = createRound(params.stationCount, rng, previousColours(ctx.visit?.id), palette.map((e) => e.base));
    const n = params.stationCount;
    const t = p.traits;
    const clock = new TouchClock(v.idlePauseMs);

    // Study and hold: looking, never idle. The first train arrives during the hold.
    const study = (studyMs(params) + params.retentionHoldMs) / 1000;
    clock.tick(0, study, true);
    let now = study;
    const studyEnd = studyMs(params) / 1000;
    const enough = params.signMsPerStation / (t.studyMsPerItem / p.sharpness);
    const encoded = Math.min(1, STATION_POLICY.rushedStudyFloor + (1 - STATION_POLICY.rushedStudyFloor) * Math.min(1, enough));

    let state = startRound(setup);
    const filled = new Set<number>();
    let tried = new Set<number>();
    let actions = 0;
    clock.touch(now);
    while (!isDone(state)) {
      const pause = Math.max(0, maybePause(p, 1));
      if (pause) { clock.tick(now, pause, false); now += pause; }
      const think = (p.reactMs() + p.tapMs()) / 1000;
      clock.tick(now, think, false);
      now += think;

      const colour = setup.trainOrder[state.current];
      const station = setup.stationColours.indexOf(colour);
      const recalled = tried.size === 0
        && p.chance(encoded * p.recallChance(station, n, now - studyEnd, params.similarColours));
      let position = station;
      if (!recalled) {
        const ruledOut = new Set([...filled].filter(() => p.chance(t.planningSkill)));
        let options = Array.from({ length: n }, (_, i) => i).filter((i) => !ruledOut.has(i) && !tried.has(i));
        if (!options.length) options = Array.from({ length: n }, (_, i) => i).filter((i) => !tried.has(i));
        position = options[Math.floor(rng() * options.length)];
      }
      const r = tap(state, position);
      state = settle(r.state);
      actions++;
      clock.touch(now);
      ctx.trace?.(now);
      const busy = tapBusyMs(r.result === 'correct' ? 'correct' : 'wrong') / 1000
        + (r.result === 'correct' && !isDone(state) ? ARRIVAL_MS / 1000 : 0);
      clock.tick(now, busy, false);
      now += busy;
      if (r.result === 'correct') { filled.add(position); tried = new Set(); } else tried.add(position);
    }
    rememberColours(ctx.visit?.id, setup.stationColours);
    now = endCard(clock, now, p, END_SOUND_S * 1000);

    const metrics = roundMetrics(state);
    const outcome = stationMasterOutcome(metrics);
    const share = (metrics.firstTryCorrect + 1) / metrics.totalTrains;
    return {
      gameId: 'train-yard',
      level,
      outcome,
      metrics: { ...metrics },
      boardSeconds: now,
      studySeconds: study,
      idleSeconds: clock.idleSeconds,
      fixedSeconds: 0,
      actions,
      gaveUp: false,
      timedOut: false,
      nearMiss: outcome !== 'clear' && share >= THRESHOLDS.stationMasterClearAt,
    };
  },
};
