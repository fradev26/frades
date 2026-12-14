import { describe, it, expect } from "vitest";
import { computeRange, exclVat } from "./profitability";
import { getOperationalDateString, getOperationalMonthRange } from "./operationalTime";
import { driverRevenue, externalInRange, leaderboardDriverIds, revenueRange } from "./driverRevenue";

const drivers = [{ id: "thomas", name: "Thomas", rating: 5 }, { id: "other", name: "Other", rating: 4 }];
const rides = [
  { driver_id: "thomas", status: "completed", price: 758, pickup_time: "2026-10-01T04:00:00+02:00", completed_at: "2026-10-01T05:00:00+02:00" },
  { driver_id: "thomas", status: "completed", price: 106, pickup_time: "2026-11-01T03:59:59+01:00", completed_at: "2026-11-01T05:00:00+01:00" },
  { driver_id: "thomas", status: "completed", price: 999, pickup_time: "2026-10-01T03:59:59+02:00" },
  { driver_id: "thomas", status: "completed", price: 888, pickup_time: "2026-11-01T04:00:00+01:00" },
  { driver_id: "thomas", status: "cancelled", price: 777, pickup_time: "2026-10-15T12:00:00+02:00" },
  { driver_id: "other", status: "completed", price: 106, pickup_time: "2026-10-15T12:00:00+02:00" },
];
const receipts = [
  { driver_id: "thomas", amount: 2292, date: "2026-10-01", hours_worked: 80, ride_count: 40 },
  { driver_id: "thomas", amount: 106, date: "2026-10-31", hours_worked: 5 },
  { driver_id: "thomas", amount: 999, date: "2026-11-01", hours_worked: 10 },
];
const external = [{ driver_id: "thomas", startKey: "2026-09", endKey: "2026-11", amount: 900 }];

describe("driver revenue parity", () => {
  it("uses exclVat for Frades, Uber, total and hourly revenue", () => {
    const range = revenueRange("custom", new Date(), ...Object.values(getOperationalMonthRange(2026, 9)));
    const result = driverRevenue("thomas", rides.slice(0, 1), receipts.slice(0, 1), [], range);
    expect(result.fradesRevenue).toBe(exclVat(758));
    expect(result.uberRevenue).toBe(exclVat(2292));
    expect(result.totalRevenue).toBe(exclVat(758) + exclVat(2292));
    expect(result.revenuePerHour).toBe(result.totalRevenue / 80);
  });

  it("matches Kost / Opbrengst exactly including calendar receipts, pickup attribution and external revenue", () => {
    const { start, end } = getOperationalMonthRange(2026, 9);
    const range = revenueRange("custom", new Date(), start, end);
    const expected = computeRange(["2026-10"], drivers,
      rides.map((r) => ({ ...r, monthKey: getOperationalDateString(new Date(r.pickup_time)).slice(0, 7) })),
      receipts.map((r) => ({ ...r, monthKey: r.date.slice(0, 7) })), [], [], external);
    for (const d of expected.results) {
      const actual = driverRevenue(d.id, rides, receipts, external, range);
      expect(actual.fradesRevenue).toBe(d.fradesRevenue);
      expect(actual.uberRevenue).toBe(d.uberRevenue);
      expect(actual.externalRevenue).toBe(d.externalRevenue);
      expect(actual.totalRevenue).toBe(d.revenue);
    }
    expect(driverRevenue("thomas", rides, receipts, external, range).externalRevenue).toBe(300);
    expect(driverRevenue("thomas", rides, receipts, external, range).totalRides).toBe(42);
  });

  it("previous month excludes the first receipt and 04:00 ride of next month", () => {
    const range = revenueRange("lastMonth", new Date("2026-11-01T08:54:00Z"));
    expect(range.receiptStart).toBe("2026-10-01");
    expect(range.receiptEnd).toBe("2026-10-31");
    expect(driverRevenue("thomas", rides, receipts, [], range).fradesRevenue).toBe(exclVat(864));
    expect(driverRevenue("thomas", rides, receipts, [], range).uberRevenue).toBe(exclVat(2398));
  });

  it("all totals stop at current month like profitability and sum month conversions identically", () => {
    const range = revenueRange("all", new Date("2026-10-15T12:00:00Z"));
    const expected = computeRange(["2026-09", "2026-10"], drivers,
      rides.map((r) => ({ ...r, monthKey: getOperationalDateString(new Date(r.pickup_time)).slice(0, 7) })),
      receipts.map((r) => ({ ...r, monthKey: r.date.slice(0, 7) })), [], [], external).results[0];
    expect(driverRevenue("thomas", rides, receipts, external, range).totalRevenue).toBe(expected.revenue);
  });

  it("uses calendar date for today's receipts even before Brussels 04:00", () => {
    const range = revenueRange("today", new Date("2026-11-01T01:00:00Z"));
    expect(range.receiptStart).toBe("2026-11-01");
    expect(range.receiptEnd).toBe("2026-11-01");
    expect(range.start?.getTime()).toBe(new Date("2026-10-31T04:00:00+01:00").getTime());
  });

  it("prorates external monthly revenue for a calendar week without applying VAT twice", () => {
    const range = revenueRange("week", new Date("2026-10-14T12:00:00Z"));
    expect(externalInRange(external, range)).toBeCloseTo(300 * 7 / 31);
  });
});
describe("leaderboardDriverIds", () => {
  const splits = [
    { startKey: "2026-04", endKey: "2026-11", driverIds: ["j", "a", "t"] },
    { startKey: "2026-12", endKey: null, driverIds: ["j", "t"] },
  ];
  const rides = [{ driver_id: "a", price: 50, pickup_time: "2026-11-20T10:00:00+01:00" }];
  const receipts = [{ driver_id: "j", amount: 100, date: "2026-12-03" }];
  const dec = revenueRange("month", new Date("2026-12-14T12:00:00+01:00"));
  const nov = revenueRange("lastMonth", new Date("2026-12-14T12:00:00+01:00"));
  const all = revenueRange("all", new Date("2026-12-14T12:00:00+01:00"));

  it("hides a driver who left once his split ended", () => {
    expect(leaderboardDriverIds(["j", "a", "t"], dec, splits, rides, receipts)).toEqual(["j", "t"]);
    expect(leaderboardDriverIds(["j", "a", "t"], all, splits, rides, receipts)).toEqual(["j", "t"]);
  });
  it("keeps him in months he still belonged to", () => {
    expect(leaderboardDriverIds(["j", "a", "t"], nov, splits, rides, receipts)).toEqual(["j", "a", "t"]);
  });
  it("falls back to activity in the last month without splits", () => {
    expect(leaderboardDriverIds(["j", "a", "t"], dec, [], rides, receipts)).toEqual(["j"]);
  });
});
