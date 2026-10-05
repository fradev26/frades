import { describe, it, expect } from "vitest";
import { computeMonth, computeRange, exclVat } from "./profitability";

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
        { driver_id: "a", status: "completed", price: 106, monthKey: "2026-10" },
        { driver_id: "a", status: "completed", price: 212, monthKey: "2026-10" },
        { driver_id: "a", status: "cancelled", price: 50, monthKey: "2026-10" },
        { driver_id: "b", status: "completed", price: 106, monthKey: "2026-09" },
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

  it("verdeelt kosten enkel over de chauffeurs van de periode", () => {
    const splits = [{ startKey: "2026-01", driverIds: ["a", "b"] }, { startKey: "2026-04", driverIds: ["a", "b", "c"] }];
    const costs = [{ monthKey: "2026-03", amount: 200 }, { monthKey: "2026-04", amount: 300 }];
    const mar = computeMonth("2026-03", drivers, [], [], costs, splits);
    expect(mar.driverCount).toBe(2);
    expect(mar.results.find((r) => r.id === "c")!.cost).toBe(0);
    const range = computeRange(["2026-03", "2026-04"], drivers, [], [], costs, splits);
    expect(range.totalCost).toBe(500);
    expect(range.results.find((r) => r.id === "a")!.cost).toBeCloseTo(200);
    expect(range.results.find((r) => r.id === "c")!.cost).toBeCloseTo(100);
  });
});
