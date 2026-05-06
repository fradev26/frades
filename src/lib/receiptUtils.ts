import { getOperationalDateString } from "./operationalTime";

/**
 * UBER daily receipts run on a 4:00 AM – 4:00 AM cycle (Brussels time).
 * Returns midnight-Brussels Date for the operational day, kept for back-compat
 * with components that read year/month/date from it. Prefer
 * `getOperationalDateString` when storing/querying the DATE column directly.
 */
export function getReceiptDate(): Date {
  const isoDay = getOperationalDateString(new Date()); // yyyy-MM-dd Brussels
  const [y, m, d] = isoDay.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Max drivers allowed to submit per day.
 * Before 1 April 2025: 2 drivers
 * From 1 April 2025: 3 drivers
 */
export function getMaxDriversForDate(date: Date | string): number {
  const d = typeof date === "string" ? new Date(date + "T00:00:00") : date;
  const cutoff = new Date(2025, 3, 1); // April = month 3 (0-indexed)
  return d < cutoff ? 2 : 3;
}
