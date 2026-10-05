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

  it("deelt door 2 of 3 volgens de verdeelperiode", () => {
    const splits = [
      { startKey: "2025-08", endKey: "2026-03", driverIds: ["a", "b"] },
      { startKey: "2026-04", endKey: null, driverIds: ["a", "b", "c"] },
    ];
    const costs = [{ monthKey: "2026-03", amount: 200 }, { monthKey: "2026-04", amount: 300 }];
    const mar = computeMonth("2026-03", drivers, [], [], costs, splits);
    expect(mar.driverCount).toBe(2);
    const c = mar.results.find((r) => r.id === "c")!;
    expect(c.cost).toBe(0);
    expect(c.hasCostShare).toBe(false);
    const range = computeRange(["2026-03", "2026-04"], drivers, [], [], costs, splits);
    expect(range.totalCost).toBe(500);
    expect(range.results.find((r) => r.id === "a")!.cost).toBeCloseTo(200);
    expect(range.results.find((r) => r.id === "c")!.cost).toBeCloseTo(100);
    expect(range.monthsWithoutSplit).toEqual([]);
  });

  it("maand zonder verdeelperiode valt terug op alle chauffeurs", () => {
    const splits = [{ startKey: "2026-04", endKey: null, driverIds: ["a", "b"] }];
    const m = computeMonth("2026-01", drivers, [], [], [{ monthKey: "2026-01", amount: 300 }], splits);
    expect(m.splitFallback).toBe(true);
    expect(m.costPerDriver).toBe(100);
  });

  it("telt externe omzet excl. BTW mee, zonder Uber dubbel te tellen", () => {
    const rides = [{ driver_id: "a", status: "completed", price: 106, monthKey: "2026-05" }];
    const receipts = [{ driver_id: "a", monthKey: "2026-05", amount: 53 }];
    const ext = [{ driver_id: "a", startKey: "2026-05", endKey: "2026-05", amount: 500 }, { driver_id: "a", startKey: "2026-06", endKey: "2026-06", amount: 100 }];
    const m = computeMonth("2026-05", drivers, rides, receipts, [], [], ext);
    const a = m.results.find((r) => r.id === "a")!;
    expect(a.externalRevenue).toBe(500);
    expect(a.uberRevenue).toBeCloseTo(50);
    expect(a.revenue).toBeCloseTo(650);
    expect(a.revenuePerRide).toBeCloseTo(100);
    const r = computeRange(["2026-05", "2026-06"], drivers, rides, receipts, [], [], ext);
    expect(r.results.find((x) => x.id === "a")!.revenue).toBeCloseTo(750);
  });

  it("verdeelt externe omzet van een periode gelijk over de maanden", () => {
    const ext = [{ driver_id: "a", startKey: "2026-01", endKey: "2026-04", amount: 400 }];
    expect(computeMonth("2026-02", drivers, [], [], [], [], ext).results[0].externalRevenue).toBeCloseTo(100);
    expect(computeMonth("2026-05", drivers, [], [], [], [], ext).results[0].externalRevenue).toBe(0);
    const r = computeRange(["2026-03", "2026-04", "2026-05"], drivers, [], [], [], [], ext);
    expect(r.results[0].externalRevenue).toBeCloseTo(200);
  });
});
