// Rides started after this moment by an up-to-date driver app always carry time_source.
export const OLD_APP_CUTOFF = "2026-10-01T12:00:00Z";

export function isOldAppRide(r: { time_source?: string | null; started_at?: string | null }): boolean {
  if (r.time_source) return false;
  if (!r.started_at) return false;
  return new Date(r.started_at).getTime() > new Date(OLD_APP_CUTOFF).getTime();
}
