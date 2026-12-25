import { describe, expect, it } from "vitest";
import { lastDates, taxiRevenueOn } from "./dailyRevenue";

describe("dailyRevenue", () => {
  it("lists dates across a month and a clock change", () => {
    expect(lastDates("2026-03-30", 3)).toEqual(["2026-03-28", "2026-03-29", "2026-03-30"]);
    expect(lastDates("2026-12-01", 2)).toEqual(["2026-11-30", "2026-12-01"]);
  });

  it("sums rides and Uber of the given days excl. BTW", () => {
    const amounts = [{ date: "2026-12-01", amount: 106 }, { date: "2026-12-01", amount: 53 }, { date: "2026-12-02", amount: 212 }];
    expect(taxiRevenueOn(["2026-12-01"], amounts)).toBeCloseTo(150);
    expect(taxiRevenueOn(["2026-12-01", "2026-12-02"], amounts)).toBeCloseTo(350);
    expect(taxiRevenueOn(["2026-12-03"], amounts)).toBe(0);
  });
});
