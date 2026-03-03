import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { calculateActualRouteTime, calculateHubTravelTime } from "../_shared/booking-helpers.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

/**
 * Recalculate ride durations for upcoming rides (next 24h).
 * Uses ORS with traffic multipliers based on actual pickup times.
 * Triggered nightly by pg_cron.
 */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    // Fetch upcoming rides with coordinates
    const { data: rides, error } = await supabase
      .from("rides")
      .select("id, pickup_lat, pickup_lng, dropoff_lat, dropoff_lng, pickup_time, stops, estimated_duration_minutes, estimated_distance_km, travel_time_from_previous")
      .in("status", ["pending", "accepted"])
      .gte("pickup_time", now.toISOString())
      .lte("pickup_time", tomorrow.toISOString())
      .not("pickup_lat", "is", null)
      .not("dropoff_lat", "is", null);

    if (error) throw error;
    if (!rides || rides.length === 0) {
      console.log("No upcoming rides to recalculate");
      return new Response(
        JSON.stringify({ success: true, updated: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Recalculating ${rides.length} rides`);
    let updated = 0;

    for (const ride of rides) {
      try {
        // Parse stops coordinates
        const stopCoords: { lat: number; lng: number }[] = [];
        if (Array.isArray(ride.stops)) {
          for (const s of ride.stops as { lat?: number; lng?: number }[]) {
            if (s.lat && s.lng) stopCoords.push({ lat: s.lat, lng: s.lng });
          }
        }

        // Calculate actual route time with traffic for this pickup time
        const routeResult = await calculateActualRouteTime(
          ride.pickup_lat, ride.pickup_lng,
          ride.dropoff_lat, ride.dropoff_lng,
          ride.pickup_time,
          stopCoords
        );

        if (!routeResult) continue;

        // Recalculate hub travel time
        const travelTime = await calculateHubTravelTime(
          supabase, ride.pickup_lat, ride.pickup_lng
        );

        // Only update if significantly different (>5 min or >2 km)
        const durationDiff = Math.abs(routeResult.duration_minutes - (ride.estimated_duration_minutes || 0));
        const distanceDiff = Math.abs(routeResult.distance_km - Number(ride.estimated_distance_km || 0));
        const travelDiff = Math.abs(travelTime - (ride.travel_time_from_previous || 0));

        if (durationDiff > 5 || distanceDiff > 2 || travelDiff > 5) {
          const { error: updateError } = await supabase
            .from("rides")
            .update({
              estimated_duration_minutes: routeResult.duration_minutes,
              estimated_distance_km: routeResult.distance_km,
              travel_time_from_previous: travelTime,
            })
            .eq("id", ride.id);

          if (updateError) {
            console.error(`Failed to update ride ${ride.id}:`, updateError);
          } else {
            console.log(`Updated ride ${ride.id}: ${ride.estimated_duration_minutes}min → ${routeResult.duration_minutes}min, hub travel ${ride.travel_time_from_previous}→${travelTime}min`);
            updated++;
          }
        }

        // Rate limit: small delay between ORS calls
        await new Promise(r => setTimeout(r, 200));
      } catch (rideErr) {
        console.error(`Error processing ride ${ride.id}:`, rideErr);
      }
    }

    console.log(`Recalculation complete: ${updated}/${rides.length} rides updated`);

    return new Response(
      JSON.stringify({ success: true, total: rides.length, updated }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Recalculation error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
