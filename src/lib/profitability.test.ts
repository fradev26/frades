import { describe, it, expect } from "vitest";
import { computeMonth, exclVat } from "./profitability";

const drivers = [
  { id: "a", name: "A", rating: 5 },
  { id: "b", name: "B", rating: 4 },
  { id: "c", name: "C", rating: 4.5 },
];

describe("computeMonth", () => {
  it("verdeelt kosten gelijk en rekent resultaat excl. BTW", () => {
    const m = computeMonth(
      "2026-10",
      drivers,
      [
        { driver_id: "a", status: "completed", price: 106, monthKey: "2026-10", km: 10 },
        { driver_id: "a", status: "completed", price: 212, monthKey: "2026-10", km: 20 },
        { driver_id: "a", status: "cancelled", price: 50, monthKey: "2026-10", km: null },
        { driver_id: "b", status: "completed", price: 106, monthKey: "2026-09", km: 5 },
      ],
      [{ driver_id: "b", monthKey: "2026-10", amount: 53 }],
      [{ monthKey: "2026-10", amount: 300 }, { monthKey: "2026-09", amount: 999 }],
    );
    expect(m.totalCost).toBe(300);
    expect(m.costPerDriver).toBe(100);
    const a = m.results.find((r) => r.id === "a")!;
    expect(a.revenue).toBeCloseTo(300);
    expect(a.result).toBeCloseTo(200);
    expect(a.completedRides).toBe(2);
    expect(a.cancelledRides).toBe(1);
    expect(a.revenuePerKm).toBeCloseTo(10);
    const b = m.results.find((r) => r.id === "b")!;
    expect(b.revenue).toBeCloseTo(50);
    expect(b.breakEvenRevenue).toBeCloseTo(50);
    expect(b.breakEvenRides).toBeNull(); // geen Frades-ritten → geen gemiddelde ritprijs
    const c = m.results.find((r) => r.id === "c")!;
    expect(c.result).toBeCloseTo(-100);
    expect(m.hasCosts).toBe(true);
  });

  it("zonder kosten: hasCosts false en resultaat = opbrengst", () => {
    const m = computeMonth("2026-11", drivers, [], [], []);
    expect(m.hasCosts).toBe(false);
    expect(m.totalCost).toBe(0);
    expect(exclVat(106)).toBeCloseTo(100);
  });
});
