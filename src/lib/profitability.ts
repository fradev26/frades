// Pure cost/revenue computations for the financial overview (AdminFinance).
// Revenue follows the Omzet page: completed ride price (incl. 6% BTW) by pickup_time in the
// operational month + UBER daily receipts; both converted to excl. BTW. External revenue
// (e.g. software sales) is entered excl. BTW and added as-is.
export const VAT_RATE = 0.06;
export const exclVat = (incl: number) => incl / (1 + VAT_RATE);

export interface ProfRide {
  driver_id: string | null;
  status: string;
  price: number | null;
  monthKey: string; // yyyy-MM (operational month)
}

export interface ProfReceipt { driver_id: string; monthKey: string; amount: number; hours_worked?: number | null; km?: number | null }
export type CostAllocation = "gelijk" | "km";
/** Kilometerverdeling start in november 2026; variabele wagenkosten daarvoor blijven standaard gelijk. */
export const KM_ALLOCATION_START = "2026-11";
export const defaultAllocation = (category: string, monthKey: string): CostAllocation =>
  monthKey.slice(0, 7) >= KM_ALLOCATION_START && ["brandstof/laden", "onderhoud"].includes(category.trim().toLowerCase()) ? "km" : "gelijk";
/** driver_id null/undefined = gedeelde kost (verdeelsleutel); ingevuld = directe kost voor die chauffeur. */
export interface ProfCost { monthKey: string; amount: number; driver_id?: string | null; allocation?: CostAllocation }
/** External revenue for a whole period (startKey..endKey incl.), spread evenly over its months. */
export interface ProfExternal { driver_id: string; startKey: string; endKey: string; amount: number }
const monthIndex = (k: string) => { const [y, m] = k.split("-").map(Number); return y * 12 + m - 1; };
export const periodMonths = (startKey: string, endKey: string) => Math.max(1, monthIndex(endKey) - monthIndex(startKey) + 1);
export const externalForMonth = (e: ProfExternal, monthKey: string) =>
  e.startKey <= monthKey && monthKey <= e.endKey ? e.amount / periodMonths(e.startKey, e.endKey) : 0;
export interface ProfDriver { id: string; name: string; rating: number }
/** From startKey through endKey (null = ongoing) the month's costs are shared by these drivers. */
export interface ProfSplit { startKey: string; endKey: string | null; driverIds: string[] }

export interface DriverResult {
  id: string;
  name: string;
  rating: number;
  revenue: number; // excl. BTW
  fradesRevenue: number;
  uberRevenue: number;
  externalRevenue: number;
  cost: number;
  sharedCost: number;
  equalCost: number;
  variableCost: number;
  directCost: number;
  hasCostShare: boolean;
  result: number;
  completedRides: number;
  cancelledRides: number;
  revenuePerRide: number;
  breakEvenRevenue: number; // extra revenue needed (0 when profitable)
  breakEvenRides: number | null; // extra rides at his average ride price
}

/** Drivers sharing the cost in a month. No matching period → all drivers, fallback = true. */
export function sharingDriverIds(monthKey: string, drivers: ProfDriver[], splits: ProfSplit[] = []) {
  const all = drivers.map((d) => d.id);
  const p = splits.find((s) => s.startKey <= monthKey && (s.endKey == null || monthKey <= s.endKey));
  return p ? { ids: p.driverIds.filter((id) => all.includes(id)), fallback: false } : { ids: all, fallback: true };
}

const breakEven = (result: number, revenuePerRide: number) => {
  const breakEvenRevenue = result < 0 ? -result : 0;
  return {
    breakEvenRevenue,
    breakEvenRides: breakEvenRevenue === 0 ? 0 : revenuePerRide > 0 ? Math.ceil(breakEvenRevenue / revenuePerRide) : null,
  };
};

/** Calendar-month receipt km; non-participants and unassigned km never enter the denominator. */
export function kmAllocation(monthKey: string, ids: string[], receipts: ProfReceipt[]) {
  const km = ids.map((id) => ({ id, km: receipts.filter((r) => r.driver_id === id && r.monthKey === monthKey).reduce((s, r) => s + Number(r.km ?? 0), 0) }));
  const totalKm = km.reduce((s, r) => s + r.km, 0);
  return { totalKm, fallback: totalKm <= 0, shares: km.map((r) => ({ ...r, share: totalKm > 0 ? r.km / totalKm : ids.length ? 1 / ids.length : 0 })) };
}
export const kmFallbackWarning = (monthKey: string) => {
  const names = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
  return `Geen kilometers geregistreerd in ${names[Number(monthKey.slice(5, 7)) - 1]} ${monthKey.slice(0, 4)} – gelijk verdeeld`;
};

export function computeMonth(
  monthKey: string,
  drivers: ProfDriver[],
  rides: ProfRide[],
  receipts: ProfReceipt[],
  costs: ProfCost[],
  splits: ProfSplit[] = [],
  external: ProfExternal[] = [],
) {
  const monthCosts = costs.filter((c) => c.monthKey === monthKey);
  const totalCost = monthCosts.reduce((s, c) => s + c.amount, 0);
  const sharedTotal = monthCosts.filter((c) => !c.driver_id).reduce((s, c) => s + c.amount, 0);
  const kmTotal = monthCosts.filter((c) => !c.driver_id && c.allocation === "km").reduce((s, c) => s + c.amount, 0);
  const equalTotal = sharedTotal - kmTotal;
  const sharing = sharingDriverIds(monthKey, drivers, splits);
  const km = kmAllocation(monthKey, sharing.ids, receipts);
  const n = sharing.ids.length;
  const costPerDriver = n > 0 ? equalTotal / n : 0;
  const results: DriverResult[] = drivers.map((d) => {
    const hasCostShare = sharing.ids.includes(d.id);
    const equalCost = hasCostShare ? costPerDriver : 0;
    const variableCost = kmTotal * (km.shares.find((s) => s.id === d.id)?.share ?? 0);
    const sharedCost = equalCost + variableCost;
    const directCost = monthCosts.filter((c) => c.driver_id === d.id).reduce((s, c) => s + c.amount, 0);
    const cost = sharedCost + directCost;
    const mine = rides.filter((r) => r.driver_id === d.id && r.monthKey === monthKey);
    const done = mine.filter((r) => r.status === "completed");
    const fradesRevenue = exclVat(done.reduce((s, r) => s + Number(r.price || 0), 0));
    const uberRevenue = exclVat(
      receipts.filter((r) => r.driver_id === d.id && r.monthKey === monthKey).reduce((s, r) => s + r.amount, 0),
    );
    const externalRevenue = external.filter((e) => e.driver_id === d.id).reduce((s, e) => s + externalForMonth(e, monthKey), 0);
    const revenue = fradesRevenue + uberRevenue + externalRevenue;
    const result = revenue - cost;
    const revenuePerRide = done.length ? fradesRevenue / done.length : 0;
    return {
      id: d.id, name: d.name, rating: d.rating,
      revenue, fradesRevenue, uberRevenue, externalRevenue, cost, sharedCost, equalCost, variableCost, directCost, hasCostShare, result,
      completedRides: done.length,
      cancelledRides: mine.filter((r) => r.status === "cancelled").length,
      revenuePerRide,
      ...breakEven(result, revenuePerRide),
    };
  });
  const totalRevenue = results.reduce((s, r) => s + r.revenue, 0);
  const net = totalRevenue - totalCost;
  return {
    totalCost, sharedTotal, equalTotal, kmTotal, km, kmWarning: km.fallback && monthCosts.some((c) => !c.driver_id && c.allocation === "km") ? kmFallbackWarning(monthKey) : null, directTotal: totalCost - sharedTotal, totalRevenue, net, costPerDriver, driverCount: n, splitFallback: sharing.fallback,
    margin: totalRevenue > 0 ? (net / totalRevenue) * 100 : 0,
    hasCosts: costs.some((c) => c.monthKey === monthKey),
    results,
  };
}

/** Sums computeMonth over several months (per driver and totals). */
export function computeRange(
  monthKeys: string[], drivers: ProfDriver[], rides: ProfRide[], receipts: ProfReceipt[], costs: ProfCost[],
  splits: ProfSplit[] = [], external: ProfExternal[] = [],
) {
  const months = monthKeys.map((k) => ({ key: k, ...computeMonth(k, drivers, rides, receipts, costs, splits, external) }));
  const results: DriverResult[] = drivers.map((d) => {
    const rs = months.flatMap((m) => m.results.filter((r) => r.id === d.id));
    const sum = (f: (r: DriverResult) => number) => rs.reduce((s, r) => s + f(r), 0);
    const fradesRevenue = sum((r) => r.fradesRevenue), uberRevenue = sum((r) => r.uberRevenue);
    const externalRevenue = sum((r) => r.externalRevenue), cost = sum((r) => r.cost);
    const sharedCost = sum((r) => r.sharedCost), directCost = sum((r) => r.directCost);
    const equalCost = sum((r) => r.equalCost), variableCost = sum((r) => r.variableCost);
    const completedRides = sum((r) => r.completedRides);
    const revenue = fradesRevenue + uberRevenue + externalRevenue, result = revenue - cost;
    const revenuePerRide = completedRides ? fradesRevenue / completedRides : 0;
    return {
      id: d.id, name: d.name, rating: d.rating, revenue, fradesRevenue, uberRevenue, externalRevenue, cost, sharedCost, equalCost, variableCost, directCost,
      hasCostShare: rs.some((r) => r.hasCostShare), result, completedRides,
      cancelledRides: sum((r) => r.cancelledRides), revenuePerRide, ...breakEven(result, revenuePerRide),
    };
  });
  const totalCost = months.reduce((s, m) => s + m.totalCost, 0);
  const totalRevenue = results.reduce((s, r) => s + r.revenue, 0);
  const net = totalRevenue - totalCost;
  return {
    totalCost, totalRevenue, net, results,
    margin: totalRevenue > 0 ? (net / totalRevenue) * 100 : 0,
    monthsWithoutCosts: months.filter((m) => !m.hasCosts).map((m) => m.key),
    monthsWithoutSplit: months.filter((m) => m.splitFallback).map((m) => m.key),
    kmWarnings: months.flatMap((m) => m.kmWarning ? [m.kmWarning] : []),
    months: months.map((m) => ({ key: m.key, totalCost: m.totalCost, sharedTotal: m.sharedTotal, equalTotal: m.equalTotal, kmTotal: m.kmTotal, km: m.km, directTotal: m.directTotal, driverCount: m.driverCount, costPerDriver: m.costPerDriver, splitFallback: m.splitFallback })),
  };
}
