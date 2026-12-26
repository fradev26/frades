import { describe, expect, it } from "vitest";
import { taxiVatRows, vatTotal } from "./vatOverview";

describe("taxiVatRows", () => {
  const rows = taxiVatRows(106, 212);
  it("takes 6% out of own rides and Uber", () => {
    expect(rows.map((r) => r.label)).toEqual(["Eigen ritten", "Uber"]);
    expect(rows[0].vat).toBeCloseTo(6);
    expect(rows[1].excl).toBeCloseTo(200);
  });
  it("adds both up", () => {
    const total = vatTotal(rows);
    expect(total.excl).toBeCloseTo(300);
    expect(total.vat).toBeCloseTo(18);
    expect(total.incl).toBeCloseTo(318);
  });
});
