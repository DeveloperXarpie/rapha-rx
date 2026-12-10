import { describe, it, expect } from 'vitest';
import {
  marketMemoryOutcome, spotFocusOutcome, serveGuestsOutcome, stationMasterOutcome, baggageSortOutcome,
  shouldAdjustDifficulty, keepsLevelOnFail, clearTheWayLeave,
} from '../roundOutcome';

describe('Shopping List outcome (DIFFICULTY_RULES 3.1)', () => {
  it('fails under half recalled', () =>
    expect(marketMemoryOutcome({ correct: 1, listLength: 3, wrong: 0 })).toBe('fail'));
  it('holds between half and the clear bar', () =>
    expect(marketMemoryOutcome({ correct: 2, listLength: 4, wrong: 0 })).toBe('hold'));
  it('clears at 80% with no wrong picks', () =>
    expect(marketMemoryOutcome({ correct: 4, listLength: 5, wrong: 0 })).toBe('clear'));
  it('does not clear with a wrong pick', () =>
    expect(marketMemoryOutcome({ correct: 5, listLength: 5, wrong: 1 })).toBe('hold'));
});

describe('Spot Focus outcome (DIFFICULTY_RULES 3.3)', () => {
  it('fails on an early give-up or too many wrong taps', () => {
    expect(spotFocusOutcome({ found: 1, total: 4, falseTaps: 0, gaveUp: true })).toBe('fail');
    expect(spotFocusOutcome({ found: 4, total: 4, falseTaps: 9, gaveUp: false })).toBe('fail');
  });
  it('holds on a late give-up', () =>
    expect(spotFocusOutcome({ found: 2, total: 4, falseTaps: 0, gaveUp: true })).toBe('hold'));
  it('clears when all are found with few wrong taps', () => {
    expect(spotFocusOutcome({ found: 4, total: 4, falseTaps: 4, gaveUp: false })).toBe('clear');
    expect(spotFocusOutcome({ found: 4, total: 4, falseTaps: 5, gaveUp: false })).toBe('hold');
  });
});

describe('Tiffin outcome (DIFFICULTY_RULES 3.5)', () => {
  it('fails under 60% served or at three walkouts', () => {
    expect(serveGuestsOutcome({ itemsServed: 5, itemsRequested: 10, walkouts: 0 })).toBe('fail');
    expect(serveGuestsOutcome({ itemsServed: 10, itemsRequested: 10, walkouts: 3 })).toBe('fail');
  });
  it('holds in between', () =>
    expect(serveGuestsOutcome({ itemsServed: 6, itemsRequested: 10, walkouts: 2 })).toBe('hold'));
  it('clears at 80% served and at most one walkout', () =>
    expect(serveGuestsOutcome({ itemsServed: 8, itemsRequested: 10, walkouts: 1 })).toBe('clear'));
  it('does not fail a round with no dishes ordered', () =>
    expect(serveGuestsOutcome({ itemsServed: 0, itemsRequested: 0, walkouts: 0 })).toBe('clear'));
});

describe('Station Master outcome (spec 4.3)', () => {
  it('clears at 75% first-try', () => {
    expect(stationMasterOutcome({ firstTryCorrect: 3, totalTrains: 4 })).toBe('clear');
    expect(stationMasterOutcome({ firstTryCorrect: 4, totalTrains: 4 })).toBe('clear');
  });
  it('holds from half up to the clear bar', () => {
    expect(stationMasterOutcome({ firstTryCorrect: 2, totalTrains: 4 })).toBe('hold');
    expect(stationMasterOutcome({ firstTryCorrect: 4, totalTrains: 8 })).toBe('hold');
  });
  it('fails under half', () => {
    expect(stationMasterOutcome({ firstTryCorrect: 1, totalTrains: 4 })).toBe('fail');
    expect(stationMasterOutcome({ firstTryCorrect: 3, totalTrains: 8 })).toBe('fail');
  });
});

describe('Baggage Sort outcome (baggage spec 4.3)', () => {
  it('fails when lives run out, however accurate', () =>
    expect(baggageSortOutcome({ endedOnLives: true, firstTimeAccuracy: 1 })).toBe('fail'));
  it('clears a finished round at 80% first time', () => {
    expect(baggageSortOutcome({ endedOnLives: false, firstTimeAccuracy: 0.8 })).toBe('clear');
    expect(baggageSortOutcome({ endedOnLives: false, firstTimeAccuracy: 0.79 })).toBe('hold');
  });
  it('replays the same level on a fail', () => expect(keepsLevelOnFail('baggage-sort')).toBe(true));
});

describe('Free Me leave (QC 2)', () => {
  const base = { solved: false, movesMade: 0, hintsUsed: 0, resets: 0 };
  it('counts for nothing when no move was made', () =>
    expect(clearTheWayLeave(base)).toBeNull());
  it('is a fail once a move was made', () =>
    expect(clearTheWayLeave({ ...base, movesMade: 1 })).toBe('fail'));
  it('is a fail after moves and a restart back to zero', () =>
    expect(clearTheWayLeave({ ...base, movesMade: 3, resets: 1 })).toBe('fail'));
  it('keeps the outcome of a solved puzzle', () => {
    expect(clearTheWayLeave({ ...base, solved: true, movesMade: 6 })).toBe('clear');
    expect(clearTheWayLeave({ ...base, solved: true, movesMade: 6, hintsUsed: 1 })).toBe('fail');
  });
});

describe('difficulty after a round', () => {
  it('moves the plan-2 games only on a clear', () => {
    expect(keepsLevelOnFail('market-memory')).toBe(true);
    expect(keepsLevelOnFail('garden-keeper')).toBe(false);
    expect(shouldAdjustDifficulty({ gameId: 'spot-focus', completed: false, outcome: 'fail', secondTrip: false, helped: false })).toBe(false);
    expect(shouldAdjustDifficulty({ gameId: 'spot-focus', completed: true, outcome: 'hold', secondTrip: false, helped: false })).toBe(false);
    expect(shouldAdjustDifficulty({ gameId: 'spot-focus', completed: true, outcome: 'clear', secondTrip: false, helped: false })).toBe(true);
  });
  it('moves Station Master only on a clear', () => {
    expect(keepsLevelOnFail('train-yard')).toBe(true);
    expect(shouldAdjustDifficulty({ gameId: 'train-yard', completed: true, outcome: 'fail', secondTrip: false, helped: false })).toBe(false);
    expect(shouldAdjustDifficulty({ gameId: 'train-yard', completed: true, outcome: 'hold', secondTrip: false, helped: false })).toBe(false);
    expect(shouldAdjustDifficulty({ gameId: 'train-yard', completed: true, outcome: 'clear', secondTrip: false, helped: false })).toBe(true);
  });
  it('leaves Garden Keeper as it was', () => {
    expect(shouldAdjustDifficulty({ gameId: 'garden-keeper', completed: false, outcome: undefined, secondTrip: false, helped: false })).toBe(true);
    expect(shouldAdjustDifficulty({ gameId: 'garden-keeper', completed: true, outcome: undefined, secondTrip: false, helped: false })).toBe(true);
  });
  it('never moves difficulty on a second trip', () =>
    expect(shouldAdjustDifficulty({ gameId: 'market-memory', completed: true, outcome: 'clear', secondTrip: true, helped: false })).toBe(false));
});

describe('shouldAdjustDifficulty with help (T3)', () => {
  it('never moves a helped round, even a clear', () => {
    expect(shouldAdjustDifficulty({ gameId: 'garden-keeper', completed: true, outcome: 'clear', secondTrip: false, helped: true })).toBe(false);
    expect(shouldAdjustDifficulty({ gameId: 'spot-focus', completed: true, outcome: 'clear', secondTrip: false, helped: true })).toBe(false);
  });
});
