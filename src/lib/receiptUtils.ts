/**
 * UBER daily receipts run on a 4:00 AM – 4:00 AM cycle (Brussels time).
 * If it's before 04:00 in Brussels, the receipt day is "yesterday".
 */
export function getReceiptDate(): Date {
  const now = new Date();
  const brusselsTime = new Date(
    now.toLocaleString("en-US", { timeZone: "Europe/Brussels" })
  );
  if (brusselsTime.getHours() < 4) {
    brusselsTime.setDate(brusselsTime.getDate() - 1);
  }
  return new Date(
    brusselsTime.getFullYear(),
    brusselsTime.getMonth(),
    brusselsTime.getDate()
  );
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
