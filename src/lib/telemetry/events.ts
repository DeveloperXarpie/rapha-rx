import type { GameCategory } from '../../styles/tokens';
import { APP_VERSION, type AppEnv } from './env';

/**
 * The event catalogue: every event the app records, its properties and whether it is
 * sent. `track()` is typed against `EventProps`, so an event or property that is not
 * here does not compile. The tracking plan (docs/2026-12-03_tracking-plan.md) mirrors
 * this file, and events.test.ts keeps the two in step.
 *
 * Bump EVENT_SCHEMA_VERSION when an event or property changes meaning or is removed.
 */
export const EVENT_SCHEMA_VERSION = 1;

export type Scope = 'resident' | 'device';
export type RoundBucketName = 'core' | 'extra' | 'test';
export type RoundEnd = 'finished' | 'left' | 'interrupted';

export interface RoundStartedProps {
  round_id: string;
  game_id: string;
  category: GameCategory;
  bucket: RoundBucketName;
  ladder_level?: number;
  ladder_version?: string;
  difficulty_score?: number;
  score_level?: number;
  visit_id: string;
  round_in_visit: number;
  day_complete_at_start: boolean;
}

/**
 * The round record as sent. Beyond these, the game's top-level number, true/false and
 * short text metrics ride as `m_<name>` fields (flattenMetrics in rounds.ts).
 */
export interface RoundEndedProps extends RoundStartedProps {
  end_state: RoundEnd;
  completed?: boolean;
  outcome?: string;
  second_trip?: boolean;
  started_at: number;
  ended_at: number;
  board_seconds: number;
  idle_seconds: number;
  touches: number;
  category_seconds_before: number;
  category_seconds_after: number;
  completed_category: boolean;
  metrics_version: number;
  scoring_version: number;
  metrics_json: string;
  /** A helper took over the round (T3). */
  helped: boolean;
  /** Board seconds into the round at the helper's tap. */
  helped_at_s?: number;
  [metric: `m_${string}`]: number | boolean | string;
}

export interface EventProps {
  app_opened: Record<string, never>;
  profile_created: { language: string };
  signed_in: { via: 'signup' | 'signin' };
  category_started: { category: GameCategory };
  round_started: RoundStartedProps;
  round_ended: RoundEndedProps;
  help_started: { round_id: string; game_id: string; ladder_level?: number; score_level?: number; round_seconds: number };
  game_intro_exited: { game_id: string; screen: 'intro' | 'title' };
  category_completed: { category: GameCategory; seconds_in_category: number; games_played: string[] };
  day_completed: { games_played: string[] };
  unlock_seen: { category: string };
  scorecard_viewed: { game_id: string; category: GameCategory; scores: Record<string, number>; scoring_version: number };
  summary_viewed: { category: GameCategory; scores: Record<string, number>; scoring_version: number };
  free_play_game_selected: { game_id: string };
  settings_changed: { setting: string; new_value: string | boolean };
  prescriber_changed: { from: string; to: string };
  app_error: { message: string; source: string; stack_head: string };
  device_status: {
    unsent: number; rejected: number; held: number; oldest_unsent_age_s: number | null;
    storage_used_mb: number | null; storage_quota_mb: number | null; persisted: boolean | null;
  };
  home_screen_gate_shown: { context: 'ios-browser' | 'android-browser' | 'in-app' };
  home_screen_prompt_result: { outcome: 'accepted' | 'dismissed' | 'unavailable' };
  app_installed: Record<string, never>;
  home_screen_continue_in_browser: Record<string, never>;
  pp_trial_completed: Record<string, unknown>;
  pp_trial_abandoned: Record<string, unknown>;
  pp_level_completed: Record<string, unknown>;
}

export type EventName = keyof EventProps;

/**
 * `scope`: a resident event carries the resident's id; a device event carries none, so
 * a shared tablet's own events are never credited to whoever used it last; `either`
 * is a resident event when someone is signed in.
 * `send: false` keeps the event on the device (Picture Postcard, owner 2026-12-02).
 */
export const EVENT_CATALOG: Record<EventName, { scope: Scope | 'either'; send: boolean }> = {
  app_opened: { scope: 'either', send: true },
  profile_created: { scope: 'resident', send: true },
  signed_in: { scope: 'resident', send: true },
  category_started: { scope: 'resident', send: true },
  round_started: { scope: 'resident', send: true },
  round_ended: { scope: 'resident', send: true },
  help_started: { scope: 'resident', send: true },
  game_intro_exited: { scope: 'resident', send: true },
  category_completed: { scope: 'resident', send: true },
  day_completed: { scope: 'resident', send: true },
  unlock_seen: { scope: 'resident', send: true },
  scorecard_viewed: { scope: 'resident', send: true },
  summary_viewed: { scope: 'resident', send: true },
  free_play_game_selected: { scope: 'resident', send: true },
  settings_changed: { scope: 'resident', send: true },
  prescriber_changed: { scope: 'resident', send: true },
  app_error: { scope: 'either', send: true },
  device_status: { scope: 'device', send: true },
  home_screen_gate_shown: { scope: 'device', send: true },
  home_screen_prompt_result: { scope: 'device', send: true },
  app_installed: { scope: 'device', send: true },
  home_screen_continue_in_browser: { scope: 'device', send: true },
  pp_trial_completed: { scope: 'resident', send: false },
  pp_trial_abandoned: { scope: 'resident', send: false },
  pp_level_completed: { scope: 'resident', send: false },
};

/** What `track()` knows about the moment an event happens. */
export interface TelemetryContext {
  userId: string | null;
  testProfile: boolean;
  prescriberId: string | null;
  language: string | null;
  /** The app's day: India time, so it changes at midnight IST (dates.ts). A game visit keeps its start day. */
  ledgerDate: string;
  env: AppEnv;
}

export interface CommonProps {
  event_schema_version: number;
  app_version: string;
  env: AppEnv;
  test_profile: boolean;
  ledger_date: string;
  prescriber_id: string | null;
  language: string | null;
  scope: Scope;
}

/** Properties every event carries, frozen at the moment it happened. */
export function buildCommonProps(ctx: TelemetryContext, scope: Scope): CommonProps {
  const resident = scope === 'resident';
  return {
    event_schema_version: EVENT_SCHEMA_VERSION,
    app_version: APP_VERSION,
    env: ctx.env,
    test_profile: resident && ctx.testProfile,
    ledger_date: ctx.ledgerDate,
    prescriber_id: resident ? ctx.prescriberId : null,
    language: resident ? ctx.language : null,
    scope,
  };
}
