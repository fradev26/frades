import { describe, it, expect } from "vitest";
import { decideDistance, formatKmInput, KM_ERROR } from "./distanceDecision";

describe("decideDistance", () => {
  it("GPS geldig → gps", () => {
    expect(decideDistance({ gps: { valid: true, km: 9.2 }, routeKm: 8, enteredKm: "8" })).toEqual({ km: 9.2, source: "gps" });
  });
  it("voorgevulde route ongewijzigd → route", () => {
    expect(decideDistance({ gps: { valid: false, km: 0 }, routeKm: 18.6, enteredKm: formatKmInput(18.6) })).toEqual({ km: 18.6, source: "route" });
  });
  it("aangepast → manual", () => {
    expect(decideDistance({ gps: null, routeKm: 4.5, enteredKm: "6,2" })).toEqual({ km: 6.2, source: "manual" });
  });
  it("geen route en leeg → fout", () => {
    expect(decideDistance({ gps: null, routeKm: null, enteredKm: "" })).toEqual({ error: KM_ERROR });
  });
  it("ongeldige invoer → fout", () => {
    expect(decideDistance({ gps: null, routeKm: 4.5, enteredKm: "0" })).toEqual({ error: KM_ERROR });
    expect(decideDistance({ gps: null, routeKm: null, enteredKm: "2000" })).toEqual({ error: KM_ERROR });
  });
});
