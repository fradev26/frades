// Kilometerstanden bij dagontvangsten: validatie en continuïteitscontrole per wagen.
export const KM_REQUIRED_FROM = "2026-11-01";
export const KM_DAY_WARNING = 1000;

export const kmRequired = (date: string) => date >= KM_REQUIRED_FROM;

export const parseKm = (raw: string): number | null => {
  const s = raw.replace(/[\s.]/g, "").replace(",", ".");
  if (!s) return null;
  const n = Number(s);
  return isFinite(n) && n >= 0 ? n : null;
};

export interface OdometerCheck { km: number | null; error: string | null; warning: string | null }
/** Begin/einde zijn optioneel vóór KM_REQUIRED_FROM; samen ingevuld moet einde > begin. */
export function checkOdometer(start: number | null, end: number | null, date: string, required = kmRequired(date)): OdometerCheck {
  if (start == null && end == null) return { km: null, error: required ? "Kilometerstand begin en einde zijn verplicht" : null, warning: null };
  if (start == null || end == null) return { km: null, error: "Vul zowel de kilometerstand begin als einde in", warning: null };
  if (end <= start) return { km: null, error: "Kilometerstand einde moet groter zijn dan begin", warning: null };
  const km = end - start;
  return { km, error: null, warning: km > KM_DAY_WARNING ? `${Math.round(km)} km op één dag – klopt dit?` : null };
}

export interface OdoReceipt { id: string; driver_id: string; date: string; vehicle_id: string | null; odometer_start: number | null; odometer_end: number | null; created_at?: string }
export interface KmGap { vehicle_id: string; km: number; from: OdoReceipt; to: OdoReceipt }

/** Gaps between consecutive shifts on the same vehicle; these km belong to nobody. */
export function continuityGaps(receipts: OdoReceipt[]): KmGap[] {
  const gaps: KmGap[] = [];
  const byVehicle = new Map<string, OdoReceipt[]>();
  for (const r of receipts) {
    if (!r.vehicle_id || r.odometer_start == null || r.odometer_end == null) continue;
    byVehicle.set(r.vehicle_id, [...(byVehicle.get(r.vehicle_id) ?? []), r]);
  }
  for (const [vehicle_id, list] of byVehicle) {
    const sorted = [...list].sort((a, b) => Number(a.odometer_start) - Number(b.odometer_start) || a.date.localeCompare(b.date));
    for (let i = 1; i < sorted.length; i++) {
      const km = Number(sorted[i].odometer_start) - Number(sorted[i - 1].odometer_end);
      if (Math.abs(km) > 0) gaps.push({ vehicle_id, km, from: sorted[i - 1], to: sorted[i] });
    }
  }
  return gaps;
}
