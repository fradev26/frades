/**
 * Operational time helpers — Uber-style 04:00 → 03:59:59 cycle in Europe/Brussels.
 *
 * All revenue, stats and receipt aggregations MUST use these helpers (never
 * `startOfDay`/`startOfMonth`/`getBusinessWeekRange`) to stay in sync with
 * Uber driver receipts and avoid DST/timezone drift.
 *
 * The "operational day" runs from 04:00 Brussels time to 03:59:59.999 Brussels
 * time the next calendar day. A timestamp before 04:00 belongs to the previous
 * operational day.
 */
import { fromZonedTime, toZonedTime } from "date-fns-tz";

export const OPERATIONAL_TZ = "Europe/Brussels";
export const SHIFT_HOUR = 4;

/** Build a UTC `Date` representing a Brussels wall-clock moment. */
function brusselsWallClockToUtc(
  year: number,
  month: number, // 0-11
  day: number,
  hour = 0,
  minute = 0,
  second = 0,
  ms = 0,
): Date {
  // Normalize overflow first (e.g. month 12 → January next year, month -1 → December
  // last year); otherwise the string below becomes "2026-13-01" and yields Invalid Date.
  const n = new Date(Date.UTC(year, month, day, hour, minute, second, ms));
  year = n.getUTCFullYear(); month = n.getUTCMonth(); day = n.getUTCDate();
  hour = n.getUTCHours(); minute = n.getUTCMinutes(); second = n.getUTCSeconds(); ms = n.getUTCMilliseconds();
  // Construct ISO-like string without offset; date-fns-tz interprets it as Brussels local.
  const pad = (n: number, w = 2) => String(n).padStart(w, "0");
  const local = `${year}-${pad(month + 1)}-${pad(day)}T${pad(hour)}:${pad(minute)}:${pad(second)}.${pad(ms, 3)}`;
  return fromZonedTime(local, OPERATIONAL_TZ);
}

/** Brussels-local view of a UTC Date (returned Date's local fields = Brussels values). */
function toBrussels(now: Date): Date {
  return toZonedTime(now, OPERATIONAL_TZ);
}

/**
 * Start of the operational day containing `now` (UTC Date pointing at Brussels 04:00).
 * If Brussels-local time is before 04:00, we're still in yesterday's operational day.
 */
export function getOperationalDayStart(now: Date = new Date()): Date {
  const z = toBrussels(now);
  let y = z.getFullYear();
  let m = z.getMonth();
  let d = z.getDate();
  if (z.getHours() < SHIFT_HOUR) {
    // Move one day back, letting Date normalize month/year boundaries.
    const prev = new Date(y, m, d - 1);
    y = prev.getFullYear();
    m = prev.getMonth();
    d = prev.getDate();
  }
  return brusselsWallClockToUtc(y, m, d, SHIFT_HOUR);
}

/** End of the operational day (inclusive: next day 04:00 minus 1 ms). */
export function getOperationalDayEnd(now: Date = new Date()): Date {
  const start = getOperationalDayStart(now);
  const z = toBrussels(start);
  const next = new Date(z.getFullYear(), z.getMonth(), z.getDate() + 1);
  const nextStart = brusselsWallClockToUtc(
    next.getFullYear(),
    next.getMonth(),
    next.getDate(),
    SHIFT_HOUR,
  );
  return new Date(nextStart.getTime() - 1);
}

/** Start of the operational week (Monday 04:00 Brussels) containing `now`. */
export function getOperationalWeekStart(now: Date = new Date()): Date {
  const dayStart = getOperationalDayStart(now); // anchored at 04:00 of operational day
  const z = toBrussels(dayStart);
  const dow = z.getDay(); // 0=Sun..6=Sat
  const diff = dow === 0 ? 6 : dow - 1; // days since Monday
  const monday = new Date(z.getFullYear(), z.getMonth(), z.getDate() - diff);
  return brusselsWallClockToUtc(
    monday.getFullYear(),
    monday.getMonth(),
    monday.getDate(),
    SHIFT_HOUR,
  );
}

/** End of the operational week (next Monday 04:00 Brussels minus 1 ms). */
export function getOperationalWeekEnd(now: Date = new Date()): Date {
  const start = getOperationalWeekStart(now);
  const z = toBrussels(start);
  const nextMon = new Date(z.getFullYear(), z.getMonth(), z.getDate() + 7);
  const nextStart = brusselsWallClockToUtc(
    nextMon.getFullYear(),
    nextMon.getMonth(),
    nextMon.getDate(),
    SHIFT_HOUR,
  );
  return new Date(nextStart.getTime() - 1);
}

/** Start of the operational month (1st of month 04:00 Brussels). */
export function getOperationalMonthStart(now: Date = new Date()): Date {
  const dayStart = getOperationalDayStart(now);
  const z = toBrussels(dayStart);
  return brusselsWallClockToUtc(z.getFullYear(), z.getMonth(), 1, SHIFT_HOUR);
}

/** End of the operational month (1st of next month 04:00 Brussels minus 1 ms). */
export function getOperationalMonthEnd(now: Date = new Date()): Date {
  const start = getOperationalMonthStart(now);
  const z = toBrussels(start);
  const nextStart = brusselsWallClockToUtc(z.getFullYear(), z.getMonth() + 1, 1, SHIFT_HOUR);
  return new Date(nextStart.getTime() - 1);
}

/**
 * Operational month range for an arbitrary calendar month (year, month 0-11):
 * 1st of that month 04:00 Brussels → 1st of next month 04:00 - 1 ms.
 */
export function getOperationalMonthRange(year: number, month: number): { start: Date; end: Date } {
  const start = brusselsWallClockToUtc(year, month, 1, SHIFT_HOUR);
  const nextYear = month === 11 ? year + 1 : year;
  const nextMonth = (month + 1) % 12;
  const nextStart = brusselsWallClockToUtc(nextYear, nextMonth, 1, SHIFT_HOUR);
  return { start, end: new Date(nextStart.getTime() - 1) };
}

/**
 * Returns the operational date as `yyyy-MM-dd` (Brussels) — matches the
 * `driver_daily_receipts.date` DATE column convention.
 */
export function getOperationalDateString(now: Date = new Date()): string {
  const start = getOperationalDayStart(now);
  const z = toBrussels(start);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${z.getFullYear()}-${pad(z.getMonth() + 1)}-${pad(z.getDate())}`;
}

/** Convenience: previous operational day start. */
export function getPreviousOperationalDayStart(now: Date = new Date()): Date {
  const start = getOperationalDayStart(now);
  const z = toBrussels(start);
  const prev = new Date(z.getFullYear(), z.getMonth(), z.getDate() - 1);
  return brusselsWallClockToUtc(prev.getFullYear(), prev.getMonth(), prev.getDate(), SHIFT_HOUR);
}

/** Convenience: previous operational month start. */
export function getPreviousOperationalMonthStart(now: Date = new Date()): Date {
  const start = getOperationalMonthStart(now);
  const z = toBrussels(start);
  return brusselsWallClockToUtc(z.getFullYear(), z.getMonth() - 1, 1, SHIFT_HOUR);
}

/** Convenience: previous operational week start. */
export function getPreviousOperationalWeekStart(now: Date = new Date()): Date {
  const start = getOperationalWeekStart(now);
  return new Date(start.getTime() - 7 * 24 * 60 * 60 * 1000);
}

/**
 * Operational week range (Mon 04:00 → next Mon 04:00 - 1ms).
 * Drop-in replacement for the deprecated `getBusinessWeekRange`.
 */
export function getOperationalWeekRange(now: Date = new Date()): { start: Date; end: Date } {
  return { start: getOperationalWeekStart(now), end: getOperationalWeekEnd(now) };
}
