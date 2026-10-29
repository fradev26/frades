import { describe, expect, it } from "vitest";
import { fetchAllPages } from "./fetchAllPages";

describe("fetchAllPages", () => {
  it("voegt meer dan 1.000 rijen samen over meerdere pagina's", async () => {
    const rows = Array.from({ length: 2345 }, (_, i) => i);
    const calls: [number, number][] = [];
    const all = await fetchAllPages(async (from, to) => { calls.push([from, to]); return { data: rows.slice(from, to + 1), error: null }; });
    expect(all).toHaveLength(2345);
    expect(calls).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
  });
  it("stopt bij een volle laatste pagina met een lege volgende pagina", async () => {
    const rows = Array.from({ length: 1000 }, (_, i) => i);
    const all = await fetchAllPages(async (from, to) => ({ data: rows.slice(from, to + 1), error: null }));
    expect(all).toHaveLength(1000);
  });
  it("gooit de fout door", async () => {
    await expect(fetchAllPages(async () => ({ data: null, error: new Error("x") }))).rejects.toThrow("x");
  });
});
