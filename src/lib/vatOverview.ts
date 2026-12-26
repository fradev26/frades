// BTW on the revenue of a quarter, per activity: taxi 6%, everything else 21%. Only BTW on sales, nothing deductible.
import { ACTIVITIES } from "./activities";
import type { ApexLine } from "./companyOverview";
import { VAT_RATE, externalForMonth, type ProfExternal } from "./profitability";

export interface VatRow { label: string; rate: number; excl: number; vat: number; incl: number }
const fromIncl = (label: string, rate: number, incl: number): VatRow => ({ label, rate, incl, excl: incl / (1 + rate), vat: incl - incl / (1 + rate) });
const fromExcl = (label: string, rate: number, excl: number): VatRow => ({ label, rate, excl, vat: excl * rate, incl: excl * (1 + rate) });

/** Rides and Uber receipts are stored incl. BTW, all other revenue excl. BTW. */
export function vatRows({ ridesIncl, uberIncl, apex, external, monthKeys }: {
  ridesIncl: number; uberIncl: number; apex: ApexLine[]; external: ProfExternal[]; monthKeys: string[];
}): VatRow[] {
  const tracker = external.reduce((s, e) => s + monthKeys.reduce((t, k) => t + externalForMonth(e, k), 0), 0);
  const manual = (brand: string) => apex.filter((l) => l.brand === brand && monthKeys.includes(l.monthKey)).reduce((s, l) => s + l.amount, 0);
  return [
    fromIncl("Taxi · eigen ritten", VAT_RATE, ridesIncl),
    fromIncl("Taxi · Uber", VAT_RATE, uberIncl),
    ...ACTIVITIES.filter((a) => a.id !== "Taxi").map((a) => fromExcl(a.label, a.vatRate, manual(a.id) + (a.id === "Tracker" ? tracker : 0))),
  ];
}
export const vatTotal = (rows: VatRow[], rate?: number) =>
  rows.filter((r) => rate === undefined || r.rate === rate).reduce((t, r) => ({ excl: t.excl + r.excl, vat: t.vat + r.vat, incl: t.incl + r.incl }), { excl: 0, vat: 0, incl: 0 });
