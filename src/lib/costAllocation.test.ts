import { describe, expect, it } from "vitest";
import { computeMonth, computeRange, defaultAllocation, type ProfCost, type ProfReceipt } from "./profitability";
import { balanceMonthCost, monthResults, staleStart, type BalanceData } from "./driverBalance";
import { parseCostCsv } from "./costCsv";

const drivers = ["a", "b", "c"].map((id) => ({ id, name: id, rating: 5 }));
const splits = [{ startKey: "2026-04", endKey: null, driverIds: ["a", "b", "c"] }];
const costs: ProfCost[] = [{ monthKey: "2026-10", amount: 900, allocation: "uren" }, { monthKey: "2026-10", amount: 300, allocation: "gelijk" }, { monthKey: "2026-10", amount: 25, driver_id: "a", allocation: "uren" }];
const receipts = (hours: number[]): ProfReceipt[] => hours.map((hours_worked, i) => ({ driver_id: drivers[i].id, monthKey: "2026-10", amount: 0, hours_worked }));
const month = (hours: number[]) => computeMonth("2026-10", drivers, [], receipts(hours), costs, splits);

describe("kosten naar kalendermaanduren", () => {
  it("verdeelt naar uren van drie chauffeurs; direct blijft volledig eigen", () => {
    const m = month([100, 60, 40]);
    expect(m.results.map((r) => r.variableCost)).toEqual([450, 270, 180]);
    expect(m.results.map((r) => r.cost)).toEqual([575, 370, 280]);
    expect(m.results.reduce((s, r) => s + r.cost, 0)).toBe(1225);
    expect(computeRange(["2026-10"], drivers, [], receipts([100, 60, 40]), costs, splits).results[0].variableCost).toBe(450);
  });
  it("deelnemer met 0 uur krijgt geen variabele kosten", () => {
    expect(month([100, 0, 100]).results[1].variableCost).toBe(0);
    expect(month([100, 0, 100]).results[1].cost).toBe(100);
  });
  it("zonder uren gelijk verdeeld met waarschuwing", () => {
    const m = month([0, 0, 0]);
    expect(m.results.map((r) => r.variableCost)).toEqual([300, 300, 300]);
    expect(m.hoursWarning).toBe("Geen uren geregistreerd in oktober 2026 – gelijk verdeeld");
  });
  it("uren van niet-deelnemers tellen niet mee", () => {
    const m = computeMonth("2026-10", drivers, [], receipts([100, 100, 800]), costs, [{ ...splits[0], driverIds: ["a", "b"] }]);
    expect(m.results.map((r) => r.variableCost)).toEqual([450, 450, 0]);
  });
  it("uren buiten de kalendermaand tellen niet mee", () => {
    const m = computeMonth("2026-10", drivers, [], [...receipts([100, 100, 0]), { driver_id: "c", monthKey: "2026-09", amount: 0, hours_worked: 500 }], costs, splits);
    expect(m.results[2].variableCost).toBe(0);
  });
  it("latere uren herverdelen zonder het startsaldo te wijzigen", () => {
    const initial = month([0, 0, 0]).results[0];
    const updated = month([100, 0, 0]).results[0];
    const data: BalanceData = { driver_id: "a", name: "a", months: [{ month: "2026-10", shared: initial.sharedCost, direct: 25, external: 0 }], days: [], settings: null, entries: [{ id: "start", month: "2026-10", type: "startsaldo", amount: -initial.cost, note: null, created_at: "2026-10-29", revoked_at: null, revoke_reason: null }] };
    expect(staleStart(data)).toBeNull();
    data.months[0].shared = updated.sharedCost;
    expect(staleStart(data)?.current).toBe(-1025);
    expect(data.entries[0].amount).toBe(-425);
  });
  it("saldo gebruikt eigen gelijke en urencomponent zonder dubbeltelling", () => {
    const m = { month: "2026-10", shared: 999, shared_equal: 100, shared_hours: 450, direct: 25, external: 0 };
    expect(balanceMonthCost(m)).toBe(575);
    expect(monthResults({ driver_id: "a", name: "a", months: [m], days: [], entries: [], settings: null })[0].cost).toBe(575);
  });
});

describe("CSV verdeling", () => {
  it("vijf kolommen blijven werken met categoriedefault", () => {
    const r = parseCostCsv("maand;categorie;omschrijving;bedrag;chauffeur\n2026-10;Brandstof/laden;;100;\n2026-10;Onderhoud;;50;\n2026-10;Verzekering;;25;", drivers);
    expect(r.errors).toEqual([]);
    expect(r.rows.map((x) => x.allocation)).toEqual(["uren", "uren", "gelijk"]);
    expect(defaultAllocation("Onderhoud")).toBe("uren");
  });
  it("zesde kolom overschrijft categoriedefault; directe kosten blijven direct", () => {
    const r = parseCostCsv("maand;categorie;omschrijving;bedrag;chauffeur;verdeling\n2026-10;Onderhoud;;100;;gelijk\n2026-10;Overige;;50;;uren\n2026-10;Onderhoud;;25;a;uren", drivers);
    expect(r.errors).toEqual([]);
    expect(r.rows.map((x) => x.allocation)).toEqual(["gelijk", "uren", "gelijk"]);
    expect(r.rows[2].driver_id).toBe("a");
  });
  it("weigert ongeldige verdeling", () => {
    expect(parseCostCsv("2026-10;Onderhoud;;10;;anders", drivers).errors).toHaveLength(1);
  });
});