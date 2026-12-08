/*
 * The app's day. This file is the only definition of "today": every store, ledger
 * and ladder reads its date from here.
 *
 * The day changes at midnight India time for every phone, whatever its own time zone
 * (care homes, 2026-12-08: B8 "always Indian time"). India has no daylight saving, so
 * a fixed +05:30 offset is exact and does not rely on the browser's time-zone data,
 * which older Android WebViews may lack.
 */
const IST_OFFSET_MS = (5 * 60 + 30) * 60_000;

/** The India-time calendar date of `nowMs`, as YYYY-MM-DD. */
export function appDate(nowMs: number = Date.now()): string {
  return new Date(nowMs + IST_OFFSET_MS).toISOString().slice(0, 10);
}

/** Today in India time. */
export function todayISO(): string {
  return appDate();
}

export function daysBetweenISO(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
}

export function isoDaysAgo(days: number): string {
  return appDate(Date.now() - days * 86_400_000);
}

/** The calendar day before a YYYY-MM-DD date. Pure date arithmetic: no clock, no zone. */
export function dayBefore(date: string): string {
  return new Date(Date.parse(date) - 86_400_000).toISOString().slice(0, 10);
}
