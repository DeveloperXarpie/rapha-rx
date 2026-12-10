import { useEffect, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SKILLS } from '../../lib/gameSkills';
import { skillColour } from '../../lib/scoring/colours';
import type { HistoryMetrics as History } from '../../lib/scoring/summary';
import { useReducedMotion } from '../../lib/useReducedMotion';
import { SCORE_UI } from '../../styles/tokens';
import { textPx } from '../../styles/textSize';
import { GLASS } from './scoreStyles';
import { BarsGlyph } from './scoreIcons';

const BAR_AREA = 56;

/** "21 Nov" in the resident's language. Session dates are India-time days (dates.ts), formatted here as bare dates. */
function useDateLabel() {
  const { t, i18n } = useTranslation();
  return (date: string, today: string) => {
    if (date === today) return t('summary.history.today', 'Today');
    try {
      return new Intl.DateTimeFormat(i18n.language, { day: 'numeric', month: 'short', timeZone: 'UTC' })
        .format(new Date(`${date}T00:00:00Z`));
    } catch {
      return date.slice(5);
    }
  };
}

/**
 * The 10-minute summary's "HISTORY METRICS" expander (FINAL_SPEC 7.5; owner 2026-11-23
 * for the contents, the owner's mockup of 2026-12-10 for the look). Closed by default. Open, it shows each of
 * today's skills as a row of bars, one per recent session, with the score over each
 * bar and the dates once along the bottom. Every bar carries its number, as residents
 * cannot hover. Every bar is its skill's full colour, as the mockup draws them: a faded
 * pink turned purple on the blue panel.
 */
export default function HistoryMetrics({ history, today }: { history: History; today: string }) {
  const { t } = useTranslation();
  const reduced = useReducedMotion();
  const dateLabel = useDateLabel();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  // The summary scrolls; opening the panel at the bottom must bring it into view.
  useEffect(() => {
    if (open) panelRef.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }, [open, reduced]);

  if (history.rows.length === 0) return null;
  const firstTime = history.dates.length <= 1;
  const columns = `repeat(${history.dates.length}, minmax(0, 1fr))`;

  return (
    <div style={{ width: '100%', maxWidth: 400, marginTop: 18 }}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="font-baloo"
        style={{
          width: '100%', minHeight: 56, padding: '0 52px', borderRadius: 999,
          background: SCORE_UI.historyFace, border: `2.5px solid ${SCORE_UI.historyRim}`,
          boxShadow: SCORE_UI.panelGlow,
          color: SCORE_UI.historyInk, fontSize: textPx(19), fontWeight: 800, letterSpacing: '0.05em',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, position: 'relative',
          cursor: 'pointer',
        }}
      >
        <BarsGlyph size={26} />
        {t('summary.history.title', 'HISTORY METRICS')}
        <svg
          width="24" height="24" viewBox="0 0 22 22" aria-hidden="true"
          style={{
            position: 'absolute', right: 20,
            // Closed it points down; open, up, as the mockup draws it open.
            transform: open ? 'rotate(180deg)' : undefined,
            transition: reduced ? undefined : 'transform 200ms ease',
          }}
        >
          <path d="M4 8 L11 15 L18 8" fill="none" stroke={SCORE_UI.historyInk} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <div
        id={panelId}
        ref={panelRef}
        hidden={!open}
        style={{
          ...GLASS, borderRadius: 22, marginTop: 14, padding: '12px 18px 12px', textAlign: 'left',
        }}
      >
        <p className="font-baloo" style={{ fontSize: textPx(21), fontWeight: 800, color: '#FFFFFF', textAlign: 'center' }}>
          {firstTime
            ? t('summary.history.firstTime', 'Your history starts today. Come back tomorrow!')
            : t('summary.history.subtitle', 'Your last {{count}} sessions', { count: history.dates.length })}
        </p>

        {!firstTime && (
          <>
            {history.rows.map((row) => {
              const colour = skillColour(row.skill);
              const name = t(SKILLS[row.skill].nameKey, row.skill);
              return (
                <div key={row.skill} style={{ marginTop: 12 }}>
                  <p className="font-baloo" style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: textPx(19), fontWeight: 800 }}>
                    <span aria-hidden="true" style={{ width: 16, height: 16, borderRadius: 8, background: colour, boxShadow: `0 0 6px ${colour}` }} />
                    {name}
                  </p>
                  <ul
                    aria-label={name}
                    style={{
                      display: 'grid', gridTemplateColumns: columns, columnGap: 2, marginTop: 4, minHeight: BAR_AREA + 22,
                      borderBottom: `2px solid ${SCORE_UI.axis}`, listStyle: 'none', padding: 0,
                    }}
                  >
                    {row.scores.map((score, i) => {
                      const date = history.dates[i];
                      const label = `${dateLabel(date, today)}: ${score ?? t('summary.history.notPlayed', 'Not played')}`;
                      return (
                        <li
                          key={date}
                          aria-label={label}
                          style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end' }}
                        >
                          <span aria-hidden="true" className="font-baloo" style={{ fontSize: textPx(17), fontWeight: 800, color: '#FFFFFF' }}>
                            {score ?? '-'}
                          </span>
                          <span
                            aria-hidden="true"
                            style={{
                              width: '64%', maxWidth: 44, marginTop: 2,
                              height: score === null ? 0 : Math.max(8, (score / 100) * BAR_AREA),
                              borderRadius: '8px 8px 0 0', background: colour,
                            }}
                          />
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
            <div
              aria-hidden="true"
              style={{ display: 'grid', gridTemplateColumns: columns, columnGap: 2, marginTop: 6 }}
            >
              {history.dates.map((date) => (
                <span
                  key={date}
                  style={{
                    fontSize: textPx(15), lineHeight: 1.2, textAlign: 'center', color: '#FFFFFF',
                    fontWeight: date === today ? 800 : 700,
                  }}
                >
                  {dateLabel(date, today)}
                </span>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
