// Pure cost/revenue computations for the "Kost / Opbrengst" admin page.
// Revenue follows the Omzet page: completed ride price (incl. 6% BTW) by pickup_time in the
// operational month + UBER daily receipts; here converted to excl. BTW to compare with costs.
export const VAT_RATE = 0.06;
export const exclVat = (incl: number) => incl / (1 + VAT_RATE);

export interface ProfRide {
  driver_id: string | null;
  status: string;
  price: number | null;
  monthKey: string; // yyyy-MM (operational month)
}

export interface ProfReceipt { driver_id: string; monthKey: string; amount: number }
export interface ProfCost { monthKey: string; amount: number }
export interface ProfDriver { id: string; name: string; rating: number }
/** From start month (yyyy-MM) on, the month's costs are shared by these drivers. */
export interface ProfSplit { startKey: string; driverIds: string[] }

/** Drivers sharing the cost in a month: latest split period starting at or before it; none → all drivers. */
export function sharingDriverIds(monthKey: string, drivers: ProfDriver[], splits: ProfSplit[] = []): string[] {
  const s = [...splits].filter((p) => p.startKey <= monthKey).sort((a, b) => b.startKey.localeCompare(a.startKey))[0];
  const all = drivers.map((d) => d.id);
  return s ? s.driverIds.filter((id) => all.includes(id)) : all;
}

export interface DriverResult {
  id: string;
  name: string;
  rating: number;
  revenue: number; // excl. BTW
  fradesRevenue: number;
  uberRevenue: number;
  cost: number;
  result: number;
  completedRides: number;
  cancelledRides: number;
  revenuePerRide: number;
  breakEvenRevenue: number; // extra revenue needed (0 when profitable)
  breakEvenRides: number | null; // extra rides at his average ride price
}

export function computeMonth(
  monthKey: string,
  drivers: ProfDriver[],
  rides: ProfRide[],
  receipts: ProfReceipt[],
  costs: ProfCost[],
  splits: ProfSplit[] = [],
) {
  const totalCost = costs.filter((c) => c.monthKey === monthKey).reduce((s, c) => s + c.amount, 0);
  const sharing = sharingDriverIds(monthKey, drivers, splits);
  const n = sharing.length;
  const costPerDriver = n > 0 ? totalCost / n : 0;
  const results: DriverResult[] = drivers.map((d) => {
    const myCost = sharing.includes(d.id) ? costPerDriver : 0;
    const mine = rides.filter((r) => r.driver_id === d.id && r.monthKey === monthKey);
    const done = mine.filter((r) => r.status === "completed");
    const fradesRevenue = exclVat(done.reduce((s, r) => s + Number(r.price || 0), 0));
    const uberRevenue = exclVat(
      receipts.filter((r) => r.driver_id === d.id && r.monthKey === monthKey).reduce((s, r) => s + r.amount, 0),
    );
    const revenue = fradesRevenue + uberRevenue;
    const result = revenue - myCost;
    const revenuePerRide = done.length ? fradesRevenue / done.length : 0;
    const breakEvenRevenue = result < 0 ? -result : 0;
    return {
      id: d.id, name: d.name, rating: d.rating,
      revenue, fradesRevenue, uberRevenue, cost: myCost, result,
      completedRides: done.length,
      cancelledRides: mine.filter((r) => r.status === "cancelled").length,
      revenuePerRide,
      breakEvenRevenue,
      breakEvenRides: breakEvenRevenue === 0 ? 0 : revenuePerRide > 0 ? Math.ceil(breakEvenRevenue / revenuePerRide) : null,
    };
  });
  const totalRevenue = results.reduce((s, r) => s + r.revenue, 0);
  const net = totalRevenue - totalCost;
  return {
    totalCost, totalRevenue, net, costPerDriver, driverCount: n,
    margin: totalRevenue > 0 ? (net / totalRevenue) * 100 : 0,
    hasCosts: costs.some((c) => c.monthKey === monthKey),
    results,
  };
}

/** Sums computeMonth over several months (per driver and totals). */
export function computeRange(
  monthKeys: string[], drivers: ProfDriver[], rides: ProfRide[], receipts: ProfReceipt[], costs: ProfCost[], splits: ProfSplit[] = [],
) {
  const months = monthKeys.map((k) => ({ key: k, ...computeMonth(k, drivers, rides, receipts, costs, splits) }));
  const results: DriverResult[] = drivers.map((d) => {
    const rs = months.map((m) => m.results.find((r) => r.id === d.id)!);
    const sum = (f: (r: DriverResult) => number) => rs.reduce((s, r) => s + f(r), 0);
    const fradesRevenue = sum((r) => r.fradesRevenue), uberRevenue = sum((r) => r.uberRevenue), cost = sum((r) => r.cost);
    const completedRides = sum((r) => r.completedRides);
    const revenue = fradesRevenue + uberRevenue, result = revenue - cost;
    const revenuePerRide = completedRides ? fradesRevenue / completedRides : 0;
    const breakEvenRevenue = result < 0 ? -result : 0;
    return {
      id: d.id, name: d.name, rating: d.rating, revenue, fradesRevenue, uberRevenue, cost, result, completedRides,
      cancelledRides: sum((r) => r.cancelledRides), revenuePerRide, breakEvenRevenue,
      breakEvenRides: breakEvenRevenue === 0 ? 0 : revenuePerRide > 0 ? Math.ceil(breakEvenRevenue / revenuePerRide) : null,
    };
  });
  const totalCost = months.reduce((s, m) => s + m.totalCost, 0);
  const totalRevenue = results.reduce((s, r) => s + r.revenue, 0);
  const net = totalRevenue - totalCost;
  return {
    totalCost, totalRevenue, net, results,
    margin: totalRevenue > 0 ? (net / totalRevenue) * 100 : 0,
    monthsWithoutCosts: months.filter((m) => !m.hasCosts).map((m) => m.key),
    months: months.map((m) => ({ key: m.key, totalCost: m.totalCost, driverCount: m.driverCount, costPerDriver: m.costPerDriver })),
  };
}
