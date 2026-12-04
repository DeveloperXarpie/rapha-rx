import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { EVENT_CATALOG, EVENT_SCHEMA_VERSION, buildCommonProps, type TelemetryContext } from '../events';

const names = Object.keys(EVENT_CATALOG);

describe('event catalogue', () => {
  it('names every event in snake_case', () => {
    for (const n of names) expect(n).toMatch(/^[a-z][a-z0-9_]*$/);
  });

  it('has no session_ events, which both tools already mean something by', () => {
    expect(names.filter((n) => n.startsWith('session_'))).toEqual([]);
  });

  it('keeps Picture Postcard on the device', () => {
    for (const n of names.filter((x) => x.startsWith('pp_'))) {
      expect(EVENT_CATALOG[n as keyof typeof EVENT_CATALOG].send).toBe(false);
    }
  });
});

describe('buildCommonProps', () => {
  const ctx: TelemetryContext = {
    userId: 'u1', testProfile: true, prescriberId: 'dr-anita-rao', language: 'hi',
    ledgerDate: '2026-12-03', env: 'preview',
  };

  it('stamps the schema version, build and resident details', () => {
    const p = buildCommonProps(ctx, 'resident');
    expect(p).toMatchObject({
      event_schema_version: EVENT_SCHEMA_VERSION,
      env: 'preview',
      test_profile: true,
      ledger_date: '2026-12-03',
      prescriber_id: 'dr-anita-rao',
      language: 'hi',
      scope: 'resident',
    });
    expect(EVENT_SCHEMA_VERSION).toBe(1);
    expect(typeof p.app_version).toBe('string');
  });

  it('carries no resident details on a device event', () => {
    const p = buildCommonProps(ctx, 'device');
    expect(p).toMatchObject({ scope: 'device', test_profile: false, prescriber_id: null, language: null });
  });
});

describe('tracking plan document', () => {
  const doc = readFileSync(resolve(__dirname, '../../../../docs/2026-12-03_tracking-plan.md'), 'utf8');
  const eventsSection = doc.slice(doc.indexOf('## Events'), doc.indexOf('## Round fields'));
  const documented = [...eventsSection.matchAll(/^\| `([a-z0-9_]+)` \|/gm)].map((m) => m[1]);

  it('lists every event in the catalogue', () => {
    expect(names.filter((n) => !documented.includes(n))).toEqual([]);
  });

  it('lists no event the catalogue lacks', () => {
    expect(documented.filter((n) => !names.includes(n))).toEqual([]);
  });
});
