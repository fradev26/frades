import { describe, it, expect } from "vitest";
import { decideReload, addBlocker, removeBlocker, getBlockers } from "./updateBlockers";

describe("decideReload", () => {
  it("geen update → niets", () => expect(decideReload(false, [])).toBe("none"));
  it("geen blokkers → nu herladen", () => expect(decideReload(true, [])).toBe("reload"));
  it("lopende rit → uitstellen, daarna zonder blokkers → nu", () => {
    addBlocker("ride-in-progress");
    expect(decideReload(true, getBlockers())).toBe("defer");
    removeBlocker("ride-in-progress");
    expect(decideReload(true, getBlockers())).toBe("reload");
  });
});
