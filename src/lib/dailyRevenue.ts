// Taxi revenue per operational day (own rides on pickup time + Uber receipts), excl. BTW.
// APEX revenue is only known per month, so it is never part of a day or week.
import { exclVat } from "./profitability";

export interface DailyAmount { date: string; amount: number } // yyyy-MM-dd, incl. BTW

/** The number of dates asked for, ending with endDate. */
export function lastDates(endDate: string, days: number): string[] {
  const end = new Date(`${endDate}T00:00:00Z`).getTime();
  return Array.from({ length: days }, (_, i) => new Date(end - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10));
}

export const taxiRevenueOn = (dates: string[], amounts: DailyAmount[]) => {
  const wanted = new Set(dates);
  return exclVat(amounts.reduce((s, a) => (wanted.has(a.date) ? s + a.amount : s), 0));
};
