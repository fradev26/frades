/**
 * Shared booking helpers for edge functions.
 * Single source of truth for driver finding, user management, and conflict detection.
 */

// deno-lint-ignore no-explicit-any
type SupabaseClient = any;

/**
 * Haversine distance in km between two coordinates.
 */
export const haversineDistanceKm = (
  lat1: number, lng1: number, lat2: number, lng2: number
): number => {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

/**
 * Calculate estimated travel time from the nearest hub to the pickup location.
 * Uses haversine × 1.3 road factor at 60 km/h average speed.
 * Returns estimated minutes, or 0 if no hubs / no coordinates.
 */
export const calculateHubTravelTime = async (
  supabaseClient: SupabaseClient,
  pickupLat: number | null,
  pickupLng: number | null
): Promise<number> => {
  if (!pickupLat || !pickupLng) return 0;

  const { data: hubs } = await supabaseClient
    .from("hub_locations")
    .select("lat, lng")
    .eq("is_active", true);

  if (!hubs || hubs.length === 0) return 0;

  let minDistKm = Infinity;
  for (const hub of hubs) {
    const d = haversineDistanceKm(hub.lat, hub.lng, pickupLat, pickupLng);
    if (d < minDistKm) minDistKm = d;
  }

  // Road factor 1.3, average speed 60 km/h
  const travelMinutes = Math.round((minDistKm * 1.3) / 60 * 60);
  return Math.max(0, travelMinutes);
};

/**
 * Check if a given time falls in rush hour (weekdays 07-09, 16-19).
 */
export const isRushHour = (date: Date): boolean => {
  const day = date.getDay();
  if (day === 0 || day === 6) return false;
  const hour = date.getHours();
  return (hour >= 7 && hour < 9) || (hour >= 16 && hour < 19);
};

/**
 * Get traffic multiplier: 1.35 during rush hour, 1.15 otherwise.
 */
export const getTrafficMultiplier = (date: Date): number => {
  return isRushHour(date) ? 1.35 : 1.15;
};

/**
 * Calculate actual route time using OpenRouteService API (with fallback to haversine).
 * Takes traffic into account based on pickup_time.
 * Returns { distance_km, duration_minutes } or null if no coords.
 */
export const calculateActualRouteTime = async (
  pickupLat: number | null,
  pickupLng: number | null,
  dropoffLat: number | null,
  dropoffLng: number | null,
  pickupTime: string | null,
  stops: { lat: number; lng: number }[] = []
): Promise<{ distance_km: number; duration_minutes: number } | null> => {
  if (!pickupLat || !pickupLng || !dropoffLat || !dropoffLng) return null;

  const checkTime = pickupTime ? new Date(pickupTime) : new Date();
  const trafficMultiplier = getTrafficMultiplier(checkTime);

  // Build coordinates array [pickup, ...stops, dropoff] in ORS [lng, lat] format
  const coordinates: number[][] = [
    [pickupLng, pickupLat],
    ...stops.map(s => [s.lng, s.lat]),
    [dropoffLng, dropoffLat],
  ];

  const apiKey = Deno.env.get("OPENROUTESERVICE_API_KEY");

  if (apiKey) {
    try {
      const orsResponse = await fetch(
        "https://api.openrouteservice.org/v2/directions/driving-car",
        {
          method: "POST",
          headers: {
            "Authorization": apiKey,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ coordinates, units: "km" }),
        }
      );

      if (orsResponse.ok) {
        const orsData = await orsResponse.json();
        const route = orsData.routes?.[0];
        if (route) {
          const summaryDistance = route.summary.distance;
          const distance_km = summaryDistance > 1000
            ? Math.round((summaryDistance / 1000) * 10) / 10
            : Math.round(summaryDistance * 10) / 10;
          const baseDuration = Math.round(route.summary.duration / 60);
          const duration_minutes = Math.round(baseDuration * trafficMultiplier);

          console.log(`ORS route: ${distance_km}km, ${baseDuration}min base × ${trafficMultiplier} = ${duration_minutes}min`);
          return { distance_km, duration_minutes };
        }
      } else {
        const errText = await orsResponse.text();
        console.error("ORS API error:", orsResponse.status, errText);
      }
    } catch (err) {
      console.error("ORS API call failed:", err);
    }
  }

  // Fallback: haversine × 1.3 road factor, 50 km/h average
  let totalDist = 0;
  const allCoords = [
    { lat: pickupLat, lng: pickupLng },
    ...stops,
    { lat: dropoffLat, lng: dropoffLng },
  ];
  for (let i = 0; i < allCoords.length - 1; i++) {
    totalDist += haversineDistanceKm(
      allCoords[i].lat, allCoords[i].lng,
      allCoords[i + 1].lat, allCoords[i + 1].lng
    ) * 1.3;
  }
  const baseDuration = Math.round((totalDist / 50) * 60);
  const duration_minutes = Math.round(baseDuration * trafficMultiplier);
  console.log(`Fallback route: ${Math.round(totalDist * 10) / 10}km, ${duration_minutes}min (traffic ×${trafficMultiplier})`);
  return {
    distance_km: Math.round(totalDist * 10) / 10,
    duration_minutes,
  };
};

/**
 * Generate a random password for auto-created accounts.
 */
export const generateRandomPassword = (): string => {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
  let password = "";
  for (let i = 0; i < 16; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
};

/**
 * Ensure a user exists in auth. Creates one with a random password if not found.
 * Returns the user ID and whether a new user was created.
 */
export const ensureUserExists = async (
  supabaseAdmin: SupabaseClient,
  email: string,
  phone: string | null
): Promise<{ userId: string; isNewUser: boolean }> => {
  const { data: existingUsers, error: listError } = await supabaseAdmin.auth.admin.listUsers();
  if (listError) throw listError;

  const existingUser = existingUsers?.users?.find(
    // deno-lint-ignore no-explicit-any
    (u: any) => u.email?.toLowerCase() === email.toLowerCase()
  );

  if (existingUser) {
    return { userId: existingUser.id, isNewUser: false };
  }

  const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password: generateRandomPassword(),
    email_confirm: true,
    user_metadata: { phone },
  });

  if (createError) throw createError;

  // Send password reset so user can set own password
  await supabaseAdmin.auth.admin.generateLink({ type: "recovery", email }).catch(() => {});

  return { userId: newUser.user.id, isNewUser: true };
};

/**
 * Check if a vehicle has a conflict in calendar_entries for the given time window.
 * Returns true if there IS a conflict (vehicle is busy).
 */
export const hasVehicleConflict = async (
  supabaseClient: SupabaseClient,
  vehicleId: string,
  startTime: string,
  durationMinutes: number,
  bufferMinutes: number = 15
): Promise<boolean> => {
  const start = new Date(startTime);
  const end = new Date(start.getTime() + (durationMinutes + bufferMinutes) * 60 * 1000);

  // Find overlapping calendar entries for this vehicle
  const { data: conflicts } = await supabaseClient
    .from("calendar_entries")
    .select("id")
    .eq("vehicle_id", vehicleId)
    .lt("start_time", end.toISOString())
    .gt("end_time", start.toISOString())
    .limit(1);

  return (conflicts?.length || 0) > 0;
};

/**
 * Check if a specific driver has a conflict via calendar_entries
 * (checks all vehicles the driver is assigned to).
 */
export const hasDriverConflict = async (
  supabaseClient: SupabaseClient,
  driverId: string,
  startTime: string,
  durationMinutes: number,
  bufferMinutes: number = 15
): Promise<boolean> => {
  const start = new Date(startTime);
  const end = new Date(start.getTime() + (durationMinutes + bufferMinutes) * 60 * 1000);

  // Get rides assigned to this driver that overlap
  const { data: driverRides } = await supabaseClient
    .from("rides")
    .select("id")
    .eq("driver_id", driverId)
    .in("status", ["pending", "accepted", "in_progress"])
    .lt("pickup_time", end.toISOString())
    .limit(1);

  // Also check calendar_entries for the driver's vehicle
  const { data: driver } = await supabaseClient
    .from("drivers")
    .select("vehicle_id")
    .eq("id", driverId)
    .single();

  if (driver?.vehicle_id) {
    const vehicleConflict = await hasVehicleConflict(
      supabaseClient, driver.vehicle_id, startTime, durationMinutes, bufferMinutes
    );
    if (vehicleConflict) return true;
  }

  return (driverRides?.length || 0) > 0;
};

/**
 * Helper to check if a time string (HH:MM) falls within a slot.
 */
const isTimeInSlot = (time: string, start: string, end: string): boolean => {
  const t = parseInt(time.split(":")[0]) * 60 + parseInt(time.split(":")[1]);
  const s = parseInt(start.split(":")[0]) * 60 + parseInt(start.split(":")[1]);
  let e = parseInt(end.split(":")[0]) * 60 + parseInt(end.split(":")[1]);
  if (end.startsWith("24:")) e = 24 * 60;
  return t >= s && t < e;
};

/**
 * Calculate the effective duration for a ride (including hourly bookings).
 */
export const getEffectiveDuration = (
  estimatedDurationMinutes: number | null,
  bookingMode: string | null,
  hourlyDuration: number | null
): number => {
  return Math.max(
    estimatedDurationMinutes || 60,
    bookingMode === "hourly" && hourlyDuration ? hourlyDuration * 60 : 0
  );
};

/**
 * Find an available driver for a vehicle at a given time.
 * Checks both schedule availability AND calendar_entries conflicts.
 */
export const findAvailableDriver = async (
  supabaseClient: SupabaseClient,
  vehicleId: string,
  pickupTime: string,
  durationMinutes: number = 60
): Promise<string | null> => {
  const pickupDate = new Date(pickupTime);
  const dayOfWeek = pickupDate.getDay();
  const timeStr = pickupDate.toTimeString().substring(0, 5); // HH:MM
  const dateStr = pickupDate.toISOString().split("T")[0];

  // 1. Check vehicle conflict first — if vehicle is busy, no driver can use it
  const vehicleBusy = await hasVehicleConflict(supabaseClient, vehicleId, pickupTime, durationMinutes);
  if (vehicleBusy) {
    console.log("Vehicle", vehicleId, "has a calendar conflict at", pickupTime);
    return null;
  }

  // 2. Get drivers assigned to this vehicle
  const { data: drivers } = await supabaseClient
    .from("drivers")
    .select("id")
    .eq("vehicle_id", vehicleId);

  if (!drivers || drivers.length === 0) {
    console.log("No drivers found for vehicle:", vehicleId);
    return null;
  }

  const driverIds = drivers.map((d: { id: string }) => d.id);

  // 3. Check schedule availability
  const { data: recurring } = await supabaseClient
    .from("driver_availability")
    .select("driver_id, start_time, end_time")
    .in("driver_id", driverIds)
    .eq("day_of_week", dayOfWeek)
    .eq("is_recurring", true)
    .eq("is_available", true);

  const { data: exceptions } = await supabaseClient
    .from("driver_availability")
    .select("driver_id, start_time, end_time, is_available")
    .in("driver_id", driverIds)
    .eq("specific_date", dateStr)
    .eq("is_recurring", false);

  const available = new Set<string>();
  (recurring || []).forEach((slot: { driver_id: string; start_time: string; end_time: string }) => {
    if (isTimeInSlot(timeStr, slot.start_time, slot.end_time)) available.add(slot.driver_id);
  });
  (exceptions || []).forEach((exc: { driver_id: string; start_time: string; end_time: string; is_available: boolean }) => {
    if (isTimeInSlot(timeStr, exc.start_time, exc.end_time)) {
      if (exc.is_available) available.add(exc.driver_id);
      else available.delete(exc.driver_id);
    }
  });

  const availableDriver = driverIds.find((id: string) => available.has(id));
  console.log("Available driver found:", availableDriver || "none");
  return availableDriver || null;
};

/**
 * Find the best available vehicle + driver for a ride.
 * Scores candidates on: availability, proximity, seat capacity, conflicts, workload.
 * Returns { vehicleId, driverId } or null if none suitable.
 */
export const findBestVehicleAndDriver = async (
  supabaseClient: SupabaseClient,
  pickupTime: string,
  durationMinutes: number,
  passengers: number = 1,
  pickupLat: number | null = null,
  pickupLng: number | null = null
): Promise<{ vehicleId: string; driverId: string } | null> => {
  const pickupDate = new Date(pickupTime);
  const dayOfWeek = pickupDate.getDay();
  const pickupTimeStr = pickupDate.toTimeString().slice(0, 5);
  const dateStr = pickupDate.toISOString().split("T")[0];
  const endTime = new Date(pickupDate.getTime() + durationMinutes * 60 * 1000);
  const endTimeWithBuffer = new Date(endTime.getTime() + 15 * 60 * 1000);

  // 1. Fetch all available vehicles with enough seats
  const { data: vehicles } = await supabaseClient
    .from("vehicles")
    .select("id, seats, model, brand, status")
    .eq("status", "available")
    .gte("seats", passengers);

  if (!vehicles || vehicles.length === 0) {
    console.log("No suitable vehicles found");
    return null;
  }

  // 2. Get calendar conflicts for the time window
  const { data: calendarConflicts } = await supabaseClient
    .from("calendar_entries")
    .select("vehicle_id")
    .lt("start_time", endTimeWithBuffer.toISOString())
    .gt("end_time", pickupDate.toISOString());

  const busyVehicleIds = new Set(
    (calendarConflicts || []).map((c: { vehicle_id: string }) => c.vehicle_id)
  );

  // Filter out busy vehicles
  // deno-lint-ignore no-explicit-any
  const freeVehicles = vehicles.filter((v: any) => !busyVehicleIds.has(v.id));
  if (freeVehicles.length === 0) {
    console.log("All suitable vehicles have calendar conflicts");
    return null;
  }

  // 3. Get all drivers assigned to free vehicles
  const freeVehicleIds = freeVehicles.map((v: { id: string }) => v.id);
  const { data: drivers } = await supabaseClient
    .from("drivers")
    .select("id, vehicle_id, current_lat, current_lng, rating, total_rides")
    .in("vehicle_id", freeVehicleIds)
    .neq("status", "offline");

  if (!drivers || drivers.length === 0) {
    console.log("No drivers available for free vehicles");
    return null;
  }

  const driverIds = drivers.map((d: { id: string }) => d.id);

  // 4. Fetch availability schedules
  const { data: recurring } = await supabaseClient
    .from("driver_availability")
    .select("driver_id, start_time, end_time")
    .in("driver_id", driverIds)
    .eq("day_of_week", dayOfWeek)
    .eq("is_recurring", true)
    .eq("is_available", true);

  const { data: exceptions } = await supabaseClient
    .from("driver_availability")
    .select("driver_id, start_time, end_time, is_available")
    .in("driver_id", driverIds)
    .eq("specific_date", dateStr)
    .eq("is_recurring", false);

  const availableDriverIds = new Set<string>();
  (recurring || []).forEach((slot: { driver_id: string; start_time: string; end_time: string }) => {
    if (isTimeInSlot(pickupTimeStr, slot.start_time, slot.end_time)) availableDriverIds.add(slot.driver_id);
  });
  (exceptions || []).forEach((exc: { driver_id: string; start_time: string; end_time: string; is_available: boolean }) => {
    if (isTimeInSlot(pickupTimeStr, exc.start_time, exc.end_time)) {
      if (exc.is_available) availableDriverIds.add(exc.driver_id);
      else availableDriverIds.delete(exc.driver_id);
    }
  });

  // 5. Fetch today's ride counts for workload balancing
  const dayStart = new Date(pickupDate);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(pickupDate);
  dayEnd.setHours(23, 59, 59, 999);

  const { data: todayRides } = await supabaseClient
    .from("rides")
    .select("driver_id")
    .gte("pickup_time", dayStart.toISOString())
    .lte("pickup_time", dayEnd.toISOString())
    .in("status", ["pending", "accepted", "in_progress"]);

  const rideCountByDriver = new Map<string, number>();
  // deno-lint-ignore no-explicit-any
  (todayRides || []).forEach((r: any) => {
    if (r.driver_id) rideCountByDriver.set(r.driver_id, (rideCountByDriver.get(r.driver_id) || 0) + 1);
  });

  // 6. Score each driver
  // deno-lint-ignore no-explicit-any
  const scored = drivers.map((driver: any) => {
    let score = 0;

    // Schedule availability
    if (availableDriverIds.has(driver.id)) {
      score += 20;
    } else if (availableDriverIds.size === 0 && (recurring || []).length === 0) {
      // No schedules at all — allow with lower score
      score += 5;
    } else {
      score -= 50; // Not available
    }

    // Proximity
    if (pickupLat && pickupLng && driver.current_lat && driver.current_lng) {
      const dist = haversineDistanceKm(
        pickupLat, pickupLng,
        Number(driver.current_lat), Number(driver.current_lng)
      );
      score += Math.max(0, 25 - dist);
    }

    // Workload balancing
    const todayCount = rideCountByDriver.get(driver.id) || 0;
    score += Math.max(0, 10 - todayCount * 2);

    // Rating bonus
    score += (Number(driver.rating) || 5) * 2;

    return { driverId: driver.id, vehicleId: driver.vehicle_id, score };
  });

  // Filter only positive scores and sort
  const suitable = scored.filter((s: { score: number }) => s.score > 0)
    .sort((a: { score: number }, b: { score: number }) => b.score - a.score);

  if (suitable.length === 0) {
    console.log("No suitable driver/vehicle combination found");
    return null;
  }

  const best = suitable[0];
  console.log(`Auto-assigned: vehicle ${best.vehicleId}, driver ${best.driverId}, score ${best.score}`);
  return { vehicleId: best.vehicleId, driverId: best.driverId };
};
