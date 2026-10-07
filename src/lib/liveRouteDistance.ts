import { supabase } from "@/integrations/supabase/client";
import { calculateWithMapKit } from "@/hooks/useRouteCalculation";

type Pt = { lat: number; lng: number };

/** Live MapKit-routeafstand in km tussen twee punten; null als dat niet lukt. */
export async function liveRouteDistanceKm(from: Pt | null, to: Pt | null): Promise<number | null> {
  if (!from || !to) return null;
  try {
    const { data, error } = await supabase.functions.invoke("mapkit-token");
    if (error || !data?.token) return null;
    const r = await Promise.race([
      calculateWithMapKit(from, to, [], data.token as string),
      new Promise<null>((res) => setTimeout(() => res(null), 10_000)),
    ]);
    return r && r.distance_km > 0 ? r.distance_km : null;
  } catch {
    return null;
  }
}
