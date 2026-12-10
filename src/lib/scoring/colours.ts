import type { SkillId } from '../gameSkills';

/**
 * Each scored skill's colour on the scorecard bars and the summary's history rows. Mock 3
 * fixes the four memory skills; the others reuse that palette so a category's two games
 * never share a colour.
 */
const GREEN = '#9BDB6B';
const YELLOW = '#F2D27A';
// Cyan and pink as the owner's mockups draw Station Master's two skills (2026-12-10).
const CYAN = '#47EFFD';
const PINK = '#FDACD8';

const SKILL_COLOURS: Partial<Record<SkillId, string>> = {
  recall: GREEN, retention: YELLOW, sequences: CYAN, association: PINK,
  selectiveAttention: GREEN, responseTime: YELLOW,
  sequencing: GREEN, decisionMaking: YELLOW, planning: CYAN, problemSolving: PINK,
};

export function skillColour(skill: SkillId): string {
  return SKILL_COLOURS[skill] ?? CYAN;
}

/**
 * The one colour of every ring on the 10-minute summary ("Performance today"). The owner
 * asked for the rings to match (QC 17), so they no longer take their skill's colour. It
 * is the mockup's bright green (2026-12-10).
 */
export const SUMMARY_RING = '#8FF103';

/** A skill's colour lightened toward white, for the scorecard's filled bar segments. */
export function skillTint(skill: SkillId, share = 0.55): string {
  const hex = skillColour(skill).slice(1);
  const mix = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(c + (255 - c) * share).toString(16).padStart(2, '0');
  };
  return `#${mix(0)}${mix(2)}${mix(4)}`.toUpperCase();
}
