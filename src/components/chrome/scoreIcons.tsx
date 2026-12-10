import type { ReactNode } from 'react';
import type { SkillId } from '../../lib/gameSkills';
import type { GameCategory } from '../../styles/tokens';

/*
 * The white line icons of the scorecard and the 10-minute summary (owner mockups
 * 2026-12-10): one per scored skill in its blue tile, one per game in the divider under
 * the title, and the History Metrics bars. Drawn here on a 24-unit grid, as the mockups
 * draw them, because the skill tiles in public/skills are coloured pictures.
 */

function Glyph({ size, children, filled = false }: { size: number; children: ReactNode; filled?: boolean }) {
  return (
    <svg
      width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"
      fill={filled ? 'currentColor' : 'none'} stroke={filled ? 'none' : 'currentColor'}
      strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

/** A locomotive from the side, as the mockup's Sequences tile draws it. */
const LOCOMOTIVE = (
  <>
    <path d="M3 20h18" />
    <path d="M5 15.5V10h8V6h6v9.5Z" />
    <path d="M7 10V7.5h3V10" />
    <path d="M15.5 9h1.5" />
    <circle cx="8" cy="17.5" r="1.5" />
    <circle cx="16" cy="17.5" r="1.5" />
  </>
);

const TRAIN_FRONT = (
  <>
    <rect x="5" y="3" width="14" height="14" rx="3" />
    <path d="M5 10h14" />
    <path d="M9 3v7" />
    <path d="M15 3v7" />
    <path d="M8.5 13.5h.01" />
    <path d="M15.5 13.5h.01" />
    <path d="m7 21 2-4" />
    <path d="m17 21-2-4" />
  </>
);

const SKILL_GLYPHS: Partial<Record<SkillId, ReactNode>> = {
  // Shopping List
  recall: (
    <>
      <path d="m3 7 2 2 4-4" />
      <path d="m3 17 2 2 4-4" />
      <path d="M13 6h8" />
      <path d="M13 12h8" />
      <path d="M13 18h8" />
    </>
  ),
  retention: (
    <>
      <path d="M5 22h14" />
      <path d="M5 2h14" />
      <path d="M17 22v-4.2a2 2 0 0 0-.6-1.4L12 12l-4.4 4.4a2 2 0 0 0-.6 1.4V22" />
      <path d="M7 2v4.2a2 2 0 0 0 .6 1.4L12 12l4.4-4.4a2 2 0 0 0 .6-1.4V2" />
    </>
  ),
  // Station Master
  sequences: LOCOMOTIVE,
  association: (
    <>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </>
  ),
  // Spot Focus
  selectiveAttention: (
    <>
      <path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  responseTime: (
    <>
      <path d="M10 2h4" />
      <path d="m12 14 3-3" />
      <circle cx="12" cy="14" r="8" />
    </>
  ),
  // Baggage Sort
  sustainedAttention: (
    <>
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </>
  ),
  selfControl: (
    <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
  ),
  // Tiffin Time
  sequencing: (
    <>
      <path d="M10 6h11" />
      <path d="M10 12h11" />
      <path d="M10 18h11" />
      <path d="M4 6h1v4" />
      <path d="M4 10h2" />
      <path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1" />
    </>
  ),
  decisionMaking: (
    <>
      <path d="M16 3h5v5" />
      <path d="M8 3H3v5" />
      <path d="M12 22v-8.3a4 4 0 0 0-1.17-2.87L3 3" />
      <path d="m15 9 6-6" />
    </>
  ),
  // Free Me
  planning: (
    <>
      <circle cx="6" cy="19" r="3" />
      <path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" />
      <circle cx="18" cy="5" r="3" />
    </>
  ),
  problemSolving: (
    <path d="M15.4 4.4a1 1 0 0 0 1.68-.47 2.5 2.5 0 1 1 3 3 1 1 0 0 0-.47 1.68l1.68 1.68a2.4 2.4 0 0 1 0 3.42l-1.68 1.68a1 1 0 0 1-1.68-.47 2.5 2.5 0 1 0-3 3 1 1 0 0 1 .47 1.68l-1.68 1.68a2.4 2.4 0 0 1-3.42 0L8.6 19.6a1 1 0 0 0-1.68.47 2.5 2.5 0 1 1-3-3 1 1 0 0 0 .47-1.68L2.7 13.7a2.4 2.4 0 0 1 0-3.42L4.4 8.6a1 1 0 0 1 1.68.47 2.5 2.5 0 1 0 3-3 1 1 0 0 1-.47-1.68L10.3 2.7a2.4 2.4 0 0 1 3.42 0z" />
  ),
};

const CATEGORY_GLYPHS: Record<GameCategory, ReactNode> = {
  memory: (
    <>
      <path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z" />
      <path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z" />
      <path d="M12 5v13" />
    </>
  ),
  attention: SKILL_GLYPHS.selectiveAttention,
  executive: SKILL_GLYPHS.planning,
};

/** The skill's icon, white, in the size given. */
export function SkillGlyph({ skill, category, size }: { skill: SkillId; category: GameCategory; size: number }) {
  return <Glyph size={size}>{SKILL_GLYPHS[skill] ?? CATEGORY_GLYPHS[category]}</Glyph>;
}

const GAME_GLYPHS: Record<string, ReactNode> = {
  'market-memory': (
    <>
      <circle cx="8" cy="21" r="1" />
      <circle cx="19" cy="21" r="1" />
      <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
    </>
  ),
  'train-yard': TRAIN_FRONT,
  'spot-focus': (
    <>
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </>
  ),
  'baggage-sort': (
    <>
      <rect x="6" y="6" width="12" height="14" rx="2" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
      <path d="M10 10v6" />
      <path d="M14 10v6" />
      <path d="M8 20v1.5" />
      <path d="M16 20v1.5" />
    </>
  ),
  'serve-guests': (
    <>
      <path d="M2 12h20" />
      <path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7" />
      <path d="M5 12a7 4 0 0 1 14 0" />
      <path d="M12 6V4" />
    </>
  ),
  'clear-the-way': (
    <>
      <path d="M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z" />
      <path d="M18 12v.5" />
      <path d="M16 17.93a9.77 9.77 0 0 1 0-11.86" />
      <path d="M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33" />
    </>
  ),
};

/** The game's icon for the divider under the scorecard's title. */
export function GameGlyph({ gameId, category, size }: { gameId: string; category: GameCategory; size: number }) {
  return <Glyph size={size}>{GAME_GLYPHS[gameId] ?? CATEGORY_GLYPHS[category]}</Glyph>;
}

/** The History Metrics bar's three bars, filled. */
export function BarsGlyph({ size }: { size: number }) {
  return (
    <Glyph size={size} filled>
      <rect x="3" y="13" width="4.5" height="8" rx="1.2" />
      <rect x="9.75" y="8" width="4.5" height="13" rx="1.2" />
      <rect x="16.5" y="3" width="4.5" height="18" rx="1.2" />
    </Glyph>
  );
}
