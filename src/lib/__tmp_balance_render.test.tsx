// TIJDELIJK: visuele controles, wordt na het draaien verwijderd.
import { describe, expect, it } from "vitest";
import { act } from "react-dom/test-utils";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { BalanceMotivation } from "@/components/balance/BalanceMotivation";
import type { BalanceData } from "@/lib/driverBalance";
import type { CurrentAccountEntry } from "@/lib/currentAccount";

// jsdom kent geen ResizeObserver (nodig voor de grafiek in recharts)
class RO { observe() {} unobserve() {} disconnect() {} }
(globalThis as Record<string, unknown>).ResizeObserver = RO;

const ca = (id: string, type: CurrentAccountEntry["type"], amount: number): CurrentAccountEntry => ({
  id, date: "2026-10-20", type, amount, note: null, created_at: "2026-10-20T00:00:00Z",
  revoked_at: null, revoke_reason: null,
});

const base: BalanceData = {
  driver_id: "d1", name: "Avry Abey",
  months: [
    { month: "2026-09", shared: 300, direct: 0, external: 0 },
    { month: "2026-10", shared: 300, direct: 0, external: 0 },
  ],
  days: [
    { date: "2026-09-05", rides: 1060, receipts: 0, hours: 8 },
    { date: "2026-10-05", rides: 1060, receipts: 0, hours: 8 },
  ],
  entries: [{ id: "s1", month: "2026-09", type: "startsaldo", amount: -1000, note: null, created_at: "x", revoked_at: null, revoke_reason: null }],
  settings: null,
  current_account: [ca("c1", "voorschot", 250), ca("c2", "storting", -50)],
};

const sp = (s: string) => s.replace(/\u00a0/g, " ");
const text = (el: React.ReactElement) => sp(renderToStaticMarkup(el).replace(/<[^>]*>/g, ""));

describe("saldokaart met rekening courant tussen haakjes", () => {
  it("chauffeur: haakjes bij het saldo, geen aparte box, bewegingen uitklapbaar", () => {
    const el = <BalanceMotivation data={base} showMovements={false} currentAccount={{ perspective: "driver", showMovements: true }} />;
    const html = sp(renderToStaticMarkup(el));
    expect(html).toContain("(rekening courant: je bent FRADES € 200,00 verschuldigd)");
    expect(html).not.toContain(">Rekening courant<");
    expect(html).toContain("Toon bewegingen (2)");
    expect(html).not.toContain("Voorschot / opname door chauffeur");

    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    act(() => root.render(el));
    const toggle = Array.from(host.querySelectorAll("button")).find((b) => b.textContent?.includes("Toon bewegingen"))!;
    act(() => toggle.click());
    expect(sp(host.textContent ?? "")).toContain("20 okt 2026 · Voorschot / opname door chauffeur");
    expect(sp(host.textContent ?? "")).toContain("€ 250,00");
    act(() => root.unmount());
  });

  it("admin: eigen formulering met de chauffeursnaam", () => {
    expect(text(<BalanceMotivation data={base} currentAccount={{ perspective: "admin" }} />))
      .toContain("(rekening courant: Avry Abey is FRADES € 200,00 verschuldigd)");
  });

  it("geen bewegingen → geen haakjes en geen toggle", () => {
    const html = sp(renderToStaticMarkup(<BalanceMotivation data={{ ...base, current_account: [] }} showMovements={false} currentAccount={{ perspective: "driver", showMovements: true }} />));
    expect(html).not.toContain("rekening courant");
    expect(html).not.toContain("Toon bewegingen");
  });

  it("nog geen saldo vastgezet → alsnog de haakjes", () => {
    expect(text(<BalanceMotivation data={{ ...base, entries: [] }} showMovements={false} currentAccount={{ perspective: "driver", showMovements: true }} />))
      .toContain("Nog geen saldo vastgezet (rekening courant: je bent FRADES € 200,00 verschuldigd)");
  });
});
