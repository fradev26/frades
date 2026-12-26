import { describe, expect, it } from "vitest";
import { vatRows, vatTotal } from "./vatOverview";

const rows = vatRows({
  ridesIncl: 106, uberIncl: 212,
  apex: [{ monthKey: "2026-11", brand: "Privé vervoer", amount: 1000 }, { monthKey: "2026-09", brand: "Detailing", amount: 999 }],
  external: [{ driver_id: "j", startKey: "2026-09", endKey: "2026-10", amount: 200 }],
  monthKeys: ["2026-10", "2026-11", "2026-12"],
});
const row = (label: string) => rows.find((r) => r.label === label)!;

describe("vatRows", () => {
  it("takes 6% out of taxi amounts incl. BTW and adds 21% to the rest", () => {
    expect(row("Taxi · eigen ritten").vat).toBeCloseTo(6);
    expect(row("Taxi · Uber").excl).toBeCloseTo(200);
    expect(row("Privé vervoer").vat).toBeCloseTo(210);
  });
  it("counts only the months of the quarter", () => {
    expect(row("Detailing").excl).toBe(0);
    expect(row("Apex Tracker").excl).toBeCloseTo(100);
  });
  it("totals per rate and overall", () => {
    expect(vatTotal(rows, 0.06).vat).toBeCloseTo(18);
    expect(vatTotal(rows, 0.21).vat).toBeCloseTo(231);
    expect(vatTotal(rows).incl).toBeCloseTo(318 + 1331);
  });
});
