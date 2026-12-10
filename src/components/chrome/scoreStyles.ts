import type { CSSProperties } from 'react';
import { SCORE_UI } from '../../styles/tokens';

/* The scorecard's and the 10-minute summary's shared surfaces (owner mockups 2026-12-10). */

/** The glass panel the skills, the rings and the history sit in. */
export const GLASS: CSSProperties = {
  background: SCORE_UI.panel,
  border: `2.5px solid ${SCORE_UI.panelRim}`,
  boxShadow: SCORE_UI.panelGlow,
  borderRadius: 24,
};

/** A pill banner: the unlock line and the summary's headline. */
export const BANNER: CSSProperties = {
  background: SCORE_UI.banner,
  border: `2.5px solid ${SCORE_UI.bannerRim}`,
  boxShadow: SCORE_UI.panelGlow,
  borderRadius: 999,
};
