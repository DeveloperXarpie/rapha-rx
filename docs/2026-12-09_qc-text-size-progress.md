# QC 29 and 15: text size setting, progress

**Date**: 2026-12-09
**Content Type**: Progress report
**Branch**: `feat/app-flow-redesign`
**Source**: bug sheet "Rapha Rx v1.49.1 QC checklist", tab "bugs-suggestions", rows 15 and 29 (Dinesh)

## 1. Where it stands

| Version | What | State |
|---|---|---|
| v1.54.1 | The text-size setting works on screens; Settings text is larger | Committed 2026-12-09; not pushed |

The QC rows were split with a second Claude session working the same sheet the same day.
This session owns rows 8, 10, 15, 17, 18, 29 and 30.

| Row | Bug | State |
|---|---|---|
| 29 | Text size setting does nothing | Fixed on screens (v1.54.1); boards stay fixed by owner decision |
| 15 | Settings text too small | Fixed (v1.54.1) |
| 10 | Full screen no longer works | Parked by the owner |
| 17 | All score rings one colour | Kept per-skill colours (FINAL_SPEC 7.5, Mock 3); owner decision, reply to Dinesh |
| 30 | Daily progress resets the next day | Parked by the owner; the reset is by design today (FINAL_SPEC 5, 6) |
| 8 | Station Master-style popup | Not started; `chrome/Popup.tsx` is now free |
| 18 | Spot Focus panel and selection colour | Not started; sheet text is cut off, need the full row and screenshot |

## 2. Root cause of 29

The three `html.text-size-*` rules sat inside `@layer base` in `src/styles/index.css`.
Tailwind drops a layered rule whose class it cannot find in the source, and the class is only ever built as `text-size-${size}`.
So the rules never reached the stylesheet and the setting never did anything, for any text.
Probed in the browser: `<html>` carried `text-size-xlarge` and its computed font size stayed 16px.

## 3. What changed

- The rules now sit outside every layer and set `--text-scale` (1, 1.125, 1.25), not the root font size.
- `textPx(px)` in `src/styles/textSize.ts` returns `calc(<px>px * var(--text-scale, 1))`. Screens size text with it.
- Why a variable and not the root font size: rem also sizes all of Tailwind's padding, widths and gaps, game boards included (Spot Focus, Clear the Way, GameShell's padding, most Free Play games). The owner chose "screens, not boards" on 2026-12-09.
- Converted: Settings, Splash, Sign-in, Signup, Free Play, Scorecard, 10-minute Summary, SkillRing, HistoryMetrics, GameTile, GameRow, GameCardFrame, PrescriberPicker, Toggle.
- Settings sizes raised for 15: section headings 11 to 16px, choice buttons 17 to 20, title 24 to 30, profile name 21 to 24, "Recommended by" 13 to 17 and its value 19 to 21, Sound label 16 to 22, version 15 to 16.
- Settings no longer writes the class on `<html>` itself; AppShell already does it on every change (one lint error fewer).
- `src/styles/__tests__/textSize.test.ts` fails if the rules go back inside a layer, if they touch the root font size, or if a listed screen uses a fixed font size.

## 4. Verified

- Browser at 800x1280: at Extra Large the Settings title is 37.5px (30 at Normal), 33.75px at Large, live on tap; the root stays 16px. No console errors.
- Screenshots of Settings and the `/dev/chrome` gallery at Normal and Extra Large.
- `npm test`: all pass except the 3 expected failures from the owner's local 30 s timer in `sessionLedger.ts` (not committed).
- Lint 23 to 22 errors, none new. `npm run build` passes.

## 5. Open

1. Still fixed px, now free to convert: HomeScreen, EducationScreen, GameIntro, GameTitleScreen, `chrome/Popup`, `chrome/CategoryPanel`, `ui/Button`. Tell the other session before touching `ui/Button` (its row 11, leaf icons).
2. `chrome/Accolade` is left fixed on purpose: at Extra Large "GREAT GAME" wrapped and pushed Continue off a phone-sized scorecard.
3. Phone scorecards are tight even at Normal (the panel scrolls, Continue can fall below the fold); Extra Large wraps band words such as "Rising Confidence" and makes it worse. Before this change too.
4. Not checked on a real phone or tablet yet.
