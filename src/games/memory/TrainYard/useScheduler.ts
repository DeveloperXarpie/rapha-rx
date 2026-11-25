import { useEffect, useState } from 'react';
import { browserClock, createScheduler, type Scheduler } from './scheduler';

/**
 * One scheduler per board: every timer is cancelled on unmount, and all of them are held
 * while `paused` (GameShell's exit dialog or a hidden tab), then resumed with the time
 * each had left.
 */
export function useScheduler(paused: boolean): Scheduler {
  const [scheduler] = useState(() => createScheduler(browserClock));
  useEffect(() => {
    if (paused) scheduler.pause();
    else scheduler.resume();
  }, [paused, scheduler]);
  useEffect(() => () => scheduler.cancelAll(), [scheduler]);
  return scheduler;
}
