// TIJDELIJK: visuele controles, wordt na het draaien verwijderd.
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { BalanceMotivation } from "@/components/balance/BalanceMotivation";
import type { BalanceData } from "@/lib/driverBalance";
import type { CurrentAccountEntry } from "@/lib/currentAccount";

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

describe("saldokaart met rekening courant tussen haakjes", () => {
  it("chauffeur: haakjes bij het saldo, geen aparte box, bewegingen uitklapbaar", async () => {
    render(<BalanceMotivation data={base} showMovements={false} currentAccount={{ perspective: "driver", showMovements: true }} />);
    const body = sp(document.body.textContent ?? "");
    expect(body).toContain("(rekening courant: je bent FRADES € 200,00 verschuldigd)");
    expect(body).not.toContain("Rekening courant");
    const toggle = screen.getByRole("button", { name: /Toon bewegingen \(2\)/ });
    await userEvent.click(toggle);
    expect(sp(document.body.textContent ?? "")).toContain("20 okt 2026 · Voorschot / opname door chauffeur");
  });

  it("admin: eigen formulering met de chauffeursnaam", () => {
    render(<BalanceMotivation data={base} currentAccount={{ perspective: "admin" }} />);
    expect(sp(document.body.textContent ?? "")).toContain("(rekening courant: Avry Abey is FRADES € 200,00 verschuldigd)");
  });

  it("geen bewegingen → geen haakjes en geen toggle", () => {
    render(<BalanceMotivation data={{ ...base, current_account: [] }} showMovements={false} currentAccount={{ perspective: "driver", showMovements: true }} />);
    expect(document.body.textContent).not.toContain("rekening courant");
    expect(screen.queryByRole("button", { name: /Toon bewegingen/ })).toBeNull();
  });

  it("nog geen saldo vastgezet → alsnog de haakjes", () => {
    render(<BalanceMotivation data={{ ...base, entries: [] }} showMovements={false} currentAccount={{ perspective: "driver", showMovements: true }} />);
    expect(sp(document.body.textContent ?? "")).toContain("Nog geen saldo vastgezet (rekening courant: je bent FRADES € 200,00 verschuldigd)");
  });
});
