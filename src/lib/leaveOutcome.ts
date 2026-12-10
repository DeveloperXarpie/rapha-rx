import { createContext } from 'react';
import type { RoundOutcome } from './roundOutcome';

/**
 * What leaving the board right now would count as. A game that treats leaving as an
 * outcome reports it through this; GameShell acts on the last report when the player confirms the exit.
 * A game that never reports, or last reported null, has nothing moved by leaving it.
 */
export const LeaveOutcome = createContext<((outcome: RoundOutcome | null) => void) | null>(null);
