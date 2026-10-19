import { describe, it, expect } from "vitest";
import { computeMonth } from "./profitability";
import {
  bestMonthHourly, computeBalance, cumulativeResult, forecast, hoursNeeded, isQuarterEnd, monthResults, motivation,
  quarterEndOptions, staleStart, uberHourly, weekResults, zeroDateFor, type BalanceData,
} from "./driverBalance";
import { parseCostCsv, importPreview } from "./costCsv";

const drivers = [{ id: "a", name: "Jasper Descamps", rating: 5 }, { id: "b", name: "Avry Abey", rating: 5 }, { id: "c", name: "Thomas Vancoillie", rating: 5 }];

describe("uitstap op kwartaaleinde", () => {
  it("31/12/2026 is geldig", () => expect(isQuarterEnd("2026-12-31")).toBe(true));
  it("31/01/2027 is ongeldig", () => expect(isQuarterEnd("2027-01-31")).toBe(false));
  it("alle vier kwartaaleinden zijn geldig", () => {
    for (const date of ["2026-03-31", "2026-06-30", "2026-09-30", "2026-12-31"]) expect(isQuarterEnd(date)).toBe(true);
  });
  it("geen uitstapdatum is toegestaan", () => expect(isQuarterEnd(null)).toBe(true));
  it("biedt het lopende kwartaal plus de volgende acht", () => {
    const options = quarterEndOptions("2026-10-19");
    expect(options).toHaveLength(9);
    expect(options[0].date).toBe("2026-12-31");
    expect(options[8].date).toBe("2028-12-31");
    expect(options.every((option) => isQuarterEnd(option.date))).toBe(true);
    expect(quarterEndOptions("2026-03-31")[0].date).toBe("2026-03-31");
    expect(quarterEndOptions("2026-04-01")[0].date).toBe("2026-06-30");
  });
});

describe("directe en gedeelde kosten", () => {
  it("gedeeld / deelnemers + eigen directe kosten", () => {
    const splits = [{ startKey: "2026-04", endKey: null, driverIds: ["a", "b", "c"] }];
    const costs = [{ monthKey: "2026-10", amount: 300 }, { monthKey: "2026-10", amount: 1000, driver_id: "a" }];
    const m = computeMonth("2026-10", drivers, [], [], costs, splits);
    const a = m.results.find((r) => r.id === "a")!;
    expect(a.sharedCost).toBe(100);
    expect(a.directCost).toBe(1000);
    expect(a.cost).toBe(1100);
    expect(m.results.find((r) => r.id === "b")!.cost).toBe(100);
    expect(m.costPerDriver).toBe(100);
    expect(m.totalCost).toBe(1300);
  });
  it("chauffeur buiten de verdeelperiode krijgt enkel zijn directe kosten", () => {
    const splits = [{ startKey: "2025-08", endKey: "2026-03", driverIds: ["a", "b"] }];
    const costs = [{ monthKey: "2026-01", amount: 200 }, { monthKey: "2026-01", amount: 50, driver_id: "c" }];
    const c = computeMonth("2026-01", drivers, [], [], costs, splits).results.find((r) => r.id === "c")!;
    expect(c.sharedCost).toBe(0);
    expect(c.directCost).toBe(50);
    expect(c.cost).toBe(50);
  });
  it("maand zonder directe kosten: enkel gedeeld aandeel", () => {
    const splits = [{ startKey: "2025-08", endKey: null, driverIds: ["a", "b"] }];
    const a = computeMonth("2026-02", drivers, [], [], [{ monthKey: "2026-02", amount: 200 }], splits).results.find((r) => r.id === "a")!;
    expect(a.directCost).toBe(0);
    expect(a.cost).toBe(100);
  });
});

const base = (over: Partial<BalanceData> = {}): BalanceData => ({
  driver_id: "b", name: "Avry", months: [], days: [], entries: [], settings: null, ...over,
});
const entry = (type: "startsaldo" | "correctie" | "terugbetaling", month: string, amount: number, revoked = false) => ({
  id: `${type}${month}${amount}`, type, month, amount, note: null, created_at: "2026-10-01",
  revoked_at: revoked ? "2026-10-02" : null, revoke_reason: revoked ? "fout" : null,
});

describe("saldo", () => {
  const months = [
    { month: "2026-08", shared: 1000, direct: 0, external: 0 },
    { month: "2026-09", shared: 1000, direct: 0, external: 0 },
    { month: "2026-10", shared: 500, direct: 0, external: 0 },
  ];
  const days = [{ date: "2026-08-10", rides: 106, receipts: 0, hours: null }, { date: "2026-10-05", rides: 1060, receipts: 0, hours: 5 }];

  it("vastzetten = cumulatief resultaat t.e.m. die maand", () => {
    expect(cumulativeResult(base({ months, days }), "2026-09")).toBeCloseTo(100 - 2000);
  });
  it("zonder startsaldo: geen saldo", () => {
    expect(computeBalance(base({ months, days }), "2026-10").hasStart).toBe(false);
  });
  it("startsaldo + latere maandresultaten + correcties en terugbetalingen", () => {
    const entries = [entry("startsaldo", "2026-09", -1900), entry("correctie", "2026-10", -50), entry("terugbetaling", "2026-10", 200)];
    const s = computeBalance(base({ months, days, entries }), "2026-10");
    // okt: 1000 omzet − 500 kost = +500
    expect(s.balance).toBeCloseTo(-1900 + 500 - 50 + 200);
    expect(s.series.map((x) => x.month)).toEqual(["2026-09", "2026-10"]);
  });
  it("ingetrokken startsaldo telt niet", () => {
    const s = computeBalance(base({ months, days, entries: [entry("startsaldo", "2026-09", -1900, true)] }), "2026-10");
    expect(s.hasStart).toBe(false);
  });
});

describe("prognose", () => {
  it("nulpunt per scenario en geen nulpunt bij resultaat ≤ 0", () => {
    expect(zeroDateFor(-1000, 100, "2026-10-19")).toEqual({ zeroDate: "2026-12-28", reached: false });
    expect(zeroDateFor(-1000, 0, "2026-10-19").zeroDate).toBeNull();
    expect(zeroDateFor(-1000, -5, "2026-10-19").zeroDate).toBeNull();
    expect(zeroDateFor(10, -5, "2026-10-19").reached).toBe(true);
  });
  it("drie scenario's en benodigde omzet tot uitstapdatum", () => {
    // 30 dagen kost 300 → 10/dag → 70/week; omzet 212 per week op maandag (=200 excl.) → +130/week
    const months = ["2026-06", "2026-07", "2026-08", "2026-09"].map((m) => ({ month: m, shared: 0, direct: 0, external: 0 }))
      .concat([{ month: "2026-11", shared: 300, direct: 0, external: 0 }]);
    const days = ["2026-11-02", "2026-11-09", "2026-11-16", "2026-11-23"].map((d) => ({ date: d, rides: 212, receipts: 0, hours: 4 }));
    const data = base({ months, days });
    const weeks = weekResults(data, "2026-11-30");
    expect(weeks.filter((w) => w.complete).map((w) => Math.round(w.result))).toEqual([130, 130, 130, 130]);
    const mr = monthResults(data);
    const fc = forecast(-1300, weeks, mr, "2026-11-30", "2027-01-31");
    const last4 = fc.scenarios.find((s) => s.key === "last4")!;
    expect(last4.weeklyResult).toBeCloseTo(130);
    expect(last4.zeroDate).toBe("2027-02-08"); // 10 weken = 70 dagen
    // laatste 3 afgesloten maanden (aug, sep: 0) + okt bestaat niet → aug, sep, ... → 0 → geen nulpunt
    expect(fc.scenarios.find((s) => s.key === "last3m")!.zeroDate).toBeNull();
    expect(fc.exit!.neededResultPerWeek).toBeCloseTo(1300 / (62 / 7));
    expect(fc.exit!.neededRevenuePerWorkday).toBeCloseTo(fc.exit!.neededRevenuePerWeek / 5);
  });
});

describe("motivatie t.o.v. eigen referentie", () => {
  it("vergelijking, reeks en mijlpalen", () => {
    const days = [
      { date: "2026-09-07", rides: 106, receipts: 0, hours: 2 }, // referentie: 100 in 12 weken
      { date: "2026-10-05", rides: 212, receipts: 0, hours: 2 },
      { date: "2026-10-12", rides: 212, receipts: 0, hours: 2 },
      { date: "2026-10-19", rides: 318, receipts: 0, hours: 3 },
    ];
    const data = base({ days, settings: { exit_date: null, reference_start: "2026-07-09", reference_end: "2026-09-30" },
      entries: [entry("startsaldo", "2026-09", -1000)], months: [{ month: "2026-10", shared: 0, direct: 0, external: 0 }] });
    const weeks = weekResults(data, "2026-10-20", "2026-10-05");
    const state = computeBalance(data, "2026-10");
    const mo = motivation(data, state, weeks, forecast(state.balance, weeks, monthResults(data), "2026-10-20", null));
    expect(mo.reference).toBeCloseTo(100 / (84 / 7));
    expect(mo.thisWeek!.revenue).toBeCloseTo(300);
    expect(mo.aboveReference).toBe(true);
    expect(mo.streak).toBe(2);
    expect(mo.bestDay!.date).toBe("2026-10-19");
    expect(mo.hourly).toBeCloseTo(100);
    // saldo okt: −1000 + 700 = −300 → 70% afgelost
    expect(mo.repaidFraction).toBeCloseTo(0.7);
    expect(mo.milestones.map((m) => m.reached)).toEqual([true, true, false, false]);
  });
});

describe("werkuren nodig tegen een uurloon", () => {
  const receiptDays = [
    { date: "2026-10-01", rides: 0, receipts: 106, hours: 4 },   // 26,50/u incl
    { date: "2026-10-08", rides: 0, receipts: 212, hours: 8 },   // 26,50/u incl
    { date: "2026-10-09", rides: 0, receipts: 0, hours: null },  // geen uren → telt niet
    { date: "2026-09-05", rides: 0, receipts: 53, hours: 2 },    // buiten "laatste 4 weken"
  ];

  it("uurloon = som ontvangsten / som uren, incl. en excl. 6% btw", () => {
    const r = uberHourly(receiptDays, "2026-09-15", "2026-10-19")!;
    expect(r.incl).toBeCloseTo(318 / 12);
    expect(r.excl).toBeCloseTo(318 / 12 / 1.06);
  });
  it("geen uren geregistreerd → null", () => {
    expect(uberHourly([{ date: "2026-10-01", rides: 0, receipts: 100, hours: null }])).toBeNull();
    expect(uberHourly([])).toBeNull();
  });
  it("beste maand kiest het hoogste uurloon", () => {
    expect(bestMonthHourly(receiptDays)!.incl).toBeCloseTo(26.5);
  });
  it("uren = (af te lossen saldo + resterende kost) / uurloon excl.", () => {
    const months = [0, 1, 2].map((i) => ({ month: `2026-0${7 + i}`, shared: 300, direct: 0, external: 0 }));
    // 62 dagen tot 31/12 ≈ 2,037 maanden × 300 ≈ 611 kost; (1000 + 611) / (26,5/1,06)
    const h = hoursNeeded(-1000, months, "2026-10-30", "2026-12-31", 26.5);
    expect(h.remainingCost).toBeCloseTo(300 * (62 / (365.25 / 12)));
    expect(h.neededRevenue).toBeCloseTo(1000 + h.remainingCost);
    expect(h.hours).toBeCloseTo(h.neededRevenue / (26.5 / 1.06));
    expect(h.hoursPerWeek).toBeCloseTo(h.hours / (62 / 7));
    expect(h.hoursPerWorkday).toBeCloseTo(h.hoursPerWeek! / 5);
  });
  it("zonder uitstapdatum: enkel het af te lossen bedrag, geen weekcijfers", () => {
    const h = hoursNeeded(-530, [], "2026-10-19", null, 26.5);
    expect(h.remainingCost).toBe(0);
    expect(h.hours).toBeCloseTo(530 / 25);
    expect(h.hoursPerWeek).toBeNull();
    expect(h.exitDate).toBeNull();
  });
  it("positief saldo: uren = saldo / uurloon excl.", () => {
    const h = hoursNeeded(250, [], "2026-10-19", "2026-12-31", 26.5);
    expect(h.debt).toBe(0);
    expect(h.hours).toBeCloseTo(250 / 25);
  });
  it("zelf gekozen uurloon en effect van € 1/u meer", () => {
    const h = hoursNeeded(-1000, [], "2026-10-19", null, 40);
    expect(h.hours).toBeCloseTo(1000 / (40 / 1.06));
    expect(h.perEuroSaved).toBeCloseTo(1000 / (40 / 1.06) - 1000 / (41 / 1.06));
    expect(h.perEuroSaved).toBeGreaterThan(0);
  });
});

describe("CSV-import", () => {
  it("leest rijen, koppelt chauffeurs en geeft fouten", () => {
    const csv = "maand;categorie;omschrijving;bedrag;chauffeur\n2026-10;Verzekering;Polis;1.234,50;\n2026-10;Lonen/sociale lasten;;800;Avry Abey\n2026-1;Overige;;x;\n2026-11;Overige;;10;Onbekend";
    const r = parseCostCsv(csv, drivers);
    expect(r.rows).toHaveLength(2);
    expect(r.rows[0].amount).toBe(1234.5);
    expect(r.rows[1].driver_id).toBe("b");
    expect(r.errors).toHaveLength(2);
    const p = importPreview(r.rows, [{ month: "2026-10-01", amount: 1000 }, { month: "2026-09-01", amount: 5 }]);
    expect(p).toEqual([{ month: "2026-10", oldTotal: 1000, newTotal: 2034.5, diff: 1034.5, lines: 2 }]);
  });
});

describe("verouderd startsaldo", () => {
  it("signaal na kostenwijziging in de startsaldo-maand, weg na herberekenen", () => {
    const months = [{ month: "2026-09", shared: 1000, direct: 0, external: 0 }];
    const start = { ...entry("startsaldo", "2026-09", -1000), revoked_at: null };
    expect(staleStart(base({ months, entries: [start] }))).toBeNull();
    const changed = [{ month: "2026-09", shared: 1340.86, direct: 0, external: 0 }];
    expect(staleStart(base({ months: changed, entries: [start] }))).toEqual({ month: "2026-09", current: -1340.86, fixed: -1000 });
    const redone = [{ ...start, revoked_at: "2026-10-19", revoke_reason: "x" }, { ...entry("startsaldo", "2026-09", -1340.86), id: "n" }];
    expect(staleStart(base({ months: changed, entries: redone }))).toBeNull();
  });
  it("afwijking ≤ € 0,50 telt niet", () => {
    const start = entry("startsaldo", "2026-09", -1000);
    expect(staleStart(base({ months: [{ month: "2026-09", shared: 1000.4, direct: 0, external: 0 }], entries: [start] }))).toBeNull();
  });
});
