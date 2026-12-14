import { formatInTimeZone } from "date-fns-tz";
import { exclVat, externalForMonth, type ProfExternal, type ProfSplit } from "./profitability";
import { getOperationalDateString, getOperationalDayStart, getOperationalDayEnd, getOperationalWeekStart, getOperationalWeekEnd, getOperationalMonthStart, getOperationalMonthEnd, getPreviousOperationalMonthStart, OPERATIONAL_TZ } from "./operationalTime";

export type RevenuePeriod = "today" | "week" | "month" | "lastMonth" | "all" | "custom";
export interface RevenueRange { start: Date | null; end: Date; receiptStart: string | null; receiptEnd: string }
export const formatLocalISOString = (date: Date) => formatInTimeZone(date, OPERATIONAL_TZ, "yyyy-MM-dd'T'HH:mm:ss.SSSxxx");
export const calendarDate = (date: Date) => formatInTimeZone(date, OPERATIONAL_TZ, "yyyy-MM-dd");

export function revenueRange(period: RevenuePeriod, now = new Date(), customStart?: Date, customEnd?: Date): RevenueRange {
  let start: Date | null = null;
  let end = getOperationalMonthEnd(now);
  if (period === "today") { start = getOperationalDayStart(now); end = getOperationalDayEnd(now); }
  if (period === "week") { start = getOperationalWeekStart(now); end = getOperationalWeekEnd(now); }
  if (period === "month") start = getOperationalMonthStart(now);
  if (period === "lastMonth") { start = getPreviousOperationalMonthStart(now); end = new Date(getOperationalMonthStart(now).getTime() - 1); }
  if (period === "custom" && customStart && customEnd) { start = customStart; end = customEnd; }
  return { start, end, receiptStart: period === "today" ? calendarDate(now) : start ? getOperationalDateString(start) : null, receiptEnd: period === "today" ? calendarDate(now) : getOperationalDateString(end) };
}

/** External periods are monthly; a partial calendar month receives its day-proportional share. */
export function externalInRange(external: ProfExternal[], range: RevenueRange) {
  const months = new Map<string, number>();
  for (const e of external) {
    const [sy, sm] = e.startKey.split("-").map(Number);
    const [ey, em] = e.endKey.split("-").map(Number);
    for (let i = sy * 12 + sm - 1; i <= ey * 12 + em - 1; i++) {
      const year = Math.floor(i / 12), month = i % 12 + 1;
      const key = `${year}-${String(month).padStart(2, "0")}`;
      const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
      let included = 0;
      for (let day = 1; day <= days; day++) {
        const date = `${key}-${String(day).padStart(2, "0")}`;
        if ((!range.receiptStart || date >= range.receiptStart) && date <= range.receiptEnd) included++;
      }
      const monthly = externalForMonth(e, key);
      const amount = included === days ? monthly : monthly * included / days;
      months.set(key, (months.get(key) ?? 0) + amount);
    }
  }
  return [...months.keys()].sort().reduce((total, key) => total + (months.get(key) ?? 0), 0);
}

export interface RevenueRide { driver_id: string | null; price: number | null; pickup_time: string; status?: string }
export interface RevenueReceipt { driver_id: string; amount: number; date: string; ride_count?: number | null; hours_worked?: number | null }

/** Same monthly conversion and attribution as computeRange in profitability; never round intermediate values. */
export function driverRevenue(driverId: string, rides: RevenueRide[], receipts: RevenueReceipt[], external: ProfExternal[], range: RevenueRange) {
  const mine = rides.filter((r) => r.driver_id === driverId && (!r.status || r.status === "completed") && (!range.start || new Date(r.pickup_time) >= range.start) && new Date(r.pickup_time) <= range.end);
  const daily = receipts.filter((r) => r.driver_id === driverId && (!range.receiptStart || r.date >= range.receiptStart) && r.date <= range.receiptEnd);
  const sumMonths = (rows: { key: string; amount: number }[]) => {
    const sums = new Map<string, number>();
    rows.forEach((r) => sums.set(r.key, (sums.get(r.key) ?? 0) + r.amount));
    return [...sums.keys()].sort().reduce((s, key) => s + exclVat(sums.get(key) ?? 0), 0);
  };
  const fradesRevenue = sumMonths(mine.map((r) => ({ key: getOperationalDateString(new Date(r.pickup_time)).slice(0, 7), amount: Number(r.price || 0) })));
  const uberRevenue = sumMonths(daily.map((r) => ({ key: r.date.slice(0, 7), amount: Number(r.amount || 0) })));
  const externalRevenue = externalInRange(external.filter((e) => e.driver_id === driverId), range);
  const hoursWorked = daily.reduce((s, r) => s + Number(r.hours_worked || 0), 0);
  const uberRides = daily.reduce((s, r) => s + Number(r.ride_count || 0), 0);
  const totalRevenue = fradesRevenue + uberRevenue + externalRevenue;
  return { fradesRevenue, uberRevenue, externalRevenue, totalRevenue, hoursWorked, uberRides, totalRides: mine.length + uberRides, revenuePerHour: hoursWorked > 0 ? totalRevenue / hoursWorked : 0 };
}
/**
 * Leaderboards show the team of the period's last month: drivers in that month's cost split, or with a ride
 * or daily receipt in it. A driver who left (split ended, no activity) disappears, also from "all" rankings;
 * earlier periods still show him. Without readable splits (non-admins) only activity counts.
 */
export function leaderboardDriverIds(ids: string[], range: RevenueRange, splits: ProfSplit[], rides: RevenueRide[], receipts: RevenueReceipt[]) {
  const endKey = range.receiptEnd.slice(0, 7);
  const split = splits.find((s) => s.startKey <= endKey && (s.endKey == null || endKey <= s.endKey));
  const active = new Set<string>();
  for (const r of rides) if (r.driver_id && (!r.status || r.status === "completed") && getOperationalDateString(new Date(r.pickup_time)).slice(0, 7) === endKey && new Date(r.pickup_time) <= range.end) active.add(r.driver_id);
  for (const r of receipts) if (r.date.slice(0, 7) === endKey && r.date <= range.receiptEnd) active.add(r.driver_id);
  return ids.filter((id) => active.has(id) || !!split?.driverIds.includes(id));
}
