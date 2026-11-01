import { describe, expect, it } from "vitest";
import { caSign, computeCurrentAccount, currentAccountNote, currentAccountText, type CurrentAccountEntry } from "./currentAccount";
import { computeBalance, monthResults, reconcile, type BalanceData } from "./driverBalance";

const e = (id: string, type: CurrentAccountEntry["type"], amount: number, revoked = false): CurrentAccountEntry => ({
  id, date: "2026-11-01", type, amount, note: null, created_at: "2026-11-01T00:00:00Z",
  revoked_at: revoked ? "2026-11-02T00:00:00Z" : null, revoke_reason: revoked ? "fout" : null,
});

describe("caSign", () => {
  it("voorschot en uitbetaling tellen op, storting en voorgeschoten kost gaan eraf", () => {
    expect(caSign("voorschot", 100)).toBe(100);
    expect(caSign("uitbetaling", 100)).toBe(100);
    expect(caSign("storting", 100)).toBe(-100);
    expect(caSign("voorgeschoten_kost", 100)).toBe(-100);
  });
  it("beginstand behoudt het ingegeven teken", () => {
    expect(caSign("beginstand", 250)).toBe(250);
    expect(caSign("beginstand", -250)).toBe(-250);
  });
  it("negatief ingegeven bedrag bij voorschot wordt toch positief", () => {
    expect(caSign("voorschot", -100)).toBe(100);
    expect(caSign("storting", -100)).toBe(-100);
  });
});

describe("computeCurrentAccount", () => {
  it("telt alle niet-ingetrokken bewegingen op", () => {
    // bedragen zijn zoals in de database opgeslagen: teken zit er al in
    const s = computeCurrentAccount([e("1", "beginstand", 500), e("2", "voorschot", 200), e("3", "storting", -150)]);
    expect(s.balance).toBe(550);
    expect(s.hasEntries).toBe(true);
  });
  it("beginstand mag negatief zijn", () => {
    expect(computeCurrentAccount([e("1", "beginstand", -300), e("2", "voorgeschoten_kost", -50)]).balance).toBe(-350);
  });
  it("ingetrokken bewegingen tellen niet mee maar blijven zichtbaar", () => {
    const s = computeCurrentAccount([e("1", "voorschot", 200), e("2", "voorschot", 200, true)]);
    expect(s.balance).toBe(200);
    expect(s.entries).toHaveLength(2);
  });
  it("leeg of ontbrekend → geen bewegingen, saldo 0", () => {
    expect(computeCurrentAccount([])).toEqual({ hasEntries: false, balance: 0, entries: [] });
    expect(computeCurrentAccount(undefined).hasEntries).toBe(false);
  });
});

describe("currentAccountText", () => {
  it("admin-perspectief met naam", () => {
    expect(currentAccountText(125.5, "Avry Abey", "admin")).toBe("Avry Abey is FRADES € 125,50 verschuldigd");
    expect(currentAccountText(-80, "Avry Abey", "admin")).toBe("FRADES is Avry Abey € 80,00 verschuldigd");
    expect(currentAccountText(0, "Avry Abey", "admin")).toBe("Vereffend");
  });
  it("driver-perspectief met je/jou", () => {
    expect(currentAccountText(10, "x", "driver")).toBe("Je bent FRADES € 10,00 verschuldigd");
    expect(currentAccountText(-10, "x", "driver")).toBe("FRADES is jou € 10,00 verschuldigd");
  });
});

const sp = (v: string | null) => v?.replace(/\u00a0/g, " ") ?? null;

describe("currentAccountNote (tussen haakjes bij het saldo)", () => {
  it("geen bewegingen → geen notitie, dus geen haakjes", () => {
    expect(sp(currentAccountNote(computeCurrentAccount([]), "Avry Abey", "admin"))).toBeNull();
    expect(sp(currentAccountNote(computeCurrentAccount(undefined), "Avry Abey", "driver"))).toBeNull();
  });
  it("chauffeur is FRADES verschuldigd", () => {
    const ca = computeCurrentAccount([e("1", "voorschot", 250)]);
    expect(sp(currentAccountNote(ca, "Avry Abey", "driver"))).toBe("rekening courant: je bent FRADES € 250,00 verschuldigd");
    expect(sp(currentAccountNote(ca, "Avry Abey", "admin"))).toBe("rekening courant: Avry Abey is FRADES € 250,00 verschuldigd");
  });
  it("FRADES is de chauffeur verschuldigd", () => {
    const ca = computeCurrentAccount([e("1", "storting", -80)]);
    expect(sp(currentAccountNote(ca, "Avry Abey", "driver"))).toBe("rekening courant: FRADES is jou € 80,00 verschuldigd");
    expect(sp(currentAccountNote(ca, "Avry Abey", "admin"))).toBe("rekening courant: FRADES is Avry Abey € 80,00 verschuldigd");
  });
  it("vereffend, ook als alle bewegingen ingetrokken zijn", () => {
    expect(sp(currentAccountNote(computeCurrentAccount([e("1", "voorschot", 200), e("2", "storting", -200)]), "x", "driver")))
      .toBe("rekening courant: vereffend");
    expect(sp(currentAccountNote(computeCurrentAccount([e("1", "voorschot", 200, true)]), "x", "driver")))
      .toBe("rekening courant: vereffend");
  });
});

describe("rekening courant blijft los van saldo en resultaat", () => {
  const base: BalanceData = {
    driver_id: "d1", name: "Test",
    months: [{ month: "2026-10", shared: 300, direct: 0, external: 0 }],
    days: [{ date: "2026-10-05", rides: 1060, receipts: 0, hours: null }],
    entries: [{ id: "s1", month: "2026-09", type: "startsaldo", amount: -1000, note: null, created_at: "x", revoked_at: null, revoke_reason: null }],
    settings: null,
  };
  const withCa: BalanceData = { ...base, current_account: [e("c1", "voorschot", 500), e("c2", "storting", 100)] };

  it("maandresultaten, saldo en afstemming zijn identiek met en zonder bewegingen", () => {
    expect(monthResults(withCa)).toEqual(monthResults(base));
    expect(computeBalance(withCa, "2026-11")).toEqual(computeBalance(base, "2026-11"));
    expect(reconcile(700, withCa, "2026-11")).toEqual(reconcile(700, base, "2026-11"));
  });
});
