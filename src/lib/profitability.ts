// Pure cost/revenue computations for the financial overview (AdminFinance).
// Revenue = completed ride price (incl. 6% BTW) by pickup_time in the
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
/** gelijk = alle deelnemers; wagen = deelnemers die die maand gereden hebben, plus wie altijd meebetaalt, naar gewerkte uren; km = naar gereden kilometers; uren = naar gewerkte uren (maanden met onvolledige km). */
export type CostAllocation = "gelijk" | "km" | "wagen" | "uren";
/** Kilometerverdeling start in november 2026; variabele wagenkosten daarvoor blijven standaard gelijk. */
export const KM_ALLOCATION_START = "2026-11";
/** Wie niet reed, draagt vanaf december 2026 geen vaste wagenkosten; brandstof en onderhoud volgen vanaf dan de uren. */
export const CAR_ALLOCATION_START = "2026-12";
export const defaultAllocation = (category: string, monthKey: string, description = ""): CostAllocation => {
  const c = category.trim().toLowerCase(), month = monthKey.slice(0, 7);
  if (month >= KM_ALLOCATION_START && ["brandstof/laden", "onderhoud"].includes(c)) return month >= CAR_ALLOCATION_START ? "uren" : "km";
  if (month >= CAR_ALLOCATION_START && (c === "leasing/afbetaling wagen" || (c === "verzekering" && /auto|pech|wagen/i.test(description)))) return "wagen";
  return "gelijk";
};
/** driver_id null/undefined = gedeelde kost (verdeelsleutel); ingevuld = directe kost voor die chauffeur. */
/** activity: voor welke activiteit de kost is (activities.ts); leeg = algemeen. Verandert niets aan de verdeling over chauffeurs. */
export interface ProfCost { monthKey: string; amount: number; driver_id?: string | null; allocation?: CostAllocation; activity?: string | null }
/** External revenue for a whole period (startKey..endKey incl.), spread evenly over its months. */
export interface ProfExternal { driver_id: string; startKey: string; endKey: string; amount: number }
const monthIndex = (k: string) => { const [y, m] = k.split("-").map(Number); return y * 12 + m - 1; };
export const periodMonths = (startKey: string, endKey: string) => Math.max(1, monthIndex(endKey) - monthIndex(startKey) + 1);
export const externalForMonth = (e: ProfExternal, monthKey: string) =>
  e.startKey <= monthKey && monthKey <= e.endKey ? e.amount / periodMonths(e.startKey, e.endKey) : 0;
export interface ProfDriver { id: string; name: string; rating: number }
/** From startKey through endKey (null = ongoing) the month's costs are shared by these drivers. */
/** carBaseId pays the unavoidable car costs along in every month, also without rides. */
export interface ProfSplit { startKey: string; endKey: string | null; driverIds: string[]; carBaseId?: string | null }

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
  /** Vaste wagenkosten, naar uren gedeeld door wie gereden heeft. */
  carCost: number;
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
  if (!p) return { ids: all, fallback: true, carBaseId: null };
  const ids = p.driverIds.filter((id) => all.includes(id));
  return { ids, fallback: false, carBaseId: ids.find((id) => id === p.carBaseId) ?? null };
}

const breakEven = (result: number, revenuePerRide: number) => {
  const breakEvenRevenue = result < 0 ? -result : 0;
  return {
    breakEvenRevenue,
    breakEvenRides: breakEvenRevenue === 0 ? 0 : revenuePerRide > 0 ? Math.ceil(breakEvenRevenue / revenuePerRide) : null,
  };
};

/**
 * Who pays the car costs of a month. Drove = km, a daily receipt or a completed ride.
 * fixed (lease, insurance): who drove, plus baseId in any case. variable (fuel without recorded km): who drove, otherwise baseId.
 * Without anyone left, all participants pay.
 */
export function carCostDriverIds(monthKey: string, ids: string[], rides: ProfRide[], receipts: ProfReceipt[], baseId: string | null = null) {
  const drove = ids.filter((id) =>
    receipts.some((r) => r.driver_id === id && r.monthKey === monthKey && (r.amount > 0 || Number(r.km ?? 0) > 0)) ||
    rides.some((r) => r.driver_id === id && r.monthKey === monthKey && r.status === "completed"));
  const fixed = ids.filter((id) => drove.includes(id) || id === baseId);
  return {
    fixed: fixed.length ? fixed : ids,
    variable: drove.length ? drove : baseId ? [baseId] : ids,
  };
}

/** Fixed car costs by the hours on the daily receipts. Equal when someone who pays along has no hours, because then the hours say nothing about his share. */
export function carCostShares(monthKey: string, carIds: string[], receipts: ProfReceipt[]) {
  const hours = carIds.map((id) => receipts.filter((r) => r.driver_id === id && r.monthKey === monthKey).reduce((s, r) => s + Number(r.hours_worked ?? 0), 0));
  const total = hours.reduce((s, h) => s + h, 0), byHours = hours.every((h) => h > 0);
  return carIds.map((id, i) => ({ id, share: byHours ? hours[i] / total : 1 / carIds.length }));
}

/** Without any km, variable costs are shared by fallbackIds. Calendar-month receipt km; non-participants and unassigned km never enter the denominator. */
export function kmAllocation(monthKey: string, ids: string[], receipts: ProfReceipt[], fallbackIds: string[] = ids) {
  const km = ids.map((id) => ({ id, km: receipts.filter((r) => r.driver_id === id && r.monthKey === monthKey).reduce((s, r) => s + Number(r.km ?? 0), 0) }));
  const totalKm = km.reduce((s, r) => s + r.km, 0);
  return { totalKm, fallback: totalKm <= 0, shares: km.map((r) => ({ ...r, share: totalKm > 0 ? r.km / totalKm : fallbackIds.includes(r.id) ? 1 / fallbackIds.length : 0 })) };
}
/** Same as kmAllocation, by the hours on the daily receipts. For months where the km are incomplete. */
export function hoursAllocation(monthKey: string, ids: string[], receipts: ProfReceipt[], fallbackIds: string[] = ids) {
  const { totalKm, fallback, shares } = kmAllocation(monthKey, ids, receipts.map((r) => ({ ...r, km: r.hours_worked })), fallbackIds);
  return { totalHours: totalKm, fallback, shares: shares.map((s) => ({ id: s.id, hours: s.km, share: s.share })) };
}
export const kmFallbackWarning = (monthKey: string) => {
  const names = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
  return `Geen kilometers geregistreerd in ${names[Number(monthKey.slice(5, 7)) - 1]} ${monthKey.slice(0, 4)} – gelijk verdeeld over wie gereden heeft`;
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
  const carTotal = monthCosts.filter((c) => !c.driver_id && c.allocation === "wagen").reduce((s, c) => s + c.amount, 0);
  const hoursTotal = monthCosts.filter((c) => !c.driver_id && c.allocation === "uren").reduce((s, c) => s + c.amount, 0);
  const equalTotal = sharedTotal - kmTotal - hoursTotal - carTotal;
  const sharing = sharingDriverIds(monthKey, drivers, splits);
  const { fixed: carIds, variable: variableIds } = carCostDriverIds(monthKey, sharing.ids, rides, receipts, sharing.carBaseId);
  const carShares = carCostShares(monthKey, carIds, receipts);
  const km = kmAllocation(monthKey, sharing.ids, receipts, variableIds);
  const hours = hoursAllocation(monthKey, sharing.ids, receipts, variableIds);
  const n = sharing.ids.length;
  const costPerDriver = n > 0 ? equalTotal / n : 0;
  const results: DriverResult[] = drivers.map((d) => {
    const hasCostShare = sharing.ids.includes(d.id);
    const equalCost = hasCostShare ? costPerDriver : 0;
    const variableCost = kmTotal * (km.shares.find((s) => s.id === d.id)?.share ?? 0) + hoursTotal * (hours.shares.find((s) => s.id === d.id)?.share ?? 0);
    const carCost = carTotal * (carShares.find((s) => s.id === d.id)?.share ?? 0);
    const sharedCost = equalCost + carCost + variableCost;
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
      revenue, fradesRevenue, uberRevenue, externalRevenue, cost, sharedCost, equalCost, carCost, variableCost, directCost, hasCostShare, result,
      completedRides: done.length,
      cancelledRides: mine.filter((r) => r.status === "cancelled").length,
      revenuePerRide,
      ...breakEven(result, revenuePerRide),
    };
  });
  const totalRevenue = results.reduce((s, r) => s + r.revenue, 0);
  const net = totalRevenue - totalCost;
  return {
    totalCost, sharedTotal, equalTotal, carTotal, carIds, kmTotal, km, kmWarning: km.fallback && monthCosts.some((c) => !c.driver_id && c.allocation === "km") ? kmFallbackWarning(monthKey) : null, directTotal: totalCost - sharedTotal, totalRevenue, net, costPerDriver, driverCount: n, splitFallback: sharing.fallback,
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
    const equalCost = sum((r) => r.equalCost), carCost = sum((r) => r.carCost), variableCost = sum((r) => r.variableCost);
    const completedRides = sum((r) => r.completedRides);
    const revenue = fradesRevenue + uberRevenue + externalRevenue, result = revenue - cost;
    const revenuePerRide = completedRides ? fradesRevenue / completedRides : 0;
    return {
      id: d.id, name: d.name, rating: d.rating, revenue, fradesRevenue, uberRevenue, externalRevenue, cost, sharedCost, equalCost, carCost, variableCost, directCost,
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
    months: months.map((m) => ({ key: m.key, totalCost: m.totalCost, sharedTotal: m.sharedTotal, equalTotal: m.equalTotal, carTotal: m.carTotal, carIds: m.carIds, kmTotal: m.kmTotal, km: m.km, directTotal: m.directTotal, driverCount: m.driverCount, costPerDriver: m.costPerDriver, splitFallback: m.splitFallback })),
  };
}
