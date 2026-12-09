import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { textPx } from '../textSize';

const read = (rel: string) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');

describe('textPx', () => {
  it('scales a size at Normal by --text-scale, 1 when it is unset', () => {
    expect(textPx(18)).toBe('calc(18px * var(--text-scale, 1))');
  });
});

/** The CSS with its comments and every `@layer ... { ... }` block taken out. */
function outsideLayers(source: string): string {
  const css = source.replace(/\/\*[\s\S]*?\*\//g, '');
  let out = '';
  let i = 0;
  while (i < css.length) {
    const at = css.indexOf('@layer', i);
    if (at < 0) { out += css.slice(i); break; }
    out += css.slice(i, at);
    let j = css.indexOf('{', at);
    let depth = 1;
    while (depth > 0 && ++j < css.length) {
      if (css[j] === '{') depth++;
      else if (css[j] === '}') depth--;
    }
    i = j + 1;
  }
  return out;
}

describe('the text-size rules', () => {
  /*
   * QC 29's root cause: inside @layer, Tailwind dropped these rules because the
   * class is only ever built as `text-size-${size}`, and the setting did nothing.
   */
  it('sit outside every @layer, so Tailwind cannot drop them', () => {
    const css = outsideLayers(read('../index.css'));
    expect(css).toMatch(/html\.text-size-normal\s*\{\s*--text-scale:\s*1;/);
    expect(css).toMatch(/html\.text-size-large\s*\{\s*--text-scale:\s*1\.125;/);
    expect(css).toMatch(/html\.text-size-xlarge\s*\{\s*--text-scale:\s*1\.25;/);
  });

  it('leave the root font size alone, so rem on game boards does not grow', () => {
    expect(read('../index.css')).not.toMatch(/html\.text-size-\w+\s*\{[^}]*font-size/);
  });
});

/*
 * QC 29: the text-size setting sets --text-scale, so a screen follows it
 * only if its text is sized with textPx(). These files are screens, not boards, and are held to
 * that. A fixed size (`fontSize: 18`, `fontSize: '18px'`, a px clamp) fails here.
 *
 * Still to come, once the session that owns them has committed: HomeScreen,
 * EducationScreen, GameIntro, GameTitleScreen, chrome/Popup, chrome/CategoryPanel
 * and ui/Button. Game boards stay in px by design (see textSize.ts). So does
 * chrome/Accolade: its badge word is already 26-34px, and grown it wraps and pushes
 * the scorecard's Continue off a phone screen.
 */
const SCREENS = [
  'screens/SettingsScreen.tsx',
  'screens/SignupScreen.tsx',
  'screens/SignInScreen.tsx',
  'screens/SplashScreen.tsx',
  'screens/ScoreCard.tsx',
  'screens/CategorySummary.tsx',
  'screens/FreePlayScreen.tsx',
  'components/chrome/SkillRing.tsx',
  'components/chrome/HistoryMetrics.tsx',
  'components/chrome/GameTile.tsx',
  'components/chrome/GameRow.tsx',
  'components/chrome/GameCardFrame.tsx',
  'components/chrome/PrescriberPicker.tsx',
  'components/ui/Toggle.tsx',
];

const FIXED = /fontSize:\s*(?:\d|'[^']*px)/;

describe('screens follow the text-size setting', () => {
  it.each(SCREENS)('%s has no fixed font size', (file) => {
    const src = read(`../../${file}`);
    const fixed = src.split('\n')
      .map((line, i) => ({ line: line.trim(), n: i + 1 }))
      .filter(({ line }) => FIXED.test(line));
    expect(fixed).toEqual([]);
  });
});
