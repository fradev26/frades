// Company-level picture for the admin.frades.be dashboard: taxi (own rides + Uber receipts),
// APEX (manually entered revenue + the drivers' external revenue lines) and costs per month.
// Built on computeMonth so company and driver figures always match.
import { computeMonth, externalForMonth, type DriverResult, type ProfCost, type ProfDriver, type ProfExternal, type ProfReceipt, type ProfRide, type ProfSplit } from "./profitability";

/** Activities that are entered by hand. Tracker is left out: its revenue only comes in through the sync. */
export const APEX_BRANDS = ["Detailing", "Collection Care", "Privé vervoer"] as const;
export type ApexBrand = (typeof APEX_BRANDS)[number];
/** Revenue entered on the APEX tab, excl. BTW, for one calendar month. driver_id = who realised it; empty = the company only. */
export interface ApexLine { monthKey: string; brand: string; amount: number; driver_id?: string | null }
/** The lines with a person, as that person's external revenue. For per-driver results only: company totals already count every line. */
export const apexByDriver = (lines: ApexLine[]): ProfExternal[] =>
  lines.flatMap((l) => (l.driver_id ? [{ driver_id: l.driver_id, startKey: l.monthKey, endKey: l.monthKey, amount: l.amount }] : []));

export interface ProfData {
  drivers: ProfDriver[]; rides: ProfRide[]; receipts: ProfReceipt[]; costs: ProfCost[]; splits: ProfSplit[]; external: ProfExternal[];
}

export interface OverviewMonth {
  key: string;
  fradesRevenue: number;
  uberRevenue: number;
  taxiRevenue: number;
  apexByBrand: Record<string, number>;
  apexManual: number;
  /** External revenue of drivers (e.g. Apex Tracker), counted as APEX here. */
  apexExternal: number;
  apexRevenue: number;
  totalRevenue: number;
  cost: number;
  result: number;
  hasCosts: boolean;
  /** Drivers with a cost share or any activity this month (see isActiveResult). */
  results: DriverResult[];
}

/**
 * A driver belongs in a month's view when they share its costs or had any revenue, cost or ride.
 * A driver who left (cost split ended, no activity) therefore disappears from later months
 * while every earlier month keeps showing him.
 */
export const isActiveResult = (r: DriverResult) =>
  r.hasCostShare || r.revenue !== 0 || r.cost !== 0 || r.completedRides > 0 || r.cancelledRides > 0;

export function overviewMonth(monthKey: string, d: ProfData, apex: ApexLine[]): OverviewMonth {
  const c = computeMonth(monthKey, d.drivers, d.rides, d.receipts, d.costs, d.splits, [...d.external, ...apexByDriver(apex)]);
  const fradesRevenue = c.results.reduce((s, r) => s + r.fradesRevenue, 0);
  const uberRevenue = c.results.reduce((s, r) => s + r.uberRevenue, 0);
  const apexExternal = d.external.reduce((s, e) => s + externalForMonth(e, monthKey), 0);
  const apexByBrand: Record<string, number> = {};
  for (const l of apex) if (l.monthKey === monthKey) apexByBrand[l.brand] = (apexByBrand[l.brand] ?? 0) + l.amount;
  const apexManual = Object.values(apexByBrand).reduce((s, v) => s + v, 0);
  const taxiRevenue = fradesRevenue + uberRevenue;
  const apexRevenue = apexManual + apexExternal;
  const totalRevenue = taxiRevenue + apexRevenue;
  return {
    key: monthKey, fradesRevenue, uberRevenue, taxiRevenue, apexByBrand, apexManual, apexExternal, apexRevenue, totalRevenue,
    cost: c.totalCost, result: totalRevenue - c.totalCost, hasCosts: c.hasCosts,
    results: c.results.filter(isActiveResult),
  };
}

/** Sum of several months; driver rows are summed per driver and keep only drivers active in any of them. */
export function overviewRange(monthKeys: string[], d: ProfData, apex: ApexLine[]) {
  const months = monthKeys.map((k) => overviewMonth(k, d, apex));
  const sum = (f: (m: OverviewMonth) => number) => months.reduce((s, m) => s + f(m), 0);
  const byDriver = new Map<string, DriverResult>();
  for (const m of months) for (const r of m.results) {
    const p = byDriver.get(r.id);
    byDriver.set(r.id, p ? {
      ...p,
      revenue: p.revenue + r.revenue, fradesRevenue: p.fradesRevenue + r.fradesRevenue, uberRevenue: p.uberRevenue + r.uberRevenue,
      externalRevenue: p.externalRevenue + r.externalRevenue, cost: p.cost + r.cost, sharedCost: p.sharedCost + r.sharedCost,
      equalCost: p.equalCost + r.equalCost, carCost: p.carCost + r.carCost, variableCost: p.variableCost + r.variableCost, directCost: p.directCost + r.directCost,
      hasCostShare: p.hasCostShare || r.hasCostShare, result: p.result + r.result,
      completedRides: p.completedRides + r.completedRides, cancelledRides: p.cancelledRides + r.cancelledRides,
    } : { ...r });
  }
  const apexByBrand: Record<string, number> = {};
  for (const m of months) for (const [b, v] of Object.entries(m.apexByBrand)) apexByBrand[b] = (apexByBrand[b] ?? 0) + v;
  return {
    months,
    fradesRevenue: sum((m) => m.fradesRevenue), uberRevenue: sum((m) => m.uberRevenue), taxiRevenue: sum((m) => m.taxiRevenue),
    apexByBrand, apexManual: sum((m) => m.apexManual), apexExternal: sum((m) => m.apexExternal), apexRevenue: sum((m) => m.apexRevenue),
    totalRevenue: sum((m) => m.totalRevenue), cost: sum((m) => m.cost), result: sum((m) => m.result),
    monthsWithoutCosts: months.filter((m) => !m.hasCosts).map((m) => m.key),
    results: [...byDriver.values()].sort((a, b) => a.name.localeCompare(b.name)),
  };
}
