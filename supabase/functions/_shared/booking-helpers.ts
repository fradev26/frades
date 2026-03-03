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
