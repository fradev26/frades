// BTW (6%) on the taxi revenue of a quarter. The other activities are invoiced and stay out of this overview.
import { VAT_RATE } from "./profitability";

export interface VatRow { label: string; excl: number; vat: number; incl: number }
const fromIncl = (label: string, incl: number): VatRow => ({ label, incl, excl: incl / (1 + VAT_RATE), vat: incl - incl / (1 + VAT_RATE) });

/** Rides and Uber receipts are stored incl. BTW. */
export const taxiVatRows = (ridesIncl: number, uberIncl: number): VatRow[] => [fromIncl("Eigen ritten", ridesIncl), fromIncl("Uber", uberIncl)];
export const vatTotal = (rows: VatRow[]): VatRow =>
  rows.reduce((t, r) => ({ ...t, excl: t.excl + r.excl, vat: t.vat + r.vat, incl: t.incl + r.incl }), { label: "Totaal", excl: 0, vat: 0, incl: 0 });
