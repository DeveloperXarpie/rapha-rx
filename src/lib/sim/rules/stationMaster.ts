/**
 * Station Master rules that live only in its screen (the sim never changes the app; the
 * drift test holds these to the screen).
 */
export const SOURCE = 'src/games/memory/TrainYard/index.tsx';

// copy of TrainYard/index.tsx timings
export const ARM_MS = 50;
export const ARRIVE_MS = 1000;
export const RUN_MS = 1200;
export const FEEDBACK_MS = 1700;
export const BACK_MS = 1000;
export const END_SOUND_S = 0.5;

/** The screen code this file copies, and its hashes (drift test). */
export const REGIONS = [
  { from: 'const studyMs =', to: 'const [setup]', hash: 'ffe7f32e858b' },
  { from: '// Study opens only once', to: 'const finish', hash: 'b9752bb56b48' },
  { from: 'function handleTap', to: 'function commit()', hash: '12d5f7b43ec2' },
] as const;

// copy of `studyMs`
export const studyMs = (p: { stationCount: number; signMsPerStation: number }): number =>
  p.stationCount * p.signMsPerStation;

// copy of handleTap's timers: busy from the tap until the train waits again (or the next arrives)
export const tapBusyMs = (result: 'correct' | 'wrong'): number =>
  RUN_MS + FEEDBACK_MS + (result === 'wrong' ? BACK_MS : 0);

// copy of bringIn: a new train is waiting this long after it is brought in
export const ARRIVAL_MS = ARM_MS + ARRIVE_MS;
