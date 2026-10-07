export type DistanceSource = "gps" | "route" | "manual";

export interface DistanceInput {
  gps: { valid: boolean; km: number } | null;
  /** Voorgevulde routeafstand (gepland of live berekend), of null. */
  routeKm: number | null;
  /** Wat in het km-veld staat (string, komma toegestaan). */
  enteredKm: string;
}

export type DistanceDecision = { km: number; source: DistanceSource } | { error: string };

export const KM_ERROR = "Geef de gereden kilometers in (groter dan 0, maximaal 1000)";

export const formatKmInput = (km: number) => (Math.round(km * 10) / 10).toString().replace(".", ",");

const parseKm = (v: string) => parseFloat(v.replace(",", "."));

/** GPS > geplande route (ongewijzigd) > manueel. */
export function decideDistance({ gps, routeKm, enteredKm }: DistanceInput): DistanceDecision {
  if (gps?.valid) return { km: gps.km, source: "gps" };
  const v = parseKm(enteredKm);
  if (!(isFinite(v) && v > 0 && v <= 1000)) return { error: KM_ERROR };
  if (routeKm != null && routeKm > 0 && enteredKm.trim() === formatKmInput(routeKm)) {
    return { km: routeKm, source: "route" };
  }
  return { km: Math.round(v * 1000) / 1000, source: "manual" };
}
