import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface ConflictingRide {
  id: string;
  pickup_time: string;
  pickup_location: string;
  dropoff_location: string;
  vehicle_id: string;
  customer_name: string | null;
}

export interface ReassignmentResult {
  conflictingRides: ConflictingRide[];
  reassignedCount: number;
  failedCount: number;
  failedRides: ConflictingRide[];
}

/**
 * Check if a time falls within availability slots
 */
const isTimeInSlots = (
  time: string,
  dayOfWeek: number,
  slots: { dayOfWeek: number; startTime: string; endTime: string }[]
): boolean => {
  return slots.some(
    (slot) =>
      slot.dayOfWeek === dayOfWeek &&
      time >= slot.startTime &&
      time < slot.endTime
  );
};

/**
 * Find an alternative vehicle with available drivers for a given ride time
 */
const findAlternativeVehicle = async (
  pickupTime: Date,
  excludeVehicleId: string,
  requiredSeats: number = 1
): Promise<string | null> => {
  const dayOfWeek = pickupTime.getDay();
  const time = pickupTime.toTimeString().slice(0, 5); // HH:MM
  const dateStr = pickupTime.toISOString().split("T")[0];

  // Get all available vehicles except the excluded one
  const { data: vehicles, error: vehiclesError } = await supabase
    .from("vehicles")
    .select("id, seats")
    .eq("status", "available")
    .neq("id", excludeVehicleId)
    .gte("seats", requiredSeats)
    .order("seats", { ascending: true });

  if (vehiclesError || !vehicles?.length) return null;

  // Get all drivers with their vehicle assignments
  const { data: drivers, error: driversError } = await supabase
    .from("drivers")
    .select("id, vehicle_id")
    .in(
      "vehicle_id",
      vehicles.map((v) => v.id)
    );

  if (driversError || !drivers?.length) return null;

  const driverIds = drivers.map((d) => d.id);

  // Get recurring availability for this day
  const { data: availability, error: availError } = await supabase
    .from("driver_availability")
    .select("driver_id, start_time, end_time, is_available")
    .in("driver_id", driverIds)
    .eq("day_of_week", dayOfWeek)
    .eq("is_recurring", true)
    .eq("is_available", true);

  if (availError) return null;

  // Get exceptions for this specific date
  const { data: exceptions, error: exceptError } = await supabase
    .from("driver_availability")
    .select("driver_id, start_time, end_time, is_available")
    .in("driver_id", driverIds)
    .eq("specific_date", dateStr)
    .eq("is_recurring", false);

  if (exceptError) return null;

  // Build a set of driver IDs that are available at this time
  const availableDriverIds = new Set<string>();

  (availability || []).forEach((slot) => {
    if (time >= slot.start_time && time <= slot.end_time) {
      availableDriverIds.add(slot.driver_id);
    }
  });

  // Apply exceptions
  (exceptions || []).forEach((exc) => {
    if (time >= exc.start_time && time <= exc.end_time) {
      if (exc.is_available) {
        availableDriverIds.add(exc.driver_id);
      } else {
        availableDriverIds.delete(exc.driver_id);
      }
    }
  });

  // Find a vehicle with an available driver
  for (const vehicle of vehicles) {
    const hasAvailableDriver = drivers.some(
      (d) => d.vehicle_id === vehicle.id && availableDriverIds.has(d.id)
    );
    if (hasAvailableDriver) {
      return vehicle.id;
    }
  }

  return null;
};

/**
 * Find rides that conflict with the new availability slots
 */
export const findConflictingRides = async (
  vehicleId: string,
  newSlots: { dayOfWeek: number; startTime: string; endTime: string }[]
): Promise<ConflictingRide[]> => {
  // Get all pending/accepted rides for this vehicle
  const { data: rides, error } = await supabase
    .from("rides")
    .select("id, pickup_time, pickup_location, dropoff_location, vehicle_id, customer_name")
    .eq("vehicle_id", vehicleId)
    .in("status", ["pending", "accepted"])
    .gte("pickup_time", new Date().toISOString());

  if (error || !rides) return [];

  // Filter rides that fall outside the new availability
  return rides.filter((ride) => {
    const pickupDate = new Date(ride.pickup_time);
    const dayOfWeek = pickupDate.getDay();
    const time = pickupDate.toTimeString().slice(0, 5);

    // If no slots defined, all rides conflict
    if (newSlots.length === 0) return true;

    // Check if ride time is NOT within any slot
    return !isTimeInSlots(time, dayOfWeek, newSlots);
  });
};

/**
 * Reassign conflicting rides to alternative vehicles
 */
export const reassignConflictingRides = async (
  vehicleId: string,
  newSlots: { dayOfWeek: number; startTime: string; endTime: string }[]
): Promise<ReassignmentResult> => {
  const conflictingRides = await findConflictingRides(vehicleId, newSlots);

  if (conflictingRides.length === 0) {
    return {
      conflictingRides: [],
      reassignedCount: 0,
      failedCount: 0,
      failedRides: [],
    };
  }

  let reassignedCount = 0;
  const failedRides: ConflictingRide[] = [];

  for (const ride of conflictingRides) {
    const pickupDate = new Date(ride.pickup_time);
    const alternativeVehicleId = await findAlternativeVehicle(
      pickupDate,
      vehicleId
    );

    if (alternativeVehicleId) {
      // Reassign the ride to the alternative vehicle
      const { error } = await supabase
        .from("rides")
        .update({ vehicle_id: alternativeVehicleId })
        .eq("id", ride.id);

      if (!error) {
        reassignedCount++;
        console.log(`Ride ${ride.id} reassigned to vehicle ${alternativeVehicleId}`);
      } else {
        console.error(`Failed to reassign ride ${ride.id}:`, error);
        failedRides.push(ride);
      }
    } else {
      // No alternative vehicle available
      failedRides.push(ride);
      console.warn(`No alternative vehicle found for ride ${ride.id}`);
    }
  }

  return {
    conflictingRides,
    reassignedCount,
    failedCount: failedRides.length,
    failedRides,
  };
};

/**
 * Handle ride reassignment and show appropriate toasts
 */
export const handleRideReassignment = async (
  vehicleId: string,
  newSlots: { dayOfWeek: number; startTime: string; endTime: string }[]
): Promise<ReassignmentResult> => {
  const result = await reassignConflictingRides(vehicleId, newSlots);

  if (result.conflictingRides.length === 0) {
    return result;
  }

  if (result.reassignedCount > 0 && result.failedCount === 0) {
    toast.success(
      `${result.reassignedCount} rit${result.reassignedCount > 1 ? "ten" : ""} automatisch hertoegewezen`
    );
  } else if (result.reassignedCount > 0 && result.failedCount > 0) {
    toast.warning(
      `${result.reassignedCount} rit${result.reassignedCount > 1 ? "ten" : ""} hertoegewezen, ${result.failedCount} kon niet worden hertoegewezen`
    );
  } else if (result.failedCount > 0) {
    toast.error(
      `${result.failedCount} rit${result.failedCount > 1 ? "ten" : ""} kon niet worden hertoegewezen (geen beschikbare wagen)`
    );
  }

  return result;
};
