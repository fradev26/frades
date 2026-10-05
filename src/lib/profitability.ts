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
  km: number | null;
}
export interface ProfReceipt { driver_id: string; monthKey: string; amount: number }
export interface ProfCost { monthKey: string; amount: number }
export interface ProfDriver { id: string; name: string; rating: number }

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
  km: number;
  revenuePerRide: number;
  revenuePerKm: number;
  breakEvenRevenue: number; // extra revenue needed (0 when profitable)
  breakEvenRides: number | null; // extra rides at his average ride price
}

export function computeMonth(
  monthKey: string,
  drivers: ProfDriver[],
  rides: ProfRide[],
  receipts: ProfReceipt[],
  costs: ProfCost[],
) {
  const totalCost = costs.filter((c) => c.monthKey === monthKey).reduce((s, c) => s + c.amount, 0);
  const n = drivers.length;
  const costPerDriver = n > 0 ? totalCost / n : 0;
  const results: DriverResult[] = drivers.map((d) => {
    const mine = rides.filter((r) => r.driver_id === d.id && r.monthKey === monthKey);
    const done = mine.filter((r) => r.status === "completed");
    const fradesRevenue = exclVat(done.reduce((s, r) => s + Number(r.price || 0), 0));
    const uberRevenue = exclVat(
      receipts.filter((r) => r.driver_id === d.id && r.monthKey === monthKey).reduce((s, r) => s + r.amount, 0),
    );
    const revenue = fradesRevenue + uberRevenue;
    const km = done.reduce((s, r) => s + Number(r.km || 0), 0);
    const result = revenue - costPerDriver;
    const revenuePerRide = done.length ? fradesRevenue / done.length : 0;
    const breakEvenRevenue = result < 0 ? -result : 0;
    return {
      id: d.id, name: d.name, rating: d.rating,
      revenue, fradesRevenue, uberRevenue, cost: costPerDriver, result,
      completedRides: done.length,
      cancelledRides: mine.filter((r) => r.status === "cancelled").length,
      km,
      revenuePerRide,
      revenuePerKm: km > 0 ? fradesRevenue / km : 0,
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
