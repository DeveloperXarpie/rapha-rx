/**
 * Text that follows the resident's text-size setting (QC 29).
 *
 * Settings puts `text-size-normal`, `-large` or `-xlarge` on <html> (AppShell,
 * main.tsx), and index.css turns that into `--text-scale`: 1, 1.125 or 1.25.
 * `textPx(18)` is 18px at Normal, 20.25px at Large and 22.5px at Extra large.
 *
 * A variable rather than the root font size, on purpose: rem also sizes Tailwind's
 * padding, widths and gaps, game boards included, and those must not grow.
 * Screens use it - menus, Settings, sign-in, the scorecard and summaries. Game
 * boards keep fixed px (owner, 2026-12-09): a board is laid out on a fixed canvas,
 * and text that grew there would break it. `__tests__/textSize.test.ts` lists the
 * files that must use it.
 */
export function textPx(px: number): string {
  return `calc(${px}px * var(--text-scale, 1))`;
}
