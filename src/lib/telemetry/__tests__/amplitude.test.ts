import { describe, it, expect } from 'vitest';
import { toAmplitudeBody, classifyResponse, amplitudeAdapter, AMPLITUDE_URL } from '../amplitude';
import type { OutboxEvent } from '../../db';

const ev = (eventId: string, over: Partial<OutboxEvent> = {}): OutboxEvent => ({
  eventId, name: 'unlock_seen', time: 1000, userId: 'u1', deviceId: 'install-1',
  props: { category: 'attention', prescriber_id: 'dr-anita-rao', language: 'hi', test_profile: false, app_version: '1.47.0' },
  env: 'production', sendState: 'unsent', attempts: 0, nextAttemptAt: 0, lastError: null, sentAt: null, ...over,
});

describe('toAmplitudeBody', () => {
  it('maps a resident event with its user id, dedupe id, time and latest user properties', () => {
    const body = toAmplitudeBody([ev('a')], 'KEY', 5000) as { api_key: string; events: Record<string, unknown>[] };
    expect(body.api_key).toBe('KEY');
    expect(body.events[0]).toEqual({
      event_type: 'unlock_seen',
      user_id: 'u1',
      device_id: 'install-1',
      time: 1000,
      insert_id: 'a',
      app_version: '1.47.0',
      event_properties: { ...ev('a').props, sent_at: 5000 },
      user_properties: { $set: { prescriber_id: 'dr-anita-rao', language: 'hi', test_profile: false, app_version: '1.47.0' } },
    });
  });

  it('sends a device event with no user id and no user properties', () => {
    const body = toAmplitudeBody([ev('d', { userId: null, deviceId: 'dev-install-1', name: 'device_status' })], 'KEY', 1) as {
      events: Record<string, unknown>[];
    };
    expect(body.events[0].user_id).toBeUndefined();
    expect(body.events[0].user_properties).toBeUndefined();
    expect(body.events[0].device_id).toBe('dev-install-1');
  });
});

describe('classifyResponse', () => {
  const three = [ev('a'), ev('b'), ev('c')];

  it('accepts everything on 200', () => {
    expect(classifyResponse(three, 200, {})).toMatchObject({ accepted: ['a', 'b', 'c'], rejected: [], retry: [], tooLarge: false });
  });

  it('rejects only the events Amplitude names on 400 and resends the rest, which it did not store', () => {
    const r = classifyResponse(three, 400, { error: 'Invalid field values', events_with_invalid_fields: { time: [1] } });
    expect(r.accepted).toEqual([]);
    expect(r.rejected).toEqual([{ eventId: 'b', reason: 'invalid time' }]);
    expect(r.resend).toEqual(['a', 'c']);
  });

  it('rejects silenced events, which Amplitude lists as plain indexes', () => {
    const r = classifyResponse(three, 400, { error: 'Silenced', silenced_events: [0, 2] });
    expect(r.rejected).toEqual([{ eventId: 'a', reason: 'silenced' }, { eventId: 'c', reason: 'silenced' }]);
    expect(r.resend).toEqual(['b']);
  });

  it('retries a 400 that names no event, such as a wrong key, instead of rejecting for good', () => {
    const r = classifyResponse(three, 400, { error: 'Invalid API key' });
    expect(r.rejected).toEqual([]);
    expect(r.retry).toEqual(['a', 'b', 'c']);
    expect(r.error).toBe('Invalid API key');
  });

  it('flags a batch that is too large and marks nothing', () => {
    expect(classifyResponse(three, 413, {})).toMatchObject({ accepted: [], rejected: [], retry: [], tooLarge: true });
  });

  it.each([429, 500, 503])('retries everything on %i', (status) => {
    expect(classifyResponse(three, status, {}).retry).toEqual(['a', 'b', 'c']);
  });
});

describe('amplitudeAdapter', () => {
  it('posts JSON to the HTTP V2 endpoint', async () => {
    let seen: { url: string; init: RequestInit } | null = null;
    const fake = (async (url: string, init: RequestInit) => {
      seen = { url, init };
      return new Response(JSON.stringify({ code: 200 }), { status: 200 });
    }) as unknown as typeof fetch;
    const r = await amplitudeAdapter('KEY', fake).send([ev('a')], 9);
    expect(r.accepted).toEqual(['a']);
    expect(seen!.url).toBe(AMPLITUDE_URL);
    expect(AMPLITUDE_URL).toBe('https://api2.amplitude.com/2/httpapi');
    expect(JSON.parse(seen!.init.body as string).events[0].insert_id).toBe('a');
  });

  it('retries everything when the network fails', async () => {
    const fake = (async () => { throw new Error('offline'); }) as unknown as typeof fetch;
    const r = await amplitudeAdapter('KEY', fake).send([ev('a'), ev('b')], 9);
    expect(r.retry).toEqual(['a', 'b']);
    expect(r.error).toBe('offline');
  });
});
