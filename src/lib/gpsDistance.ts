/**
 * Pure TypeScript mirror of the SQL function public.ride_gps_distance_calc.
 * Keep both in sync: same thresholds, same rules.
 */
export interface TrackPoint {
  lat: number;
  lng: number;
  accuracy_m: number | null;
  recorded_at: Date | string;
}

export interface GpsDistanceResult {
  km: number;
  valid: boolean;
  reason: string;
  points: number;
}

export const MAX_ACCURACY_M = 50;
export const MAX_SPEED_KMH = 200;
export const MAX_GAP_S = 180;
export const MIN_POINTS = 5;
export const MIN_COVERAGE = 0.8;

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const a =
    Math.sin(r(lat2 - lat1) / 2) ** 2 +
    Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lng2 - lng1) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
}

const round3 = (n: number) => Math.round(n * 1000) / 1000;

export function computeGpsDistance(
  points: TrackPoint[],
  startedAt: Date | string | null,
  endAt: Date | string | null = new Date(),
): GpsDistanceResult {
  const pts = points
    .filter((p) => p.accuracy_m != null && p.accuracy_m <= MAX_ACCURACY_M)
    .map((p) => ({ ...p, t: new Date(p.recorded_at).getTime() }))
    .sort((a, b) => a.t - b.t);

  let n = 0, total = 0, maxGap = 0;
  let first: (typeof pts)[number] | null = null;
  let prev: (typeof pts)[number] | null = null;

  for (const p of pts) {
    if (!prev) { first = prev = p; n = 1; continue; }
    const dt = (p.t - prev.t) / 1000;
    const seg = haversineKm(prev.lat, prev.lng, p.lat, p.lng);
    if (dt <= 0 || seg / (dt / 3600) > MAX_SPEED_KMH) continue; // jump
    if (dt > maxGap) maxGap = dt;
    total += seg;
    prev = p;
    n++;
  }

  if (n < MIN_POINTS || !first || !prev) {
    return { km: round3(total), valid: false, reason: "Te weinig GPS-punten", points: n };
  }
  const straight = haversineKm(first.lat, first.lng, prev.lat, prev.lng);
  const startMs = startedAt ? new Date(startedAt).getTime() : NaN;
  const endMs = new Date(endAt ?? new Date()).getTime();
  const span = (endMs - startMs) / 1000;
  const coverage = !isFinite(span) || span <= 0 ? 0 : (prev.t - first.t) / 1000 / span;

  let reason = "ok", valid = true;
  if (maxGap > MAX_GAP_S) { valid = false; reason = "Gat in GPS-gegevens groter dan 3 minuten"; }
  else if (!startedAt) { valid = false; reason = "Vertrektijdstip ontbreekt"; }
  else if (coverage < MIN_COVERAGE) { valid = false; reason = "GPS dekt minder dan 80% van de rit"; }
  else if (total + 1e-9 < straight) { valid = false; reason = "Afstand kleiner dan rechte lijn"; }
  return { km: round3(total), valid, reason, points: n };
}
