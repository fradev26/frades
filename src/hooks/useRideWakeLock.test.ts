import { describe, it, expect, vi } from "vitest";
import { createWakeLockController, type WakeLockStatus } from "./useRideWakeLock";

function setup(supported = true, fail = false) {
  const releases: Array<() => void> = [];
  const sentinels: { release: ReturnType<typeof vi.fn> }[] = [];
  const request = vi.fn(async () => {
    if (fail) throw new Error("NotAllowedError");
    const listeners: Array<() => void> = [];
    const s = {
      release: vi.fn(async () => { listeners.forEach((l) => l()); }),
      addEventListener: (_t: "release", cb: () => void) => listeners.push(cb),
    };
    releases.push(() => listeners.forEach((l) => l()));
    sentinels.push(s);
    return s;
  });
  const nav = supported ? { wakeLock: { request } } : {};
  const doc = { visibilityState: "visible" };
  const statuses: WakeLockStatus[] = [];
  const ctrl = createWakeLockController(nav, doc, (s) => statuses.push(s));
  return { ctrl, request, doc, statuses, sentinels, systemRelease: () => releases[releases.length - 1]() };
}

describe("wake lock controller", () => {
  it("rit loopt + zichtbaar → aanvragen", async () => {
    const t = setup();
    await t.ctrl.setActive(true);
    expect(t.request).toHaveBeenCalledWith("screen");
    expect(t.statuses.at(-1)).toBe("active");
  });

  it("rit afgelopen → loslaten", async () => {
    const t = setup();
    await t.ctrl.setActive(true);
    await t.ctrl.setActive(false);
    expect(t.sentinels[0].release).toHaveBeenCalled();
    expect(t.ctrl.hasLock()).toBe(false);
  });

  it("terug zichtbaar → opnieuw aanvragen", async () => {
    const t = setup();
    await t.ctrl.setActive(true);
    t.doc.visibilityState = "hidden";
    t.systemRelease(); // systeem laat los bij achtergrond
    expect(t.ctrl.hasLock()).toBe(false);
    t.doc.visibilityState = "visible";
    await t.ctrl.onVisible();
    expect(t.request).toHaveBeenCalledTimes(2);
    expect(t.statuses.at(-1)).toBe("active");
  });

  it("niet aanvragen zonder lopende rit", async () => {
    const t = setup();
    await t.ctrl.onVisible();
    expect(t.request).not.toHaveBeenCalled();
  });

  it("geen ondersteuning → geen fout, status unsupported", async () => {
    const t = setup(false);
    await expect(t.ctrl.setActive(true)).resolves.not.toThrow;
    expect(t.statuses.at(-1)).toBe("unsupported");
  });

  it("aanvraag faalt → geen fout, status failed", async () => {
    const t = setup(true, true);
    await t.ctrl.setActive(true);
    expect(t.statuses.at(-1)).toBe("failed");
  });
});
