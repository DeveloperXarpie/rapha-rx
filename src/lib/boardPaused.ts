import { createContext } from 'react';

/** True while GameShell covers the board: exit dialog, hidden tab or rotate gate. */
export const BoardPaused = createContext(false);
