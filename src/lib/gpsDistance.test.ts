import { describe, it, expect } from "vitest";
import { computeGpsDistance, type TrackPoint } from "./gpsDistance";

const T0 = new Date("2026-10-01T10:00:00Z");
const at = (s: number) => new Date(T0.getTime() + s * 1000);

// Korenmarkt (51.0547, 3.7206) → Gent-Sint-Pieters (51.0358, 3.7106), 21 points every 30 s, slight zigzag
const trace = (): TrackPoint[] =>
  Array.from({ length: 21 }, (_, i) => ({
    lat: 51.0547 + ((51.0358 - 51.0547) * i) / 20 + (i % 2 === 0 ? 0.0003 : -0.0003),
    lng: 3.7206 + ((3.7106 - 3.7206) * i) / 20,
    accuracy_m: 10,
    recorded_at: at(i * 30),
  }));

describe("computeGpsDistance", () => {
  it("geldige trace Korenmarkt → Sint-Pieters", () => {
    const r = computeGpsDistance(trace(), T0, at(600));
    expect(r.valid).toBe(true);
    expect(r.points).toBe(21);
    expect(r.km).toBeGreaterThan(2.2);
    expect(r.km).toBeLessThan(2.4);
  });

  it("gat > 3 min → ongeldig", () => {
    const pts = trace().filter((_, i) => i < 4 || i > 11);
    const r = computeGpsDistance(pts, T0, at(600));
    expect(r.valid).toBe(false);
    expect(r.reason).toMatch(/3 minuten/);
  });

  it("sprong van 50 km in 10 s wordt genegeerd", () => {
    const base = computeGpsDistance(trace(), T0, at(600));
    const pts = [...trace(), { lat: 51.5, lng: 3.72, accuracy_m: 10, recorded_at: at(305) }];
    const r = computeGpsDistance(pts, T0, at(600));
    expect(r.valid).toBe(true);
    expect(r.km).toBe(base.km);
  });

  it("< 5 punten → ongeldig", () => {
    const r = computeGpsDistance(trace().slice(0, 4), T0, at(90));
    expect(r.valid).toBe(false);
    expect(r.points).toBe(4);
  });

  it("onnauwkeurige punten (> 50 m) tellen niet mee", () => {
    const pts = trace().map((p) => ({ ...p, accuracy_m: 80 }));
    expect(computeGpsDistance(pts, T0, at(600)).valid).toBe(false);
  });

  it("dekking < 80% → ongeldig", () => {
    const r = computeGpsDistance(trace(), T0, at(1200));
    expect(r.valid).toBe(false);
    expect(r.reason).toMatch(/80%/);
  });
});
