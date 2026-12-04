/**
 * Resident simulator CLI (docs/superpowers/specs/2026-12-04-resident-simulator-design.md).
 *
 *   npm run sim -- --variant docs/sim/variants/two-up-warm.json --compare docs/sim/variants/baseline.json
 *
 * Options: --variant <json> (default: baseline)  --compare <json>  --residents 30  --days 5  --seed 1
 *          --profiles typical,mci,perfectBot,weakBot  --fatigue-check  --sensitivity  --predictions
 *          --out <dir> (default docs/sim/<date>_<variant>)
 * Writes report.md, rounds.csv, sessions.csv, summary.json (and pilot-predictions.md).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { aggregate } from '../src/lib/sim/metrics';
import type { ProfileId } from '../src/lib/sim/profiles';
import { renderPredictions, renderReport, toCsv, toSummaryJson } from '../src/lib/sim/report';
import { sensitivity } from '../src/lib/sim/sensitivity';
import { DEFAULT_PROFILES, runCohort, type CohortOptions } from '../src/lib/sim/session';
import { flags } from '../src/lib/sim/targets';
import { BASELINE, loadVariant } from '../src/lib/sim/variant';

const args = process.argv.slice(2);
const opt = (name: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const has = (name: string) => args.includes(`--${name}`);
const variantFrom = (file?: string) => (file ? loadVariant(JSON.parse(readFileSync(file, 'utf8'))) : BASELINE);

const started = Date.now();
const appVersion = JSON.parse(readFileSync('package.json', 'utf8')).version as string;
const variant = variantFrom(opt('variant'));
const base: CohortOptions = {
  seed: Number(opt('seed') ?? 1),
  days: Number(opt('days') ?? 5),
  residentsPerProfile: Number(opt('residents') ?? 30),
  variant,
  profiles: (opt('profiles')?.split(',') as ProfileId[] | undefined) ?? DEFAULT_PROFILES,
};
const today = new Date().toISOString().slice(0, 10);
const outDir = opt('out') ?? join('docs', 'sim', `${today}_${variant.name}`);
mkdirSync(outDir, { recursive: true });

const cohort = runCohort(base);
const metrics = aggregate(cohort);
const fl = flags(metrics);
let compare;
if (opt('compare')) {
  const other = variantFrom(opt('compare'));
  const m = aggregate(runCohort({ ...base, variant: other }));
  compare = { name: other.name, metrics: m, flags: flags(m) };
}
let report = renderReport(metrics, fl, cohort.meta, appVersion, compare);

if (has('fatigue-check')) {
  const rested = aggregate(runCohort({ ...base, fatigue: false }));
  const lines = ['', '## Planning with and without tiredness', '',
    'Planning (Tiffin Time, Free Me) comes last in the day. Same run with tiredness off: how much of its difficulty is the hour, not the game.', '',
    '| Game | Who | Clear (tired) | Clear (rested) | Median round (tired) | Median round (rested) |', '|---|---|---|---|---|---|'];
  for (const g of metrics.games.filter((x) => (x.gameId === 'serve-guests' || x.gameId === 'clear-the-way') && (x.profile === 'typical' || x.profile === 'mci'))) {
    const r = rested.games.find((x) => x.gameId === g.gameId && x.profile === g.profile);
    const p = (x: number | null | undefined) => (x == null ? '-' : `${Math.round(x * 100)}%`);
    const s = (x: number | null | undefined) => (x == null ? '-' : `${Math.round(x)} s`);
    lines.push(`| ${g.gameId} | ${g.profile} | ${p(g.clearRate)} | ${p(r?.clearRate)} | ${s(g.medianRoundS)} | ${s(r?.medianRoundS)} |`);
  }
  report += `${lines.join('\n')}\n`;
}

if (has('sensitivity')) {
  const small = { ...base, residentsPerProfile: Math.max(5, Math.round(base.residentsPerProfile / 3)) };
  const rows = sensitivity(small);
  const say = (fs: { rule: string; profile: string; gameId?: string; category?: string }[]) =>
    fs.map((f) => `${f.rule} (${f.gameId ?? f.category}, ${f.profile})`).join('; ') || '-';
  report += `${['', '## Sensitivity', '',
    `Each trait scaled by 0.7 and 1.3 (${small.residentsPerProfile} residents per profile). Flags that appear or clear rest on that assumption.`, '',
    '| Trait | Factor | Appears | Clears |', '|---|---|---|---|',
    ...rows.map((r) => `| ${r.trait} | ${r.factor} | ${say(r.appeared)} | ${say(r.cleared)} |`)].join('\n')}\n`;
}

const csv = toCsv(cohort);
writeFileSync(join(outDir, 'report.md'), report);
writeFileSync(join(outDir, 'rounds.csv'), csv.rounds);
writeFileSync(join(outDir, 'sessions.csv'), csv.sessions);
writeFileSync(join(outDir, 'summary.json'), toSummaryJson(metrics, fl));
if (has('predictions')) writeFileSync(join(outDir, 'pilot-predictions.md'), renderPredictions(cohort, appVersion));
console.log(`${outDir}: ${fl.length} flags, ${((Date.now() - started) / 1000).toFixed(0)} s`);
