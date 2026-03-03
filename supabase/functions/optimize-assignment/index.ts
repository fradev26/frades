import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getEffectiveDuration } from "../_shared/booking-helpers.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/**
 * Smart Driver Assignment / Bezettingsoptimalisatie
 * 
 * Uses calendar_entries as the single source of truth for conflict detection.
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

    const body = await req.json();
    const {
      ride_id,
      pickup_lat,
      pickup_lng,
      pickup_time,
      estimated_duration_minutes = 60,
      booking_mode = "route",
      hourly_duration = null,
      passengers = 1,
      auto_assign = false,
    } = body;

    if (!pickup_time) {
      return new Response(
        JSON.stringify({ error: "pickup_time is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const pickupDate = new Date(pickup_time);
    const dayOfWeek = pickupDate.getDay();
    const pickupTimeStr = pickupDate.toTimeString().slice(0, 5);
    const effectiveDuration = getEffectiveDuration(estimated_duration_minutes, booking_mode, hourly_duration);
    const endTime = new Date(pickupDate.getTime() + effectiveDuration * 60 * 1000);
    const endTimeWithBuffer = new Date(endTime.getTime() + 15 * 60 * 1000);

    // Fetch all non-offline drivers
    const { data: drivers, error: driversError } = await supabase
      .from("drivers")
      .select(`
        id, profile_id, status, current_lat, current_lng, vehicle_id, rating, total_rides,
        profiles:profile_id (full_name),
        vehicles:vehicle_id (id, model, brand, seats, status, home_base)
      `)
      .neq("status", "offline");

    if (driversError) throw driversError;

    // Fetch availability for the day
    const { data: availability } = await supabase
      .from("driver_availability")
      .select("*")
      .eq("day_of_week", dayOfWeek)
      .eq("is_recurring", true)
      .eq("is_available", true);

    // Fetch calendar_entries that could conflict (source of truth)
    const { data: calendarConflicts } = await supabase
      .from("calendar_entries")
      .select("id, vehicle_id, start_time, end_time")
      .lt("start_time", endTimeWithBuffer.toISOString())
      .gt("end_time", pickupDate.toISOString());

    // Build set of busy vehicle IDs
    const busyVehicleIds = new Set(
      (calendarConflicts || []).map((c: { vehicle_id: string }) => c.vehicle_id)
    );

    // Also check rides directly for driver conflicts (driver may drive different vehicles)
    const dayStart = new Date(pickupDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(pickupDate);
    dayEnd.setHours(23, 59, 59, 999);

    const { data: existingRides } = await supabase
      .from("rides")
      .select("id, driver_id, vehicle_id, pickup_time, estimated_duration_minutes, booking_mode, hourly_duration")
      .gte("pickup_time", dayStart.toISOString())
      .lte("pickup_time", dayEnd.toISOString())
      .in("status", ["pending", "accepted", "in_progress"]);

    // Score each driver
    // deno-lint-ignore no-explicit-any
    const scoredDrivers = (drivers || []).map((driver: any) => {
      let score = 0;
      const reasons: string[] = [];
      const issues: string[] = [];

      // 1. Availability check
      // deno-lint-ignore no-explicit-any
      const driverAvail = (availability || []).filter((a: any) => a.driver_id === driver.id);
      // deno-lint-ignore no-explicit-any
      const isAvailable = driverAvail.some((a: any) => {
        return a.start_time <= pickupTimeStr && a.end_time >= pickupTimeStr;
      });

      if (isAvailable) {
        score += 20;
        reasons.push("Beschikbaar op dit tijdstip");
      } else if (driverAvail.length === 0) {
        score += 5;
        reasons.push("Geen rooster ingesteld");
      } else {
        issues.push("Niet beschikbaar op dit tijdstip");
        score -= 50;
      }

      // 2. Proximity
      let distanceKm = null;
      if (pickup_lat && pickup_lng && driver.current_lat && driver.current_lng) {
        distanceKm = haversine(
          pickup_lat, pickup_lng,
          Number(driver.current_lat), Number(driver.current_lng)
        );
        const proximityScore = Math.max(0, 25 - distanceKm);
        score += proximityScore;
        reasons.push(`${distanceKm.toFixed(1)} km afstand`);
      }

      // 3. Vehicle suitability
      // deno-lint-ignore no-explicit-any
      const vehicle = driver.vehicles as any;
      if (!vehicle) {
        issues.push("Geen voertuig toegewezen");
        score -= 30;
      } else if (vehicle.seats < passengers) {
        issues.push(`Te weinig zitplaatsen (${vehicle.seats}/${passengers})`);
        score -= 20;
      } else {
        score += 10;
        if (vehicle.status === "available") score += 5;
      }

      // 4. Conflict detection via calendar_entries (source of truth)
      const vehicleHasConflict = driver.vehicle_id && busyVehicleIds.has(driver.vehicle_id);
      
      // Also check driver-level conflicts from rides
      // deno-lint-ignore no-explicit-any
      const driverRides = (existingRides || []).filter((r: any) => r.driver_id === driver.id);
      // deno-lint-ignore no-explicit-any
      const driverHasConflict = driverRides.some((r: any) => {
        const rideStart = new Date(r.pickup_time);
        const rideDuration = getEffectiveDuration(r.estimated_duration_minutes, r.booking_mode, r.hourly_duration);
        const rideEnd = new Date(rideStart.getTime() + (rideDuration + 15) * 60 * 1000);
        return pickupDate < rideEnd && endTime > rideStart;
      });

      if (vehicleHasConflict || driverHasConflict) {
        issues.push("Tijdsconflict met andere rit");
        score -= 40;
      } else {
        score += 15;
        reasons.push("Geen conflicten");
      }

      // 5. Workload balancing
      const todayRideCount = driverRides.length;
      score += Math.max(0, 10 - todayRideCount * 2);
      if (todayRideCount > 0) {
        reasons.push(`${todayRideCount} rit(ten) vandaag`);
      }

      // 6. Rating bonus
      const rating = Number(driver.rating) || 5;
      score += rating * 2;

      return {
        driver_id: driver.id,
        // deno-lint-ignore no-explicit-any
        driver_name: (driver.profiles as any)?.full_name || "Onbekend",
        vehicle_id: driver.vehicle_id,
        vehicle: vehicle ? `${vehicle.brand || ""} ${vehicle.model}`.trim() : null,
        vehicle_seats: vehicle?.seats || 0,
        distance_km: distanceKm ? Math.round(distanceKm * 10) / 10 : null,
        score: Math.round(score),
        reasons,
        issues,
        is_suitable: score > 0 && issues.length === 0,
      };
    });

    // Sort by score descending
    // deno-lint-ignore no-explicit-any
    scoredDrivers.sort((a: any, b: any) => b.score - a.score);

    // Auto-assign if requested
    let assigned = null;
    if (auto_assign && ride_id && scoredDrivers.length > 0 && scoredDrivers[0].is_suitable) {
      const best = scoredDrivers[0];
      const { error: assignError } = await supabase
        .from("rides")
        .update({
          driver_id: best.driver_id,
          vehicle_id: best.vehicle_id,
          status: "accepted",
        })
        .eq("id", ride_id);

      if (!assignError) {
        assigned = best;
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        suggestions: scoredDrivers.slice(0, 5),
        best_match: scoredDrivers[0] || null,
        assigned,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Optimization error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}
