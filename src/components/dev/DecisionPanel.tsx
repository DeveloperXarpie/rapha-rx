import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useAppStore } from '../../store';
import { debugAllowed } from '../../lib/debugLevels';
import {
  clearDecisions, decisionsAsText, getDecisions, getLive, subscribeDecisions, subscribeLive, type DecisionKind,
} from '../../lib/dev/decisionLog';
import { CATEGORY_SESSION_SECONDS } from '../../lib/sessionLedger';
import { FAILS_TO_STEP_DOWN } from '../../lib/ladders/movement';

/*
 * The dev decision panel (docs/superpowers/specs/2026-12-09-dev-decision-panel-design.md):
 * a see-through panel on the right of a desktop window that shows the live clock and
 * round, and every rule decision with its numbers. Dev mode only (debugAllowed); the log
 * itself is switched on in main.tsx, so this only renders.
 */

const OPEN_KEY = 'rapha-dev-panel-open';

const KIND_COLOUR: Record<DecisionKind, string> = {
  clock: '#94A3B8',
  round: '#FBBF24',
  ladder: '#34D399',
  score: '#A78BFA',
  category: '#60A5FA',
  help: '#F472B6',
  day: '#F97316',
  summary: '#2DD4BF',
};

const two = (n: number) => String(n).padStart(2, '0');
const time = (at: number) => { const d = new Date(at); return `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`; };

function readOpen(): boolean {
  try { return sessionStorage.getItem(OPEN_KEY) === '1'; } catch { return false; }
}

export default function DecisionPanel() {
  const profile = useAppStore((s) => s.activeProfile);
  if (!debugAllowed(profile)) return null;
  return <Panel />;
}

function Panel() {
  const [open, setOpen] = useState(readOpen);
  const [copied, setCopied] = useState(false);
  const decisions = useSyncExternalStore(subscribeDecisions, getDecisions);
  const live = useSyncExternalStore(subscribeLive, getLive);
  const session = useAppStore((s) => s.currentSession);

  const toggle = useCallback(() => setOpen((o) => {
    try { sessionStorage.setItem(OPEN_KEY, o ? '0' : '1'); } catch { /* still toggles */ }
    return !o;
  }), []);

  // Alt+Shift+D: Ctrl+Shift+D is the browsers' "bookmark all tabs".
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey && e.shiftKey && !e.ctrlKey && e.code === 'KeyD') { e.preventDefault(); toggle(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle]);

  const copy = () => {
    void navigator.clipboard?.writeText(decisionsAsText(decisions)).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    }).catch(() => {});
  };

  const tab = (
    <button
      type="button"
      onClick={toggle}
      aria-label={open ? 'Close the decision panel' : 'Open the decision panel'}
      title="Decision panel (Alt+Shift+D)"
      style={{
        position: 'fixed', right: open ? 340 : 0, top: 12, zIndex: 10000, padding: '6px 8px',
        background: 'rgba(15, 23, 42, 0.85)', color: '#FBBF24', border: 'none', borderRadius: '6px 0 0 6px',
        font: '700 11px ui-monospace, Consolas, monospace', cursor: 'pointer', writingMode: 'vertical-rl',
      }}
    >
      DEV
    </button>
  );
  if (!open) return tab;

  const category = session.currentCategory ?? 'day complete';
  return (
    <>
      {tab}
      <aside
        aria-label="Decision panel"
        style={{
          position: 'fixed', right: 0, top: 0, bottom: 0, width: 340, zIndex: 9999, display: 'flex', flexDirection: 'column',
          background: 'rgba(15, 23, 42, 0.75)', color: '#F8FAFC', font: '12px/1.45 ui-monospace, Consolas, monospace',
          boxShadow: '-2px 0 8px rgba(0, 0, 0, 0.3)',
        }}
      >
        <header style={{ padding: '10px 12px', borderBottom: '1px solid rgba(255,255,255,0.15)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
            <span>DECISIONS</span>
            <span>{session.date}</span>
          </div>
          <div>{category} {session.secondsInCurrentCategory} / {CATEGORY_SESSION_SECONDS} s</div>
          <div style={{ color: live.clock?.startsWith('counting') ? '#34D399' : '#FBBF24' }}>
            ● {live.clock ?? 'no board'}
          </div>
          {live.game && (
            <div>
              {live.game}{live.level ? ` · ${live.level}` : ''}
              {live.failStreak !== undefined ? ` · fails ${live.failStreak}/${FAILS_TO_STEP_DOWN}` : ''}
            </div>
          )}
          <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
            <button type="button" onClick={clearDecisions} style={btn}>Clear</button>
            <button type="button" onClick={copy} style={btn}>{copied ? 'Copied' : 'Copy'}</button>
          </div>
        </header>
        <ol style={{ listStyle: 'none', margin: 0, padding: '6px 12px', overflowY: 'auto', flex: 1 }}>
          {decisions.map((d, i) => (
            <li key={`${d.at}-${i}`} style={{ padding: '3px 0', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <span style={{ opacity: 0.6 }}>{time(d.at)} </span>
              <span style={{ color: KIND_COLOUR[d.kind], fontWeight: 700 }}>{d.kind}</span>{' '}
              {d.text}
            </li>
          ))}
          {decisions.length === 0 && <li style={{ opacity: 0.6 }}>No decisions yet.</li>}
        </ol>
      </aside>
    </>
  );
}

const btn = {
  background: 'rgba(255,255,255,0.12)', color: '#F8FAFC', border: '1px solid rgba(255,255,255,0.25)',
  borderRadius: 4, padding: '2px 10px', font: 'inherit', cursor: 'pointer',
} as const;
