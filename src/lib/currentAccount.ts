// Rekening courant per chauffeur: lopend rekeningetje FRADES ↔ chauffeur.
// Staat volledig LOS van het openstaand saldo (driver_balance_entries) en telt nooit mee
// in Resultaat, Totaal, saldo, prognose of de afstemming Totaal = saldo.
// Teken: positief = chauffeur is FRADES verschuldigd, negatief = FRADES is de chauffeur verschuldigd.

export type CurrentAccountType = "voorschot" | "storting" | "voorgeschoten_kost" | "uitbetaling" | "beginstand";

export interface CurrentAccountEntry {
  id: string; date: string; type: CurrentAccountType; amount: number; note: string | null;
  created_at: string; created_by_name?: string | null; revoked_at: string | null; revoke_reason: string | null;
}

export const CA_TYPE_LABEL: Record<CurrentAccountType, string> = {
  voorschot: "Voorschot / opname door chauffeur",
  storting: "Storting / terugbetaling door chauffeur",
  voorgeschoten_kost: "Kost voorgeschoten door chauffeur",
  uitbetaling: "Uitbetaling door FRADES aan chauffeur",
  beginstand: "Beginstand",
};

/** Teken dat de database ook afdwingt bij het invoeren (bedrag wordt altijd positief ingegeven). */
export const caSign = (type: CurrentAccountType, amount: number) =>
  type === "voorschot" || type === "uitbetaling" ? Math.abs(amount)
  : type === "storting" || type === "voorgeschoten_kost" ? -Math.abs(amount)
  : amount; // beginstand mag negatief

export interface CurrentAccountState {
  hasEntries: boolean;
  balance: number; // som van alle niet-ingetrokken bewegingen
  entries: CurrentAccountEntry[]; // alle bewegingen, ook ingetrokken (voor weergave)
}

export function computeCurrentAccount(entries: CurrentAccountEntry[] | undefined | null): CurrentAccountState {
  const all = entries ?? [];
  const balance = all.filter((e) => !e.revoked_at).reduce((s, e) => s + Number(e.amount), 0);
  return { hasEntries: all.length > 0, balance: Math.round(balance * 100) / 100, entries: all };
}

/** Formulering openstaand bedrag. perspective "admin": met naam; "driver": met je/jou. */
export function currentAccountText(balance: number, name: string, perspective: "admin" | "driver"): string {
  const abs = Math.abs(balance);
  const fmt = (v: number) => new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);
  if (Math.abs(balance) < 0.005) return "Vereffend";
  if (balance > 0) return perspective === "admin" ? `${name} is FRADES ${fmt(abs)} verschuldigd` : `Je bent FRADES ${fmt(abs)} verschuldigd`;
  return perspective === "admin" ? `FRADES is ${name} ${fmt(abs)} verschuldigd` : `FRADES is jou ${fmt(abs)} verschuldigd`;
}

/**
 * Notitie tussen haakjes naast het saldo, bv. "(rekening courant: vereffend)".
 * Leegt (null) zolang er geen bewegingen zijn, zodat er geen haakjes verschijnen.
 */
export function currentAccountNote(state: CurrentAccountState, name: string, perspective: "admin" | "driver"): string | null {
  if (!state.hasEntries) return null;
  const text = currentAccountText(state.balance, name, perspective);
  // Alleen het begin van een eigen zin wordt klein; namen en FRADES blijven zoals ze zijn.
  const inner = text === "Vereffend" ? "vereffend" : text.startsWith("Je ") ? `je${text.slice(2)}` : text;
  return `rekening courant: ${inner}`;
}
