import { describe, expect, it } from "vitest";
import { carCostDriverIds, computeMonth, computeRange, defaultAllocation, type ProfCost, type ProfReceipt } from "./profitability";
import { balanceMonthCost, monthResults, staleStart, type BalanceData } from "./driverBalance";
import { parseCostCsv } from "./costCsv";
import { checkOdometer, continuityGaps, kmRequired } from "./odometer";

const drivers = ["a", "b", "c"].map((id) => ({ id, name: id, rating: 5 }));
const splits = [{ startKey: "2026-04", endKey: null, driverIds: ["a", "b", "c"] }];
const costs: ProfCost[] = [{ monthKey: "2026-11", amount: 900, allocation: "km" }, { monthKey: "2026-11", amount: 300, allocation: "gelijk" }, { monthKey: "2026-11", amount: 25, driver_id: "a", allocation: "gelijk" }];
const receipts = (km: number[]): ProfReceipt[] => km.map((k, i) => ({ driver_id: drivers[i].id, monthKey: "2026-11", amount: 0, hours_worked: 50, km: k }));
const month = (km: number[]) => computeMonth("2026-11", drivers, [], receipts(km), costs, splits);

describe("kosten naar gereden kilometers", () => {
  it("verdeelt naar km van drie chauffeurs; direct blijft volledig eigen", () => {
    const m = month([1000, 600, 400]);
    expect(m.results.map((r) => r.variableCost)).toEqual([450, 270, 180]);
    expect(m.results.map((r) => r.cost)).toEqual([575, 370, 280]);
    expect(computeRange(["2026-11"], drivers, [], receipts([1000, 600, 400]), costs, splits).results[0].variableCost).toBe(450);
  });
  it("deelnemer met 0 km krijgt geen variabele kosten", () => {
    expect(month([100, 0, 100]).results[1].variableCost).toBe(0);
    expect(month([100, 0, 100]).results[1].cost).toBe(100);
  });
  it("zonder km gelijk verdeeld met waarschuwing", () => {
    const m = month([0, 0, 0]);
    expect(m.results.map((r) => r.variableCost)).toEqual([300, 300, 300]);
    expect(m.kmWarning).toBe("Geen kilometers geregistreerd in november 2026 – gelijk verdeeld over wie gereden heeft");
  });
  it("km van niet-deelnemers tellen niet mee", () => {
    const m = computeMonth("2026-11", drivers, [], receipts([100, 100, 800]), costs, [{ ...splits[0], driverIds: ["a", "b"] }]);
    expect(m.results.map((r) => r.variableCost)).toEqual([450, 450, 0]);
  });
  it("uren hebben geen invloed meer op de verdeling", () => {
    const r = receipts([100, 100, 100]).map((x, i) => ({ ...x, hours_worked: [10, 90, 200][i] }));
    expect(computeMonth("2026-11", drivers, [], r, costs, splits).results.map((x) => x.variableCost)).toEqual([300, 300, 300]);
  });
  it("latere km herverdelen zonder het startsaldo te wijzigen", () => {
    const initial = month([0, 0, 0]).results[0];
    const updated = month([100, 0, 0]).results[0];
    const data: BalanceData = { driver_id: "a", name: "a", months: [{ month: "2026-11", shared: initial.sharedCost, direct: 25, external: 0 }], days: [], settings: null, entries: [{ id: "start", month: "2026-11", type: "startsaldo", amount: -initial.cost, note: null, created_at: "2026-11-29", revoked_at: null, revoke_reason: null }] };
    expect(staleStart(data)).toBeNull();
    data.months[0].shared = updated.sharedCost;
    expect(staleStart(data)?.current).toBe(-1025);
  });
  it("saldo gebruikt eigen gelijke en km-component zonder dubbeltelling", () => {
    const m = { month: "2026-11", shared: 999, shared_equal: 100, shared_km: 450, direct: 25, external: 0 };
    expect(balanceMonthCost(m)).toBe(575);
    expect(monthResults({ driver_id: "a", name: "a", months: [m], days: [], entries: [], settings: null })[0].cost).toBe(575);
  });
});

describe("kilometerstanden", () => {
  it("gereden km = einde − begin; einde < begin geweigerd", () => {
    expect(checkOdometer(1000, 1250, "2026-11-02").km).toBe(250);
    expect(checkOdometer(1250, 1000, "2026-11-02").error).toBe("Kilometerstand einde moet groter zijn dan begin");
    expect(checkOdometer(1000, 1000, "2026-11-02").error).not.toBeNull();
  });
  it("waarschuwt boven 1.000 km per dag", () => {
    expect(checkOdometer(0, 1001, "2026-11-02").warning).not.toBeNull();
    expect(checkOdometer(0, 1000, "2026-11-02").warning).toBeNull();
  });
  it("leeg is altijd geldig, ook vanaf 1 november 2026", () => {
    expect(kmRequired("2026-10-31")).toBe(false);
    expect(checkOdometer(null, null, "2026-10-31").error).toBeNull();
    expect(checkOdometer(null, null, "2026-11-01").error).toBeNull();
    expect(checkOdometer(null, null, "2026-11-02", true).error).toBeNull();
  });
  it("enkel begin of enkel einde ingevuld geeft de bestaande melding", () => {
    expect(checkOdometer(1000, null, "2026-11-02").error).toBe("Vul zowel de kilometerstand begin als einde in");
    expect(checkOdometer(null, 1250, "2026-11-02").error).toBe("Vul zowel de kilometerstand begin als einde in");
  });
  it("continuïteitsgat per wagen geeft niet-toegewezen km", () => {
    const r = (id: string, driver_id: string, date: string, s: number, e: number, vehicle_id = "v1") => ({ id, driver_id, date, vehicle_id, odometer_start: s, odometer_end: e });
    const gaps = continuityGaps([r("1", "a", "2026-11-01", 1000, 1200), r("2", "b", "2026-11-02", 1230, 1400), r("3", "c", "2026-11-03", 1400, 1500), r("4", "a", "2026-11-02", 5000, 5100, "v2")]);
    expect(gaps).toHaveLength(1);
    expect(gaps[0].km).toBe(30);
    expect([gaps[0].from.driver_id, gaps[0].to.driver_id]).toEqual(["a", "b"]);
  });
  it("niet-toegewezen km tellen niet mee in de verdeling", () => {
    // Gat van 30 km behoort tot niemand: enkel de km uit de dagontvangsten verdelen.
    expect(month([200, 170, 0]).results.map((x) => Math.round(x.variableCost * 100) / 100)).toEqual([486.49, 413.51, 0]);
  });
});

describe("CSV verdeling", () => {
  it("vijf kolommen blijven werken met categoriedefault (km pas vanaf november 2026)", () => {
    const r = parseCostCsv("maand;categorie;omschrijving;bedrag;chauffeur\n2026-11;Brandstof/laden;;100;\n2026-11;Onderhoud;;50;\n2026-11;Verzekering;;25;\n2026-10;Brandstof/laden;;100;", drivers);
    expect(r.errors).toEqual([]);
    expect(r.rows.map((x) => x.allocation)).toEqual(["km", "km", "gelijk", "gelijk"]);
    expect(defaultAllocation("Onderhoud", "2026-11")).toBe("km");
    expect(defaultAllocation("Onderhoud", "2026-10")).toBe("gelijk");
  });
  it("zesde kolom overschrijft categoriedefault; directe kosten blijven direct", () => {
    const r = parseCostCsv("maand;categorie;omschrijving;bedrag;chauffeur;verdeling\n2026-11;Onderhoud;;100;;gelijk\n2026-11;Overige;;50;;km\n2026-11;Onderhoud;;25;a;km", drivers);
    expect(r.errors).toEqual([]);
    expect(r.rows.map((x) => x.allocation)).toEqual(["gelijk", "km", "gelijk"]);
  });
  it("aanvaardt 'uren', de standaard voor brandstof en onderhoud vanaf december 2026", () => {
    const r = parseCostCsv("2026-11;Onderhoud;;10;;uren\n2026-12;Brandstof/laden;;10;", drivers);
    expect(r.errors).toEqual([]);
    expect(r.rows.map((x) => x.allocation)).toEqual(["uren", "uren"]);
    expect(parseCostCsv("2026-11;Onderhoud;;10;;omzet", drivers).errors).toHaveLength(1);
  });
});

describe("verdeling volgens uren", () => {
  const costs: ProfCost[] = [{ monthKey: "2026-11", amount: 200, allocation: "uren" }, { monthKey: "2026-11", amount: 300, allocation: "gelijk" }];
  const r = (driver_id: string, hours_worked: number | null, km: number | null = null): ProfReceipt => ({ driver_id, monthKey: "2026-11", amount: 10, hours_worked, km });
  const run = (receipts: ProfReceipt[]) => computeMonth("2026-11", drivers, [], receipts, costs).results.map((x) => x.sharedCost);
  it("volgt de uren, ook als maar een deel van de km bekend is", () => expect(run([r("a", 50, 500), r("b", 30, 400), r("c", 20)])).toEqual([200, 160, 140]));
  it("zonder uren gelijk over wie reed", () => expect(run([r("a", null), r("b", 0)])).toEqual([200, 200, 100]));
});

describe("vaste wagenkosten", () => {
  const car: ProfCost[] = [{ monthKey: "2026-12", amount: 1000, allocation: "wagen" }, { monthKey: "2026-12", amount: 300, allocation: "gelijk" }];
  const split = [{ startKey: "2026-12", endKey: null, driverIds: ["a", "b"] }];
  const ride = (driver_id: string, status = "completed") => ({ driver_id, status, price: 50, monthKey: "2026-12" });
  const run = (rides: ReturnType<typeof ride>[], r: ProfReceipt[] = [], c = car) => computeMonth("2026-12", drivers, rides, r, c, split).results.map((x) => x.sharedCost);

  it("wie niet reed betaalt geen wagenkosten, ook als er geen km geregistreerd zijn", () => {
    expect(run([ride("a")])).toEqual([1150, 150, 0]);
    expect(run([ride("a"), ride("b", "cancelled")])).toEqual([1150, 150, 0]);
  });
  it("km of een dagontvangst telt als gereden", () => {
    expect(run([ride("a")], [{ driver_id: "b", monthKey: "2026-12", amount: 20 }])).toEqual([650, 650, 0]);
    expect(run([ride("a")], [{ driver_id: "b", monthKey: "2026-12", amount: 0, km: 12 }])).toEqual([650, 650, 0]);
    expect(run([ride("a")], [{ driver_id: "b", monthKey: "2026-12", amount: 0 }])).toEqual([1150, 150, 0]);
  });
  it("reed niemand, dan delen alle deelnemers; niet-deelnemers betalen nooit", () => {
    expect(run([])).toEqual([650, 650, 0]);
    expect(run([ride("c")])).toEqual([650, 650, 0]);
    expect(carCostDriverIds("2026-12", ["a", "b"], [ride("a")], [])).toEqual({ fixed: ["a"], variable: ["a"] });
  });
  describe("met een chauffeur die altijd meebetaalt", () => {
    const base = [{ ...split[0], carBaseId: "a" }];
    const withBase = (rides: ReturnType<typeof ride>[], c = car) => computeMonth("2026-12", drivers, rides, [], c, base).results.map((x) => x.sharedCost);
    const fuel: ProfCost[] = [{ monthKey: "2026-12", amount: 200, allocation: "km" }];
    it("deelt de vaste kosten als enkel de ander reed", () => expect(withBase([ride("b")])).toEqual([650, 650, 0]));
    it("draagt ze volledig als niemand reed of enkel hijzelf", () => {
      expect(withBase([])).toEqual([1150, 150, 0]);
      expect(withBase([ride("a")])).toEqual([1150, 150, 0]);
    });
    it("betaalt geen brandstof voor de ritten van een ander", () => {
      expect(withBase([ride("b")], fuel)).toEqual([0, 200, 0]);
      expect(withBase([], fuel)).toEqual([200, 0, 0]);
    });
    it("telt niet mee als hij niet meedeelt in de periode", () =>
      expect(computeMonth("2026-12", drivers, [ride("b")], [], car, [{ ...split[0], carBaseId: "c" }]).results.map((x) => x.sharedCost)).toEqual([150, 1150, 0]));
  });
  it("wie samen reed, deelt naar gewerkte uren; zonder uren bij een van beiden gelijk", () => {
    const r = (driver_id: string, hours_worked: number | null): ProfReceipt => ({ driver_id, monthKey: "2026-12", amount: 20, hours_worked });
    expect(run([], [r("a", 90), r("b", 10)])).toEqual([1050, 250, 0]);
    expect(run([], [r("a", 90)])).toEqual([1150, 150, 0]);
    expect(run([], [r("a", 90), r("b", null)])).toEqual([650, 650, 0]);
  });
  it("km-kosten zonder geregistreerde km gaan ook naar wie reed", () => {
    expect(run([ride("a")], [], [{ monthKey: "2026-12", amount: 200, allocation: "km" }])).toEqual([200, 0, 0]);
  });
  it("standaard voor leasing en autoverzekering, niet voor andere polissen", () => {
    expect(defaultAllocation("Leasing/afbetaling wagen", "2026-12")).toBe("wagen");
    expect(defaultAllocation("Leasing/afbetaling wagen", "2026-11")).toBe("gelijk");
    expect(defaultAllocation("Verzekering", "2027-01", "KBC autoverzekering taxi")).toBe("wagen");
    expect(defaultAllocation("Verzekering", "2027-01", "KBC arbeidsongevallen")).toBe("gelijk");
  });
});
