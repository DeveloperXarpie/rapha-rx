import type { OutboxEvent } from '../db';

/**
 * Amplitude's HTTP V2 API, called directly so the outbox knows exactly which events
 * arrived. Amplitude drops a repeated `insert_id` from the same `device_id` within 7
 * days, and asks for retries to keep the same `insert_id`
 * (https://amplitude.com/docs/apis/analytics/http-api-batching-retries).
 */
export const AMPLITUDE_URL = 'https://api2.amplitude.com/2/httpapi';

export interface SendResult {
  accepted: string[];
  rejected: { eventId: string; reason: string }[];
  retry: string[];
  /**
   * Valid events in a batch Amplitude refused because of others. Amplitude stores none
   * of a 400 batch and asks for the rest to be resent with the same `insert_id`
   * ("Handle partial failures" in the batching guide), so they go again at once.
   */
  resend: string[];
  tooLarge: boolean;
  error: string | null;
}

export interface Adapter {
  send(events: OutboxEvent[], sentAt: number): Promise<SendResult>;
}

/** Profile fields Amplitude keeps as "latest value". Analysis uses each event's own copy. */
const USER_PROPERTY_KEYS = ['prescriber_id', 'language', 'test_profile', 'app_version'] as const;

export function toAmplitudeBody(events: OutboxEvent[], apiKey: string, sentAt: number): object {
  return {
    api_key: apiKey,
    events: events.map((e) => {
      const out: Record<string, unknown> = {
        event_type: e.name,
        device_id: e.deviceId,
        time: e.time,
        insert_id: e.eventId,
        app_version: e.props.app_version,
        event_properties: { ...e.props, sent_at: sentAt },
      };
      if (e.userId) {
        out.user_id = e.userId;
        out.user_properties = {
          $set: Object.fromEntries(USER_PROPERTY_KEYS.map((k) => [k, e.props[k]])),
        };
      }
      return out;
    }),
  };
}

const none = (): SendResult => ({ accepted: [], rejected: [], retry: [], resend: [], tooLarge: false, error: null });

export function classifyResponse(events: OutboxEvent[], status: number, body: unknown): SendResult {
  const ids = events.map((e) => e.eventId);
  const b = (body ?? {}) as Record<string, unknown>;
  const message = typeof b.error === 'string' ? b.error : `HTTP ${status}`;

  if (status >= 200 && status < 300) return { ...none(), accepted: ids };
  if (status === 413) return { ...none(), tooLarge: true, error: message };
  if (status === 400) {
    const reasons = new Map<number, string>();
    for (const [group, label] of [['events_with_invalid_fields', 'invalid'], ['events_with_missing_fields', 'missing']] as const) {
      const fields = b[group];
      if (!fields || typeof fields !== 'object') continue;
      for (const [field, indices] of Object.entries(fields as Record<string, unknown>)) {
        if (!Array.isArray(indices)) continue;
        for (const i of indices) if (typeof i === 'number' && !reasons.has(i)) reasons.set(i, `${label} ${field}`);
      }
    }
    if (Array.isArray(b.silenced_events)) {
      for (const i of b.silenced_events) if (typeof i === 'number' && !reasons.has(i)) reasons.set(i, 'silenced');
    }
    // A 400 that names no event is about the request (a wrong key, a bad body), not the
    // events: keep them and retry with the growing wait, never reject them for good.
    if (reasons.size === 0) return { ...none(), retry: ids, error: message };
    return {
      ...none(),
      resend: ids.filter((_, i) => !reasons.has(i)),
      rejected: [...reasons].sort(([x], [y]) => x - y).map(([i, reason]) => ({ eventId: ids[i], reason })),
      error: message,
    };
  }
  return { ...none(), retry: ids, error: message };
}

export function amplitudeAdapter(apiKey: string, fetchImpl: typeof fetch = fetch): Adapter {
  return {
    async send(events, sentAt) {
      try {
        const res = await fetchImpl(AMPLITUDE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: '*/*' },
          body: JSON.stringify(toAmplitudeBody(events, apiKey, sentAt)),
        });
        const body = await res.json().catch(() => ({}));
        return classifyResponse(events, res.status, body);
      } catch (err) {
        return { ...none(), retry: events.map((e) => e.eventId), error: err instanceof Error ? err.message : String(err) };
      }
    },
  };
}
