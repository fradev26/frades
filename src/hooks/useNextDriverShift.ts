import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { detectShifts, filterPersonalGrid, type GridState, type Shift } from "@/lib/shiftDetection";
import type { DriverAvailability } from "@/hooks/useDriverAvailability";

const DAY_LABELS_NL: Record<number, string> = {
  0: "Zondag", 1: "Maandag", 2: "Dinsdag", 3: "Woensdag",
  4: "Donderdag", 5: "Vrijdag", 6: "Zaterdag",
};

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

export interface NextShiftInfo {
  dayOfWeek: number;
  dayLabel: string;
  startHour: number;
  endHour: number;
  endDayOfWeek?: number;
  duration: number;
  hoursUntil: number;
  isCurrent: boolean;
}

/** Convert driver_availability rows into a GridState keyed by "dayOfWeek-hour" */
function availabilityToGrid(rows: DriverAvailability[]): GridState {
  const grid: GridState = {};
  for (const row of rows) {
    if (row.day_of_week == null || !row.is_available) continue;
    const start = parseInt(row.start_time.split(":")[0], 10);
    const end = parseInt(row.end_time.split(":")[0], 10);
    for (let h = start; h < end; h++) {
      grid[`${row.day_of_week}-${h}`] = true;
    }
  }
  return grid;
}

/** Find the next (or current) shift relative to now */
function findNextShift(shifts: Shift[], now: Date): NextShiftInfo | null {
  if (shifts.length === 0) return null;

  const currentDay = now.getDay();
  const currentHour = now.getHours();

  // Build absolute position for "now" in the week (Mon=0 index)
  const nowAbs = DAY_ORDER.indexOf(currentDay) * 24 + currentHour;

  let best: { shift: Shift; distance: number; isCurrent: boolean } | null = null;

  for (const shift of shifts) {
    const shiftStartAbs = DAY_ORDER.indexOf(shift.dayOfWeek) * 24 + shift.startHour;
    const endDay = shift.endDayOfWeek ?? shift.dayOfWeek;
    const shiftEndAbs = DAY_ORDER.indexOf(endDay) * 24 + shift.endHour;

    // Check if currently inside this shift
    if (nowAbs >= shiftStartAbs && nowAbs < shiftEndAbs) {
      return {
        dayOfWeek: shift.dayOfWeek,
        dayLabel: DAY_LABELS_NL[shift.dayOfWeek] || "",
        startHour: shift.startHour,
        endHour: shift.endHour,
        endDayOfWeek: shift.endDayOfWeek,
        duration: shift.duration,
        hoursUntil: 0,
        isCurrent: true,
      };
    }

    // Distance to this shift (wrap around week)
    let distance = shiftStartAbs - nowAbs;
    if (distance <= 0) distance += 7 * 24;

    if (!best || distance < best.distance) {
      best = { shift, distance, isCurrent: false };
    }
  }

  if (!best) return null;

  return {
    dayOfWeek: best.shift.dayOfWeek,
    dayLabel: DAY_LABELS_NL[best.shift.dayOfWeek] || "",
    startHour: best.shift.startHour,
    endHour: best.shift.endHour,
    endDayOfWeek: best.shift.endDayOfWeek,
    duration: best.shift.duration,
    hoursUntil: best.distance,
    isCurrent: false,
  };
}

export const useNextDriverShift = (driverId: string | null, vehicleId: string | null) => {
  // Fetch availability for ALL drivers on the same vehicle
  const { data: allAvailability } = useQuery({
    queryKey: ["vehicle-drivers-availability", vehicleId],
    queryFn: async () => {
      if (!vehicleId) return { drivers: [] as string[], rows: [] as DriverAvailability[] };

      // Get all driver IDs for this vehicle
      const { data: drivers } = await supabase
        .from("drivers")
        .select("id")
        .eq("vehicle_id", vehicleId);

      const driverIds = (drivers || []).map(d => d.id);
      if (driverIds.length === 0) return { drivers: driverIds, rows: [] };

      const { data: rows } = await supabase
        .from("driver_availability")
        .select("*")
        .in("driver_id", driverIds)
        .eq("is_recurring", true)
        .eq("is_available", true);

      return { drivers: driverIds, rows: (rows || []) as DriverAvailability[] };
    },
    enabled: !!vehicleId && !!driverId,
  });

  const nextShift = useMemo(() => {
    if (!allAvailability || !driverId) return null;

    const { drivers: allDriverIds, rows } = allAvailability;

    // Build grids per driver
    const grids: Record<string, GridState> = {};
    for (const id of allDriverIds) {
      grids[id] = availabilityToGrid(rows.filter(r => r.driver_id === id));
    }

    // Filter out shared (purple) hours
    const personalGrid = filterPersonalGrid(driverId, grids, allDriverIds);
    const shifts = detectShifts(personalGrid);

    return findNextShift(shifts, new Date());
  }, [allAvailability, driverId]);

  return nextShift;
};
