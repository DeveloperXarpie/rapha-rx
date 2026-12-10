# Score screens redesign - progress (2026-12-10)

The owner asked for the category scorecard and the 10-minute summary to follow two
mockups exactly, for every game.
On the scorecard, confetti plays and a trophy pops up for about a second.

Mockups, untracked: `assets-src/Station Master Memory Screen.png` (the scorecard),
`assets-src/Vibrant Blue Memory Performance Dashboard.png` (the summary) and
`assets-src/Keep Going Trophy with Laurels.png` (the trophy).

## Status

Built and checked in the running app at phone size, in en, hi and kn, with seeded
Station Master rounds.
**Not committed.** The planned version is v1.56.0; the owner decides when to commit.
- Tests: only the 3 expected 30 s timer failures.
- Lint: 26 problems, the same as the baseline.
- Build: passes.

## Owner decisions (2026-12-10)

- No leaves on Continue: QC 11 wins over the mockups.
- No plants anywhere: neither the blue corner leaves nor the green sprout by the headline.
- The summary drops "of 100" and the change since last session (D12, D13). This is recorded in FINAL_SPEC.
- The trophy shows the result's accolade word, translated, drawn on a text-free copy of the art.

## My calls (owner can overturn)

- **Icons:** white line icons are drawn as SVGs in `chrome/scoreIcons.tsx`, one per scored skill and one per game. Installing lucide-react was blocked by the permission checker. The Sequences locomotive is approximate.
- **Colours:** Station Master's cyan and pink are now exactly the mockup's (`scoring/colours.ts`). The ring green is `#8FF103`.
- **History Metrics:** still starts closed and shows up to 7 sessions; the mockup happened to show 4. Every bar is full colour now.
- **English case:** the titles are "Your Memory" and "Performance Today" rather than all capitals.
- **Back buttons:** on the scorecard, back goes where Continue goes. On the summary, back goes to Home.
- **The gear:** opens Settings. Coming back plays the trophy again and sends `scorecard_viewed` again.
- **Long words (hi, kn):** a long band word drops below the skill name. A long summary title wraps rather than running under the back button.

## Files

- **New:**
  - `chrome/ScoreScreen.tsx` (the frame)
  - `chrome/scoreStyles.ts` (GLASS, BANNER)
  - `chrome/TrophyBurst.tsx`
  - `chrome/scoreIcons.tsx`
  - `chrome/GearIcon.tsx` (moved out of HomeScreen)
  - `scripts/make-trophy.mjs` (`npm run trophy`)
  - `public/ui/trophy.webp`
- **Rewritten:**
  - `screens/ScoreCard.tsx`
  - `screens/CategorySummary.tsx`
  - `chrome/SkillRing.tsx`
  - `chrome/HistoryMetrics.tsx`
  - `SCORE_UI` in `styles/tokens.ts`
  - `.screen-score` and the trophy keyframes in `brand.css`
- **Deleted:** `chrome/Accolade.tsx` and `chrome/GameCardFrame.tsx`.
- **Locales:**
  - `scoreCard.unlocked` now marks the category with `<cat>`.
  - `summary.ofHundred` and `summary.sinceLast` were removed.

## Open

- Should the three mockups be committed as design references, or stay untracked like `bug-assets/`?
- The Kannada accolade "Keep Going" (ಮುಂದುವರಿಸಿ) is the same word as Continue. Add it to the native-speaker check.
- Not checked: a tablet or desktop width, and the summary of a category whose games have no history.
