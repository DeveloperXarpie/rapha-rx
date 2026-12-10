import type { SkillId } from '../gameSkills';

/**
 * Each scored skill's colour on the scorecard bars and the summary's history rows. Mock 3
 * fixes the four memory skills; the others reuse that palette so a category's two games
 * never share a colour.
 */
const GREEN = '#9BDB6B';
const YELLOW = '#F2D27A';
const CYAN = '#57D9F2';
const PINK = '#F28BA8';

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
 * is the green each category's first skill already wore.
 */
export const SUMMARY_RING = GREEN;
