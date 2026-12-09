import { createContext } from 'react';

/**
 * The helper system (T3, docs/superpowers/specs/2026-12-09-helper-system-design.md).
 * GameShell provides whether this round is helped and the handler for a tap on the level
 * plate; 4 quick taps turn help on (helpTap.ts). The default does nothing, so a plate
 * outside a GameShell is inert.
 */
export const HelpMode = createContext<{ helped: boolean; tap: () => void }>({ helped: false, tap: () => {} });
