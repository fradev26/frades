// Pure saldo-, prognose- en motivatielogica per chauffeur. Zelfde regels in admin en chauffeursapp.
// Alle bedragen excl. BTW. Datums zijn operationele datums (yyyy-MM-dd, Brussel 04:00→04:00).
import { exclVat } from "./profitability";
import type { CurrentAccountEntry } from "./currentAccount";

export type EntryType = "startsaldo" | "correctie" | "terugbetaling";
export interface BalanceEntry {
  id: string; month: string; type: EntryType; amount: number; note: string | null;
  created_at: string; created_by_name?: string | null; revoked_at: string | null; revoke_reason: string | null;
}
export interface BalanceMonth { month: string; shared: number; direct: number; external: number; shared_equal?: number; shared_km?: number; km_share?: number; km_fallback?: boolean; has_km_cost?: boolean; km?: number }
/** RPC exposes only this driver's allocated amounts, never other drivers' km. */
export const balanceMonthCost = (m: BalanceMonth) => (m.shared_equal != null && m.shared_km != null ? m.shared_equal + m.shared_km : m.shared) + m.direct;
export interface BalanceDay { date: string; rides: number; receipts: number; hours: number | null }
export interface BalanceSettings { exit_date: string | null; reference_start: string; reference_end: string }
export interface BalanceData {
  driver_id: string; name: string | null;
  months: BalanceMonth[]; days: BalanceDay[]; entries: BalanceEntry[]; settings: BalanceSettings | null;
  /** Rekening courant: los van saldo/resultaat, komt mee uit dezelfde serverfunctie. */
  current_account?: CurrentAccountEntry[];
}

export const DEFAULT_REFERENCE = { reference_start: "2026-07-09", reference_end: "2026-09-30" };
export const WORKDAYS_PER_WEEK = 5;
export const isQuarterEnd = (date: string | null) =>
  date === null || /^\d{4}-(03-31|06-30|09-30|12-31)$/.test(date);

/** Lopend kalenderkwartaal en de volgende acht; invoer is een Brusselse kalenderdatum. */
export function quarterEndOptions(today: string) {
  const year = Number(today.slice(0, 4));
  const quarter = Math.floor((Number(today.slice(5, 7)) - 1) / 3);
  const ends = ["03-31", "06-30", "09-30", "12-31"];
  return Array.from({ length: 9 }, (_, i) => {
    const q = (quarter + i) % 4;
    const y = year + Math.floor((quarter + i) / 4);
    const date = `${y}-${ends[q]}`;
    return { date, label: `Q${q + 1} ${y} – ${date.slice(8)}/${date.slice(5, 7)}/${y}` };
  });
}
const WEEKS_PER_MONTH = 52 / 12;

// ---------- datums ----------
const toD = (s: string) => new Date(`${s}T00:00:00Z`);
const fromD = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (s: string, n: number) => { const d = toD(s); d.setUTCDate(d.getUTCDate() + n); return fromD(d); };
export const daysBetween = (a: string, b: string) => Math.round((toD(b).getTime() - toD(a).getTime()) / 86400000);
export const weekStartOf = (s: string) => addDays(s, -((toD(s).getUTCDay() + 6) % 7));
const daysInMonth = (key: string) => { const [y, m] = key.split("-").map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };

export const dayRevenue = (d: BalanceDay) => exclVat(Number(d.rides) + Number(d.receipts));

// ---------- maandresultaten ----------
export interface MonthResult { month: string; revenue: number; cost: number; result: number }
export function monthResults(data: BalanceData): MonthResult[] {
  const map = new Map<string, MonthResult>();
  const get = (k: string) => map.get(k) ?? map.set(k, { month: k, revenue: 0, cost: 0, result: 0 }).get(k)!;
  for (const m of data.months) { const r = get(m.month); r.cost += balanceMonthCost(m); r.revenue += m.external; }
  for (const d of data.days) get(d.date.slice(0, 7)).revenue += dayRevenue(d);
  return [...map.values()].map((r) => ({ ...r, result: r.revenue - r.cost })).sort((a, b) => a.month.localeCompare(b.month));
}

/** Cumulatief resultaat t.e.m. `month` (yyyy-MM): de waarde die "Saldo vastzetten" bewaart. */
export const cumulativeResult = (data: BalanceData, month: string) =>
  monthResults(data).filter((r) => r.month <= month).reduce((s, r) => s + r.result, 0);

// ---------- saldo ----------
export interface BalanceState {
  hasStart: boolean; start: BalanceEntry | null; balance: number;
  series: { month: string; balance: number }[];
}
export function computeBalance(data: BalanceData, currentMonth: string): BalanceState {
  const active = data.entries.filter((e) => !e.revoked_at);
  const start = active.find((e) => e.type === "startsaldo") ?? null;
  if (!start) return { hasStart: false, start: null, balance: 0, series: [] };
  const results = monthResults(data);
  const moves = active.filter((e) => e.type !== "startsaldo");
  const series: { month: string; balance: number }[] = [];
  let bal = Number(start.amount);
  series.push({ month: start.month, balance: bal + moves.filter((e) => e.month <= start.month).reduce((s, e) => s + Number(e.amount), 0) });
  bal = series[0].balance;
  let k = start.month;
  while (k < currentMonth) {
    const [y, m] = k.split("-").map(Number); const n = new Date(Date.UTC(y, m, 1));
    k = `${n.getUTCFullYear()}-${String(n.getUTCMonth() + 1).padStart(2, "0")}`;
    bal += (results.find((r) => r.month === k)?.result ?? 0) + moves.filter((e) => e.month === k).reduce((s, e) => s + Number(e.amount), 0);
    series.push({ month: k, balance: bal });
  }
  // bewegingen na de huidige maand (vooruit geboekt) tellen ook mee
  bal += moves.filter((e) => e.month > currentMonth).reduce((s, e) => s + Number(e.amount), 0);
  return { hasStart: true, start, balance: bal, series };
}

/** Balance over all months together: the outstanding balance, or the cumulative result while no start balance is fixed. */
export function totalBalance(data: BalanceData, currentMonth: string) {
  const months = monthResults(data).filter((r) => r.month <= currentMonth);
  const revenue = months.reduce((s, r) => s + r.revenue, 0), cost = months.reduce((s, r) => s + r.cost, 0);
  const moves = data.entries.filter((e) => !e.revoked_at && e.type !== "startsaldo").reduce((s, e) => s + Number(e.amount), 0);
  const state = computeBalance(data, currentMonth);
  return { balance: state.hasStart ? state.balance : revenue - cost + moves, revenue, cost, moves, stale: staleStart(data) !== null };
}

// ---------- weken ----------
export interface WeekResult { weekStart: string; revenue: number; cost: number; result: number; hours: number; complete: boolean }
/** Weekresultaat = omzet van de week − kost van die maand omgerekend per dag × 7. */
export function weekResults(data: BalanceData, today: string, from?: string): WeekResult[] {
  if (!data.days.length && !from) return [];
  const first = weekStartOf(from ?? data.days[0].date);
  const costByMonth = new Map(data.months.map((m) => [m.month, balanceMonthCost(m)]));
  const byDate = new Map(data.days.map((d) => [d.date, d]));
  const cur = weekStartOf(today);
  const out: WeekResult[] = [];
  for (let w = first; w <= cur; w = addDays(w, 7)) {
    let revenue = 0, cost = 0, hours = 0;
    for (let i = 0; i < 7; i++) {
      const day = addDays(w, i); const mk = day.slice(0, 7);
      cost += (costByMonth.get(mk) ?? 0) / daysInMonth(mk);
      const d = byDate.get(day);
      if (d) { revenue += dayRevenue(d); hours += Number(d.hours ?? 0); }
    }
    out.push({ weekStart: w, revenue, cost, result: revenue - cost, hours, complete: w < cur });
  }
  return out;
}

// ---------- prognose ----------
export interface Scenario { key: "last4" | "last3m" | "best"; label: string; weeklyResult: number; zeroDate: string | null; reached: boolean }
export interface Forecast {
  scenarios: Scenario[];
  exit: null | { date: string; weeksLeft: number; expectedBalance: number; neededRevenuePerWeek: number; neededRevenuePerWorkday: number; neededResultPerWeek: number };
}
const avg = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0);

export function zeroDateFor(balance: number, weeklyResult: number, today: string): { zeroDate: string | null; reached: boolean } {
  if (balance >= 0) return { zeroDate: today, reached: true };
  if (weeklyResult <= 0) return { zeroDate: null, reached: false };
  return { zeroDate: addDays(today, Math.ceil((-balance / weeklyResult) * 7)), reached: false };
}

export function forecast(balance: number, weeks: WeekResult[], months: MonthResult[], today: string, exitDate: string | null): Forecast {
  const done = weeks.filter((w) => w.complete);
  const curMonth = today.slice(0, 7);
  const closedMonths = months.filter((m) => m.month < curMonth);
  const rates = {
    last4: avg(done.slice(-4).map((w) => w.result)),
    last3m: avg(closedMonths.slice(-3).map((m) => m.result)) / WEEKS_PER_MONTH,
    best: closedMonths.length ? Math.max(...closedMonths.map((m) => m.result)) / WEEKS_PER_MONTH : 0,
  };
  const labels = { last4: "Tempo laatste 4 weken", last3m: "Gemiddelde laatste 3 maanden", best: "Beste maand" };
  const scenarios = (Object.keys(rates) as Scenario["key"][]).map((key) => ({ key, label: labels[key], weeklyResult: rates[key], ...zeroDateFor(balance, rates[key], today) }));
  let exit: Forecast["exit"] = null;
  if (exitDate && exitDate > today) {
    const weeksLeft = daysBetween(today, exitDate) / 7;
    const weeklyCost = weeks.length ? weeks[weeks.length - 1].cost : 0;
    const neededResultPerWeek = balance < 0 ? -balance / weeksLeft : 0;
    const neededRevenuePerWeek = neededResultPerWeek + weeklyCost;
    exit = {
      date: exitDate, weeksLeft, expectedBalance: balance + rates.last4 * weeksLeft,
      neededResultPerWeek, neededRevenuePerWeek, neededRevenuePerWorkday: neededRevenuePerWeek / WORKDAYS_PER_WEEK,
    };
  }
  return { scenarios, exit };
}

// ---------- werkuren nodig tegen een uurloon ----------
// Dagontvangsten (receipts) zijn INCL. 6% btw; saldo en kosten zijn excl. btw.
export interface HourlyRate { incl: number; excl: number }
/** Uber-uurloon uit dagontvangsten: som bedragen / som uren, enkel dagen met hours > 0. */
export function uberHourly(days: BalanceDay[], from?: string, to?: string): HourlyRate | null {
  const sel = days.filter((d) => Number(d.hours ?? 0) > 0 && (!from || d.date >= from) && (!to || d.date <= to));
  const hours = sel.reduce((s, d) => s + Number(d.hours), 0);
  if (hours <= 0) return null;
  const incl = sel.reduce((s, d) => s + Number(d.receipts), 0) / hours;
  return { incl, excl: exclVat(incl) };
}
/** Maand met het hoogste uurloon (enkel maanden met geregistreerde uren). */
export function bestMonthHourly(days: BalanceDay[]): HourlyRate | null {
  const byMonth = new Map<string, BalanceDay[]>();
  for (const d of days) {
    const k = d.date.slice(0, 7);
    byMonth.set(k, [...(byMonth.get(k) ?? []), d]);
  }
  let best: HourlyRate | null = null;
  for (const ds of byMonth.values()) {
    const r = uberHourly(ds);
    if (r && (!best || r.incl > best.incl)) best = r;
  }
  return best;
}

export interface HoursNeeded {
  hourlyIncl: number; hourlyExcl: number;
  debt: number; remainingCost: number; neededRevenue: number;
  hours: number; hoursPerWeek: number | null; hoursPerWorkday: number | null;
  weeksLeft: number | null; exitDate: string | null; perEuroSaved: number;
}
/**
 * Benodigde werkuren = (af te lossen saldo + resterende kost tot uitstapdatum) / uurloon excl. btw.
 * Resterende kost = gemiddelde maandkost (gedeeld + direct) van de laatste 3 maanden × resterende maanden.
 * Zonder uitstapdatum: enkel het af te lossen bedrag. Positief saldo: hours = saldo / uurloon excl.
 */
export function hoursNeeded(balance: number, months: BalanceMonth[], today: string, exitDate: string | null, hourlyIncl: number): HoursNeeded {
  const hourlyExcl = exclVat(hourlyIncl);
  const last3 = [...months].sort((a, b) => b.month.localeCompare(a.month)).slice(0, 3);
  const avgMonthlyCost = last3.length ? last3.reduce((s, m) => s + balanceMonthCost(m), 0) / last3.length : 0;
  let weeksLeft: number | null = null;
  let remainingCost = 0;
  if (exitDate && exitDate > today) {
    weeksLeft = daysBetween(today, exitDate) / 7;
    remainingCost = avgMonthlyCost * (daysBetween(today, exitDate) / (365.25 / 12));
  }
  const debt = Math.max(0, -balance);
  const neededRevenue = balance >= 0 ? balance : debt + remainingCost;
  const hours = hourlyExcl > 0 ? neededRevenue / hourlyExcl : 0;
  const hoursAt = (incl: number) => (exclVat(incl) > 0 ? neededRevenue / exclVat(incl) : 0);
  return {
    hourlyIncl, hourlyExcl, debt, remainingCost, neededRevenue, hours,
    hoursPerWeek: weeksLeft && weeksLeft > 0 ? hours / weeksLeft : null,
    hoursPerWorkday: weeksLeft && weeksLeft > 0 ? hours / weeksLeft / WORKDAYS_PER_WEEK : null,
    weeksLeft, exitDate,
    perEuroSaved: Math.max(0, hoursAt(hourlyIncl) - hoursAt(hourlyIncl + 1)),
  };
}

// ---------- motivatie (enkel t.o.v. zichzelf) ----------
export interface Motivation {
  reference: number; referenceHourly: number | null;
  thisWeek: WeekResult | null; diff: number; pct: number | null; aboveReference: boolean;
  streak: number; bestDay: { date: string; revenue: number } | null; bestWeek: { weekStart: string; revenue: number } | null;
  hourly: number | null; weekGoal: number; goalProgress: number;
  repaidThisWeek: number; remaining: number; weeksGained: number | null;
  repaidFraction: number | null; milestones: { pct: number; reached: boolean }[];
}

export function referenceWeekly(data: BalanceData, settings: BalanceSettings | null) {
  const s = settings?.reference_start ?? DEFAULT_REFERENCE.reference_start;
  const e = settings?.reference_end ?? DEFAULT_REFERENCE.reference_end;
  const days = data.days.filter((d) => d.date >= s && d.date <= e);
  const weeks = Math.max(1, (daysBetween(s, e) + 1) / 7);
  const rev = days.reduce((x, d) => x + dayRevenue(d), 0);
  const hrs = days.reduce((x, d) => x + Number(d.hours ?? 0), 0);
  // omzet per uur enkel op dagen met ingevulde uren
  const revWithHours = days.filter((d) => Number(d.hours ?? 0) > 0).reduce((x, d) => x + dayRevenue(d), 0);
  return { weekly: rev / weeks, hourly: hrs > 0 ? revWithHours / hrs : null };
}

export function motivation(data: BalanceData, state: BalanceState, weeks: WeekResult[], fc: Forecast): Motivation {
  const ref = referenceWeekly(data, data.settings);
  const thisWeek = weeks.length ? weeks[weeks.length - 1] : null;
  const diff = (thisWeek?.revenue ?? 0) - ref.weekly;
  let streak = 0;
  for (const w of [...weeks].filter((x) => x.complete).reverse()) { if (w.revenue > ref.weekly && ref.weekly > 0) streak++; else break; }
  const bestDay = data.days.reduce<Motivation["bestDay"]>((b, d) => { const r = dayRevenue(d); return !b || r > b.revenue ? { date: d.date, revenue: r } : b; }, null);
  const bestWeek = weeks.reduce<Motivation["bestWeek"]>((b, w) => (w.revenue > 0 && (!b || w.revenue > b.revenue) ? { weekStart: w.weekStart, revenue: w.revenue } : b), null);
  const thisDays = thisWeek ? data.days.filter((d) => d.date >= thisWeek.weekStart && d.date < addDays(thisWeek.weekStart, 7) && Number(d.hours ?? 0) > 0) : [];
  const thisHours = thisDays.reduce((x, d) => x + Number(d.hours), 0);
  const hourly = thisHours > 0 ? thisDays.reduce((x, d) => x + dayRevenue(d), 0) / thisHours : null;
  const weekGoal = fc.exit && state.balance < 0 ? fc.exit.neededRevenuePerWeek : ref.weekly;
  const rate = fc.scenarios.find((s) => s.key === "last4")?.weeklyResult ?? 0;
  const repaidThisWeek = Math.max(0, thisWeek?.result ?? 0);
  const start = state.start ? Number(state.start.amount) : 0;
  const repaidFraction = state.hasStart && start < 0 ? Math.min(1, Math.max(0, (state.balance - start) / -start)) : null;
  return {
    reference: ref.weekly, referenceHourly: ref.hourly, thisWeek, diff,
    pct: ref.weekly > 0 ? (diff / ref.weekly) * 100 : null, aboveReference: diff >= 0,
    streak, bestDay, bestWeek, hourly, weekGoal,
    goalProgress: weekGoal > 0 ? Math.min(1, (thisWeek?.revenue ?? 0) / weekGoal) : 0,
    repaidThisWeek, remaining: Math.max(0, -state.balance),
    weeksGained: rate > 0 && repaidThisWeek > 0 ? repaidThisWeek / rate : null,
    repaidFraction,
    milestones: [25, 50, 75, 100].map((pct) => ({ pct, reached: repaidFraction != null && repaidFraction * 100 >= pct - 1e-9 })),
  };
}

// ---------- verouderd startsaldo ----------
export const STALE_TOLERANCE = 0.5;
export interface StaleStart { month: string; current: number; fixed: number }
/** Actief startsaldo dat > € 0,50 afwijkt van het huidige cumulatieve resultaat t.e.m. dezelfde maand. */
export function staleStart(data: BalanceData): StaleStart | null {
  const start = data.entries.find((e) => e.type === "startsaldo" && !e.revoked_at);
  if (!start) return null;
  const current = Math.round(cumulativeResult(data, start.month) * 100) / 100;
  const fixed = Number(start.amount);
  return Math.abs(current - fixed) > STALE_TOLERANCE ? { month: start.month, current, fixed } : null;
}

// ---------- afstemming Totaal ↔ saldo ----------
export interface Reconciliation { total: number; balance: number; diff: number; stale: number; moves: number; unexplained: number }
/** saldo − Totaal = (startsaldo − cumulatief t.e.m. startmaand) + correcties/terugbetalingen + onverklaard. */
export function reconcile(totalResult: number, data: BalanceData, currentMonth: string): Reconciliation | null {
  const state = computeBalance(data, currentMonth);
  if (!state.start) return null;
  const r2 = (n: number) => Math.round(n * 100) / 100 || 0;
  const stale = Number(state.start.amount) - cumulativeResult(data, state.start.month);
  const moves = data.entries.filter((e) => !e.revoked_at && e.type !== "startsaldo").reduce((s, e) => s + Number(e.amount), 0);
  const diff = state.balance - totalResult;
  return { total: r2(totalResult), balance: r2(state.balance), diff: r2(diff), stale: r2(stale), moves: r2(moves), unexplained: r2(diff - stale - moves) };
}
