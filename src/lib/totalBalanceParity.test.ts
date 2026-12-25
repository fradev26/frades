import { describe, expect, it } from "vitest";
import { computeMonth, computeRange, type ProfCost, type ProfReceipt, type ProfRide, type ProfSplit } from "./profitability";
import { computeBalance, cumulativeResult, reconcile, periodBalance, type BalanceData } from "./driverBalance";

const drivers = [{ id: "a", name: "A", rating: 0 }, { id: "j", name: "J", rating: 0 }, { id: "t", name: "T", rating: 0 }];
const splits: ProfSplit[] = [{ startKey: "2026-08", endKey: null, driverIds: ["a", "j", "t"] }];
const costs: ProfCost[] = [
  { monthKey: "2026-08", amount: 900, allocation: "gelijk" }, { monthKey: "2026-08", amount: 300, allocation: "km" },
  { monthKey: "2026-09", amount: 600, allocation: "gelijk" }, { monthKey: "2026-09", amount: 500, allocation: "km" },
  { monthKey: "2026-10", amount: 300, allocation: "gelijk" }, { monthKey: "2026-10", amount: 140.89, allocation: "km" },
  { monthKey: "2026-10", amount: 1812.88, driver_id: "j", allocation: "gelijk" }, { monthKey: "2026-10", amount: 1812.88, driver_id: "t", allocation: "gelijk" },
];
const receipts: ProfReceipt[] = [
  { driver_id: "a", monthKey: "2026-08", amount: 1060, hours_worked: 40, km: 400 }, { driver_id: "j", monthKey: "2026-08", amount: 530, hours_worked: 10, km: 100 },
  { driver_id: "a", monthKey: "2026-09", amount: 2120, hours_worked: 60, km: 600 }, { driver_id: "t", monthKey: "2026-09", amount: 1590, hours_worked: 30, km: 300 },
  { driver_id: "a", monthKey: "2026-10", amount: 3180, hours_worked: 104.7, km: 1047 }, { driver_id: "j", monthKey: "2026-10", amount: 1060, hours_worked: 36.2, km: 362 }, { driver_id: "t", monthKey: "2026-10", amount: 2650, hours_worked: 79.4, km: 794 },
];
const rides: ProfRide[] = [{ driver_id: "j", status: "completed", price: 106, monthKey: "2026-09" }];
const keys = ["2026-08", "2026-09", "2026-10"];

const balanceData = (id: string, startAmount: (d: BalanceData) => number): BalanceData => {
  const months = keys.map((k) => { const r = computeMonth(k, drivers, rides, receipts, costs, splits).results.find((x) => x.id === id)!; return { month: k, shared: r.sharedCost, shared_equal: r.equalCost, shared_km: r.variableCost, direct: r.directCost, external: 0 }; });
  const days = [
    ...receipts.filter((r) => r.driver_id === id).map((r) => ({ date: `${r.monthKey}-15`, rides: 0, receipts: r.amount, hours: r.hours_worked ?? null })),
    ...rides.filter((r) => r.driver_id === id).map((r) => ({ date: `${r.monthKey}-20`, rides: Number(r.price), receipts: 0, hours: null })),
  ];
  const d: BalanceData = { driver_id: id, name: id, months, days, entries: [], settings: null };
  d.entries = [{ id: "s", month: "2026-09", type: "startsaldo", amount: Math.round(startAmount(d) * 100) / 100, note: null, created_at: "", revoked_at: null, revoke_reason: null }];
  return d;
};

describe("Totaal ↔ openstaand saldo", () => {
  const total = computeRange(keys, drivers, rides, receipts, costs, splits);
  for (const d of drivers) {
    it(`gelijk voor ${d.name} met actueel startsaldo en 'km'-kosten`, () => {
      const data = balanceData(d.id, (x) => cumulativeResult(x, "2026-09"));
      const t = total.results.find((r) => r.id === d.id)!.result;
      expect(computeBalance(data, "2026-10").balance).toBeCloseTo(t, 2);
      expect(reconcile(t, data, "2026-10")!.unexplained).toBe(0);
    });
  }
  it("balans per werknemer volgt de periode en is over alle maanden het openstaand saldo", () => {
    for (const d of drivers) {
      const data = balanceData(d.id, (x) => cumulativeResult(x, "2026-09"));
      data.entries.push({ id: "c", month: "2026-10", type: "correctie", amount: 20, note: null, created_at: "", revoked_at: null, revoke_reason: null });
      expect(periodBalance(data, "2026-08", "2026-10").balance).toBeCloseTo(computeBalance(data, "2026-10").balance, 2);
      const sept = computeMonth("2026-09", drivers, rides, receipts, costs, splits).results.find((r) => r.id === d.id)!;
      const b = periodBalance(data, "2026-09", "2026-09");
      expect(b.balance).toBeCloseTo(sept.result, 8);
      expect(b.revenue).toBeCloseTo(sept.revenue, 8);
      expect(b.moves).toBe(0);
    }
  });
  it("gelijke verdeling van 'km'-lijnen geeft een ander resultaat (de productiefout)", () => {
    const eq = computeRange(keys, drivers, rides, receipts, costs.map((c) => ({ ...c, allocation: "gelijk" })), splits);
    expect(eq.results[0].result).not.toBeCloseTo(total.results[0].result, 0);
  });
  it("afstemming splitst verouderd startsaldo en correcties uit", () => {
    const data = balanceData("a", (x) => cumulativeResult(x, "2026-09") - 50);
    data.entries.push({ id: "c", month: "2026-10", type: "terugbetaling", amount: 20, note: null, created_at: "", revoked_at: null, revoke_reason: null });
    const t = total.results.find((r) => r.id === "a")!.result;
    const r = reconcile(t, data, "2026-10")!;
    expect(r.stale).toBeCloseTo(-50, 2);
    expect(r.moves).toBe(20);
    expect(r.unexplained).toBe(0);
  });
});
