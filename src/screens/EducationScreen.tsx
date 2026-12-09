import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trans, useTranslation } from 'react-i18next';
import { useAppStore } from '../store';
import ScreenBlue from '../components/chrome/ScreenBlue';
import { Button } from '../components/ui/Button';

/** The highlight in each line (QC 25: "white text with yellow highlights"). */
const HIGHLIGHT = '#FFF33B';

/** Line icons, drawn white on a light-blue disc, one per message (QC 25). */
const STROKE = {
  fill: 'none', stroke: '#FFFFFF', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
} as const;

const ICONS: ReactNode[] = [
  // A stopwatch: "a few minutes".
  <svg key="time" viewBox="0 0 24 24" width={38} height={38} {...STROKE}>
    <circle cx="12" cy="13.5" r="7.5" />
    <path d="M12 13.5V9.5M10 2.5h4M12 2.5v3.5M18.2 6.8l1.3-1.3" />
  </svg>,
  // A brain: "memory, attention and planning".
  <svg key="brain" viewBox="0 0 24 24" width={38} height={38} {...STROKE}>
    <path d="M9 4.5a3 3 0 0 0-3 3 3 3 0 0 0-2 5.2A3 3 0 0 0 6 17.5a3 3 0 0 0 3 2 2.5 2.5 0 0 0 3-1V6a2.5 2.5 0 0 0-3-1.5z" />
    <path d="M15 4.5a3 3 0 0 1 3 3 3 3 0 0 1 2 5.2 3 3 0 0 1-2 4.8 3 3 0 0 1-3 2 2.5 2.5 0 0 1-3-1V6a2.5 2.5 0 0 1 3-1.5z" />
    <path d="M8 10h2M14 10h2M8.5 14.5H10M14 14.5h1.5" />
  </svg>,
  // A game controller: "play, enjoy".
  <svg key="play" viewBox="0 0 24 24" width={38} height={38} {...STROKE}>
    <path d="M7 7.5h10a4.5 4.5 0 0 1 4.4 5.4l-.8 3.8a2.2 2.2 0 0 1-3.8 1l-2.1-2.4H9.3l-2.1 2.4a2.2 2.2 0 0 1-3.8-1l-.8-3.8A4.5 4.5 0 0 1 7 7.5z" />
    <path d="M8 10.5v3M6.5 12h3" />
    <circle cx="15.5" cy="11" r="0.6" fill="#FFFFFF" />
    <circle cx="17" cy="13" r="0.6" fill="#FFFFFF" />
  </svg>,
];

const LINES = ['education.line1', 'education.line2', 'education.line3'] as const;

/**
 * "Keep Your Brain Active", shown once a day before the first game.
 *
 * Laid out to the QC review's reference (item 25, Mark, 2026-12-08): the logo, the title,
 * three short messages each with a simple icon, white text with the key words in yellow,
 * a rule between them, and a prominent Let's Begin!. The yellow words are marked
 * `<hl>` in the copy, so each language chooses its own.
 *
 * Home routes here while the day's `educationSeen` is false; Continue sets it and
 * goes on to the game Home already chose (currentGameId). Arriving twice in one
 * day is harmless, so it needs no redirect guard.
 */
export default function EducationScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const currentGameId = useAppStore((s) => s.currentSession.currentGameId);
  const markEducationSeen = useAppStore((s) => s.markEducationSeen);

  return (
    <ScreenBlue>
      <div
        style={{
          position: 'relative', flex: 1, minHeight: 0, overflowY: 'auto',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', padding: '24px 22px 0',
        }}
      >
        <img
          src="/brand/logo-white.png"
          alt=""
          aria-hidden="true"
          style={{ width: 160, marginBottom: 22 }}
        />

        <h1
          className="font-baloo"
          style={{ fontSize: 32, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.2, textAlign: 'center' }}
        >
          {t('education.title', 'Keep Your Brain Active')}
        </h1>

        <ul style={{ alignSelf: 'stretch', listStyle: 'none', margin: '22px 0 0', padding: 0 }}>
          {LINES.map((key, i) => (
            <li
              key={key}
              style={{
                display: 'flex', alignItems: 'center', gap: 16, padding: '14px 0',
                // A rule under each message but the last, starting where the text does.
                borderBottom: i < LINES.length - 1 ? '2px solid rgba(111, 200, 255, 0.55)' : 'none',
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: 60, height: 60, borderRadius: '50%', flexShrink: 0,
                  background: 'linear-gradient(180deg, #3FB4FF 0%, #1E86F0 100%)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                {ICONS[i]}
              </span>
              <p
                className="font-baloo"
                style={{
                  fontSize: 22, fontWeight: 600, lineHeight: 1.3, color: '#FFFFFF', textWrap: 'pretty',
                }}
              >
                <Trans
                  i18nKey={key}
                  components={{ hl: <span style={{ color: HIGHLIGHT, fontWeight: 700 }} /> }}
                />
              </p>
            </li>
          ))}
        </ul>
      </div>

      <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', padding: '20px 20px 36px' }}>
        <Button
          variant="green"
          size="lg"
          leading={null}
          trailing={null}
          onClick={() => {
            // Once a day (v2): Home skips this screen after the first game.
            markEducationSeen();
            navigate(currentGameId ? `/app/game/${currentGameId}/intro` : '/app/home');
          }}
          style={{ minWidth: 280 }}
        >
          {t('btn.letsBegin', "Let's Begin!")}
        </Button>
      </div>
    </ScreenBlue>
  );
}
