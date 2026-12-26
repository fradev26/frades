import { describe, expect, it } from "vitest";
import { ACTIVITIES, activityResults } from "./activities";
import { overviewRange, type ProfData } from "./companyOverview";
import { parseCostCsv } from "./costCsv";
import { computeMonth } from "./profitability";

const drivers = [{ id: "j", name: "Jasper", rating: 5 }, { id: "t", name: "Thomas", rating: 5 }];
const data: ProfData = {
  drivers,
  rides: [{ driver_id: "j", status: "completed", price: 212, monthKey: "2026-12" }],
  receipts: [{ driver_id: "j", monthKey: "2026-12", amount: 106 }],
  costs: [
    { monthKey: "2026-12", amount: 80, activity: "Taxi" },
    { monthKey: "2026-12", amount: 30, activity: "Detailing", driver_id: "t" },
    { monthKey: "2026-12", amount: 50, activity: null },
    { monthKey: "2026-12", amount: 5 },
    { monthKey: "2026-11", amount: 999, activity: "Taxi" },
  ],
  splits: [{ startKey: "2026-01", endKey: null, driverIds: ["j", "t"] }],
  external: [{ driver_id: "j", startKey: "2026-12", endKey: "2026-12", amount: 70 }],
};
const apex = [
  { monthKey: "2026-12", brand: "Detailing", amount: 400 },
  { monthKey: "2026-12", brand: "Privé vervoer", amount: 25 },
  { monthKey: "2026-12", brand: "Tracker", amount: 10 },
];

describe("activityResults", () => {
  const sel = overviewRange(["2026-12"], data, apex);
  const { rows, generalCost } = activityResults(sel, data.costs, ["2026-12"]);
  const row = (id: string) => rows.find((r) => r.activity.id === id)!;

  it("gives every activity its own revenue, costs and result", () => {
    expect(row("Taxi")).toMatchObject({ cost: 80 });
    expect(row("Taxi").revenue).toBeCloseTo(300);
    expect(row("Detailing").result).toBeCloseTo(370);
    expect(row("Privé vervoer").revenue).toBe(25);
    expect(row("Tracker").revenue).toBe(80);
    expect(row("Collection Care").result).toBe(0);
    expect(generalCost).toBe(55);
  });

  it("adds up to the company totals", () => {
    expect(rows.reduce((s, r) => s + r.revenue, 0)).toBeCloseTo(sel.totalRevenue);
    expect(rows.reduce((s, r) => s + r.result, 0) - generalCost).toBeCloseTo(sel.result);
  });

  it("does not change what each driver pays", () => {
    const share = (costs: ProfData["costs"]) => computeMonth("2026-12", drivers, data.rides, data.receipts, costs, data.splits).results.map((r) => r.cost);
    expect(share(data.costs)).toEqual(share(data.costs.map((c) => ({ ...c, activity: null }))));
  });
});

describe("CSV met activiteit", () => {
  it("reads the optional column and refuses an unknown activity", () => {
    const r = parseCostCsv("maand;categorie;omschrijving;bedrag;chauffeur;verdeling;activiteit\n2026-12;Overige;;10;;;prive vervoer\n2026-12;Overige;;10;;;Apex Tracker\n2026-12;Overige;;10;;;\n2026-12;Overige;;10;;;Verhuur", drivers);
    expect(r.rows.map((x) => x.activity)).toEqual(["Privé vervoer", "Tracker", null]);
    expect(r.errors).toHaveLength(1);
  });
  it("knows one BTW rate per activity: 6% for taxi, 21% for the rest", () => {
    expect(ACTIVITIES.map((a) => a.vatRate)).toEqual([0.06, 0.21, 0.21, 0.21, 0.21]);
  });
});
