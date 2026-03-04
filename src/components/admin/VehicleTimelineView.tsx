import { useMemo } from "react";
import { format, addMinutes } from "date-fns";
import { Car, Clock } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { RideWithDetails } from "@/hooks/useRidesAdmin";
import { VehicleWithDriver } from "@/hooks/useVehicles";

interface VehicleTimelineViewProps {
  rides: RideWithDetails[];
  vehicles: VehicleWithDriver[];
  onRideClick: (ride: RideWithDetails) => void;
}

const BUFFER_MINUTES = 15;
const DEFAULT_DURATION = 60;

interface TimelineBlock {
  ride: RideWithDetails;
  startMinutes: number;
  travelMinutes: number;
  durationMinutes: number;
  bufferMinutes: number;
  hasConflict: boolean;
}

function getMinutesFromMidnight(dateStr: string): number {
  const d = new Date(dateStr);
  return d.getHours() * 60 + d.getMinutes();
}

/**
 * Synchronizes with sync_calendar_entry trigger logic.
 * 
 * Trigger calculation (database):
 * - positioning_time = Haversine distance from nearest hub to pickup
 * - calendar_entry spans from (pickup_time - positioning_time) to (pickup_time + ride_duration + 15min buffer)
 * 
 * UI calculation (this function):
 * - startMinutes = minutes from midnight for pickup_time
 * - travelMinutes = travel_time_from_previous (positioning time from nearest hub)
 * - effective_block_start = startMinutes - travelMinutes (when vehicle must leave to arrive on time)
 * - effective_block_end = startMinutes + durationMinutes + bufferMinutes
 */
function detectConflicts(blocks: TimelineBlock[]): TimelineBlock[] {
  if (blocks.length < 2) return blocks;
  
  // Sort by effective block start (pickup_time - positioning_time), matching trigger order
  const sorted = [...blocks].sort((a, b) => {
    const effectiveStartA = a.startMinutes - a.travelMinutes;
    const effectiveStartB = b.startMinutes - b.travelMinutes;
    return effectiveStartA - effectiveStartB;
  });
  
  // Check each consecutive pair for overlaps
  for (let i = 0; i < sorted.length; i++) {
    const blockA = sorted[i];
    // Block A occupies: [effectiveStartA ... endA]
    // where endA = pickup_time + duration + buffer (positioning already accounted in calculation)
    const effectiveStartA = blockA.startMinutes - blockA.travelMinutes;
    const effectiveEndA = blockA.startMinutes + blockA.durationMinutes + blockA.bufferMinutes;
    
    for (let j = i + 1; j < sorted.length; j++) {
      const blockB = sorted[j];
      // Block B effective start: pickup_time - positioning_time
      const effectiveStartB = blockB.startMinutes - blockB.travelMinutes;
      
      // Conflict if B starts before A ends
      if (effectiveStartB < effectiveEndA) {
        blockA.hasConflict = true;
        blockB.hasConflict = true;
      }
    }
  }
  
  return sorted;
}

export function VehicleTimelineView({ rides, vehicles, onRideClick }: VehicleTimelineViewProps) {
  const { vehicleRows, timeRange, hourLabels } = useMemo(() => {
    // Group rides by vehicle_id
    const grouped = new Map<string | null, RideWithDetails[]>();
    for (const ride of rides) {
      const key = ride.vehicle_id || null;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key)!.push(ride);
    }

    // Build blocks per row
    const rows: { vehicleId: string | null; label: string; color: string | null; blocks: TimelineBlock[] }[] = [];

    // Vehicles with rides first
    const vehiclesWithRides = vehicles.filter(v => grouped.has(v.id));
    const vehiclesWithoutRides = vehicles.filter(v => !grouped.has(v.id) && v.status === "available");

    for (const vehicle of vehiclesWithRides) {
      const rideList = grouped.get(vehicle.id) || [];
      const blocks: TimelineBlock[] = rideList.map(ride => ({
        ride,
        startMinutes: getMinutesFromMidnight(ride.pickup_time),
        travelMinutes: ride.travel_time_from_previous || 0,
        durationMinutes: ride.estimated_duration_minutes || DEFAULT_DURATION,
        bufferMinutes: BUFFER_MINUTES,
        hasConflict: false,
      }));
      rows.push({
        vehicleId: vehicle.id,
        label: vehicle.license_plate,
        color: vehicle.color,
        blocks: detectConflicts(blocks),
      });
    }

    // Empty vehicles
    for (const vehicle of vehiclesWithoutRides) {
      rows.push({ vehicleId: vehicle.id, label: vehicle.license_plate, color: vehicle.color, blocks: [] });
    }

    // Unassigned rides
    const unassigned = grouped.get(null);
    if (unassigned && unassigned.length > 0) {
      const blocks: TimelineBlock[] = unassigned.map(ride => ({
        ride,
        startMinutes: getMinutesFromMidnight(ride.pickup_time),
        travelMinutes: ride.travel_time_from_previous || 0,
        durationMinutes: ride.estimated_duration_minutes || DEFAULT_DURATION,
        bufferMinutes: BUFFER_MINUTES,
        hasConflict: false,
      }));
      rows.push({ vehicleId: null, label: "Geen wagen", color: null, blocks });
    }

    // Calculate visible time range
    let minHour = 6;
    let maxHour = 22;
    for (const row of rows) {
      for (const block of row.blocks) {
        const startH = Math.floor((block.startMinutes - block.travelMinutes) / 60);
        const endH = Math.ceil((block.startMinutes + block.durationMinutes + block.bufferMinutes) / 60);
        if (startH < minHour) minHour = Math.max(0, startH - 1);
        if (endH > maxHour) maxHour = Math.min(24, endH + 1);
      }
    }

    const hours: number[] = [];
    for (let h = minHour; h <= maxHour; h++) hours.push(h);

    return {
      vehicleRows: rows,
      timeRange: { minHour, maxHour },
      hourLabels: hours,
    };
  }, [rides, vehicles]);

  const totalMinutes = (timeRange.maxHour - timeRange.minHour) * 60;
  const toPercent = (minutes: number) => ((minutes - timeRange.minHour * 60) / totalMinutes) * 100;

  if (rides.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        Geen ritten gepland voor deze dag
      </div>
    );
  }

  return (
    <TooltipProvider delayDuration={200}>
      <div className="overflow-x-auto">
        <div className="min-w-[700px]">
          {/* Hour labels header */}
          <div className="flex">
            <div className="w-32 shrink-0" />
            <div className="flex-1 relative h-8 border-b border-border">
              {hourLabels.map(h => {
                const left = toPercent(h * 60);
                return (
                  <span
                    key={h}
                    className="absolute text-xs text-muted-foreground -translate-x-1/2"
                    style={{ left: `${left}%` }}
                  >
                    {String(h).padStart(2, "0")}:00
                  </span>
                );
              })}
            </div>
          </div>

          {/* Vehicle rows */}
          {vehicleRows.map((row) => (
            <div key={row.vehicleId || "unassigned"} className="flex items-center border-b border-border/50 group">
              {/* Vehicle label */}
              <div className="w-32 shrink-0 py-3 px-2 flex items-center gap-1.5 text-sm font-medium truncate">
                <Car className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
                <span className={row.vehicleId ? "" : "text-yellow-600 italic"}>{row.label}</span>
              </div>

              {/* Timeline bar */}
              <div className="flex-1 relative h-14 bg-muted/30 group-hover:bg-muted/50 transition-colors">
                {/* Hour grid lines */}
                {hourLabels.map(h => (
                  <div
                    key={h}
                    className="absolute top-0 bottom-0 border-l border-border/30"
                    style={{ left: `${toPercent(h * 60)}%` }}
                  />
                ))}

                {/* Current time indicator */}
                {(() => {
                  const now = new Date();
                  const nowMin = now.getHours() * 60 + now.getMinutes();
                  if (nowMin >= timeRange.minHour * 60 && nowMin <= timeRange.maxHour * 60) {
                    return (
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-destructive/60 z-10"
                        style={{ left: `${toPercent(nowMin)}%` }}
                      />
                    );
                  }
                  return null;
                })()}

                {/* Ride blocks */}
                {row.blocks.map((block) => {
                  const travelWidth = (block.travelMinutes / totalMinutes) * 100;
                  const rideWidth = (block.durationMinutes / totalMinutes) * 100;
                  const bufferWidth = (block.bufferMinutes / totalMinutes) * 100;
                  const totalWidth = travelWidth + rideWidth + bufferWidth;
                  const blockLeft = toPercent(block.startMinutes - block.travelMinutes);
                  const pickupDate = new Date(block.ride.pickup_time);
                  const blockStartDate = addMinutes(pickupDate, -block.travelMinutes);
                  const blockEndDate = addMinutes(pickupDate, block.durationMinutes + block.bufferMinutes);
                  const blockStartStr = format(blockStartDate, "HH:mm");
                  const blockEndStr = format(blockEndDate, "HH:mm");
                  const pickupTime = format(pickupDate, "HH:mm");
                  const rideEndStr = format(addMinutes(pickupDate, block.durationMinutes), "HH:mm");
                  const driverName = block.ride.driver?.profile?.full_name;

                  return (
                    <Tooltip key={block.ride.id}>
                      <TooltipTrigger asChild>
                        <button
                          onClick={() => onRideClick(block.ride)}
                          className="absolute top-1.5 bottom-1.5 flex cursor-pointer group/block"
                          style={{ left: `${blockLeft}%`, width: `${totalWidth}%`, minWidth: '16px' }}
                        >
                          {/* Positioning block */}
                          {block.travelMinutes > 0 && (
                            <div
                              className={`h-full rounded-l-md ${
                                block.hasConflict ? "bg-destructive/40" : "bg-amber-500/60"
                              }`}
                              style={{ width: `${(travelWidth / totalWidth) * 100}%`, minWidth: '4px' }}
                            />
                          )}
                          {/* Ride duration block */}
                          <div
                            className={`h-full flex items-center overflow-hidden px-1 text-[10px] font-medium text-primary-foreground transition-opacity group-hover/block:opacity-90 ${
                              block.travelMinutes > 0 ? "" : "rounded-l-md"
                            } ${
                              block.hasConflict
                                ? "bg-destructive ring-2 ring-destructive/50"
                                : "bg-primary"
                            }`}
                            style={{ width: `${(rideWidth / totalWidth) * 100}%`, minWidth: '8px' }}
                          >
                            <span className="truncate">
                              {pickupTime}
                            </span>
                          </div>
                          {/* Buffer block */}
                          <div
                            className={`h-full rounded-r-md ${
                              block.hasConflict
                                ? "bg-destructive/30"
                                : "bg-primary/30"
                            }`}
                            style={{ width: `${(bufferWidth / totalWidth) * 100}%`, minWidth: '4px' }}
                          />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="top" className="max-w-xs">
                        <div className="space-y-1">
                          <p className="font-semibold">{blockStartStr} – {blockEndStr}</p>
                          {block.travelMinutes > 0 && (
                            <p className="text-xs text-amber-600">🚗 Positionering: {block.travelMinutes} min</p>
                          )}
                          <p className="text-xs">📍 {block.ride.pickup_location} ({pickupTime})</p>
                          <p className="text-xs">🏁 {block.ride.dropoff_location} (~{rideEndStr})</p>
                          {driverName && <p className="text-xs">🧑‍✈️ {driverName}</p>}
                          {block.ride.estimated_distance_km && (
                            <p className="text-xs">{block.ride.estimated_distance_km} km · ~{block.durationMinutes}min rit</p>
                          )}
                          {block.hasConflict && (
                            <p className="text-xs text-destructive font-medium">⚠️ Overlap met andere rit</p>
                          )}
                          <p className="text-xs text-muted-foreground mt-1">Klik om wagen toe te wijzen</p>
                        </div>
                      </TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Legend */}
          <div className="flex items-center gap-4 pt-3 px-2 text-xs text-muted-foreground flex-wrap">
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-3 rounded-sm bg-amber-500/60" />
              <span>Positionering</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-3 rounded-sm bg-primary" />
              <span>Rit</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-3 rounded-sm bg-primary/30" />
              <span>Buffer (15min)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-3 rounded-sm bg-destructive" />
              <span>Conflict</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-0.5 h-3 bg-destructive/60" />
              <span>Nu</span>
            </div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
