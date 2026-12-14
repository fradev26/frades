import { describe, expect, it } from "vitest";
import { getOperationalMonthEnd, getOperationalMonthStart, getPreviousOperationalMonthStart } from "./operationalTime";
import { revenueRange } from "./driverRevenue";

describe("operational month boundaries across year end", () => {
  it("December month end rolls over to 1 January 04:00 Brussels", () => {
    const now = new Date("2026-12-14T21:00:00Z");
    expect(getOperationalMonthStart(now).toISOString()).toBe("2026-12-01T03:00:00.000Z");
    expect(getOperationalMonthEnd(now).toISOString()).toBe("2027-01-01T02:59:59.999Z");
    const r = revenueRange("month", now);
    expect(r.receiptStart).toBe("2026-12-01");
    expect(r.receiptEnd).toBe("2026-12-31");
  });

  it("previous month of January is December of the year before", () => {
    const now = new Date("2027-01-14T12:00:00Z");
    expect(getPreviousOperationalMonthStart(now).toISOString()).toBe("2026-12-01T03:00:00.000Z");
    expect(revenueRange("lastMonth", now).receiptEnd).toBe("2026-12-31");
  });
});
