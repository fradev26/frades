import { describe, expect, it } from "vitest";
import { overviewMonth, overviewRange, type ProfData } from "./companyOverview";

const drivers = [{ id: "j", name: "Jasper", rating: 5 }, { id: "a", name: "Avry", rating: 5 }, { id: "t", name: "Thomas", rating: 5 }];
const data: ProfData = {
  drivers,
  rides: [
    { driver_id: "a", status: "completed", price: 106, monthKey: "2026-11" },
    { driver_id: "j", status: "completed", price: 212, monthKey: "2026-12" },
  ],
  receipts: [{ driver_id: "t", monthKey: "2026-11", amount: 53 }],
  costs: [{ monthKey: "2026-11", amount: 300 }, { monthKey: "2026-12", amount: 200 }],
  splits: [
    { startKey: "2026-04", endKey: "2026-11", driverIds: ["j", "a", "t"] },
    { startKey: "2026-12", endKey: null, driverIds: ["j", "t"] },
  ],
  external: [{ driver_id: "j", startKey: "2026-11", endKey: "2026-12", amount: 100 }],
};
const apex = [
  { monthKey: "2026-12", brand: "Detailing", amount: 400 },
  { monthKey: "2026-12", brand: "Collection Care", amount: 150 },
  { monthKey: "2026-12", brand: "Detailing", amount: 50 },
];

describe("overviewMonth", () => {
  it("splits taxi and APEX revenue and subtracts all costs", () => {
    const m = overviewMonth("2026-12", data, apex);
    expect(m.fradesRevenue).toBeCloseTo(200);
    expect(m.taxiRevenue).toBeCloseTo(200);
    expect(m.apexByBrand).toEqual({ Detailing: 450, "Collection Care": 150 });
    expect(m.apexExternal).toBeCloseTo(50);
    expect(m.apexRevenue).toBeCloseTo(650);
    expect(m.totalRevenue).toBeCloseTo(850);
    expect(m.result).toBeCloseTo(650);
  });

  it("credits a line to who realised it, without counting it twice for the company", () => {
    const lines = [{ monthKey: "2026-12", brand: "Detailing", amount: 400, driver_id: "t" }, { monthKey: "2026-12", brand: "Detailing", amount: 100 }];
    const m = overviewMonth("2026-12", data, lines), before = overviewMonth("2026-12", data, []);
    const revenue = (x: typeof m, id: string) => x.results.find((r) => r.id === id)!.revenue;
    expect(m.totalRevenue).toBeCloseTo(before.totalRevenue + 500);
    expect(m.apexExternal).toBeCloseTo(50);
    expect(revenue(m, "t")).toBeCloseTo(revenue(before, "t") + 400);
    expect(revenue(m, "j")).toBeCloseTo(revenue(before, "j"));
  });

  it("drops a driver who left once his split ended and he has no activity", () => {
    expect(overviewMonth("2026-12", data, apex).results.map((r) => r.id)).toEqual(["j", "t"]);
    expect(overviewMonth("2026-11", data, apex).results.map((r) => r.id)).toEqual(["j", "a", "t"]);
  });
});

describe("overviewRange", () => {
  it("sums months and keeps drivers active in any month", () => {
    const r = overviewRange(["2026-11", "2026-12"], data, apex);
    expect(r.cost).toBe(500);
    expect(r.taxiRevenue).toBeCloseTo(100 + 50 + 200);
    expect(r.apexExternal).toBeCloseTo(100);
    expect(r.results.map((x) => x.id)).toEqual(["a", "j", "t"]);
    expect(r.results.find((x) => x.id === "a")!.cost).toBeCloseTo(100);
  });
});
