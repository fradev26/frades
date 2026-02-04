import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Save, Loader2, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useVehicleAvailability, useSetVehicleAvailability, useVehicleDrivers, AvailabilitySlot } from "@/hooks/useVehicleAvailability";

interface VehicleAvailabilityGridProps {
  vehicleId: string;
}

const DAYS = [
  { label: "Ma", dayOfWeek: 1 },
  { label: "Di", dayOfWeek: 2 },
  { label: "Wo", dayOfWeek: 3 },
  { label: "Do", dayOfWeek: 4 },
  { label: "Vr", dayOfWeek: 5 },
  { label: "Za", dayOfWeek: 6 },
  { label: "Zo", dayOfWeek: 0 },
];

const HOURS = Array.from({ length: 24 }, (_, i) => i); // 00:00 - 23:00

type GridState = Record<string, boolean>; // "dayOfWeek-hour" -> isAvailable

export const VehicleAvailabilityGrid = ({ vehicleId }: VehicleAvailabilityGridProps) => {
  const { data: existingAvailability, isLoading } = useVehicleAvailability(vehicleId);
  const { data: drivers } = useVehicleDrivers(vehicleId);
  const setAvailability = useSetVehicleAvailability();
  
  const [grid, setGrid] = useState<GridState>({});
  const [isDragging, setIsDragging] = useState(false);
  const [dragValue, setDragValue] = useState<boolean>(true);
  const [hasChanges, setHasChanges] = useState(false);

  // Initialize grid from existing availability
  useEffect(() => {
    if (!existingAvailability) return;

    const newGrid: GridState = {};
    
    existingAvailability.forEach((slot) => {
      if (slot.day_of_week === null || !slot.is_available) return;
      
      const startHour = parseInt(slot.start_time.split(":")[0]);
      const endHour = parseInt(slot.end_time.split(":")[0]);
      
      for (let hour = startHour; hour < endHour; hour++) {
        if (hour >= 0 && hour <= 23) {
          newGrid[`${slot.day_of_week}-${hour}`] = true;
        }
      }
    });

    setGrid(newGrid);
    setHasChanges(false);
  }, [existingAvailability]);

  const getCellKey = (dayOfWeek: number, hour: number) => `${dayOfWeek}-${hour}`;

  const handleMouseDown = (dayOfWeek: number, hour: number) => {
    const key = getCellKey(dayOfWeek, hour);
    const newValue = !grid[key];
    setDragValue(newValue);
    setIsDragging(true);
    setGrid((prev) => ({ ...prev, [key]: newValue }));
    setHasChanges(true);
  };

  const handleMouseEnter = (dayOfWeek: number, hour: number) => {
    if (!isDragging) return;
    const key = getCellKey(dayOfWeek, hour);
    setGrid((prev) => ({ ...prev, [key]: dragValue }));
    setHasChanges(true);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  useEffect(() => {
    document.addEventListener("mouseup", handleMouseUp);
    return () => document.removeEventListener("mouseup", handleMouseUp);
  }, []);

  const setFullDay = (dayOfWeek: number, available: boolean) => {
    const updates: GridState = {};
    HOURS.forEach((hour) => {
      updates[getCellKey(dayOfWeek, hour)] = available;
    });
    setGrid((prev) => ({ ...prev, ...updates }));
    setHasChanges(true);
  };

  const handleSave = async () => {
    // Convert grid to slots format
    const slots: AvailabilitySlot[] = [];
    
    DAYS.forEach(({ dayOfWeek }) => {
      let startHour: number | null = null;
      
      HOURS.forEach((hour, index) => {
        const isAvailable = grid[getCellKey(dayOfWeek, hour)];
        const isLastHour = index === HOURS.length - 1;
        
        if (isAvailable && startHour === null) {
          startHour = hour;
        }
        
        if ((!isAvailable || isLastHour) && startHour !== null) {
          const endHour = isAvailable && isLastHour ? hour + 1 : hour;
          slots.push({
            dayOfWeek,
            startTime: `${startHour.toString().padStart(2, "0")}:00`,
            endTime: `${endHour.toString().padStart(2, "0")}:00`,
            isAvailable: true,
          });
          startHour = null;
        }
      });
    });

    try {
      await setAvailability.mutateAsync({ vehicleId, slots });
      setHasChanges(false);
    } catch (error) {
      // Error is handled by the mutation
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const driverCount = drivers?.length || 0;
  const noDriversAssigned = driverCount === 0;

  return (
    <div className="space-y-4">
      {/* Driver info */}
      <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
        <Users className="h-4 w-4 text-muted-foreground" />
        <span className="text-sm">
          {noDriversAssigned ? (
            <span className="text-destructive font-medium">
              Geen chauffeurs toegewezen aan deze wagen
            </span>
          ) : (
            <>
              <span className="font-medium">{driverCount}</span> chauffeur{driverCount !== 1 ? "s" : ""} toegewezen:{" "}
              {drivers?.map((d, i) => (
                <span key={d.id}>
                  {i > 0 && ", "}
                  {d.profile?.full_name || d.profile?.email || "Onbekend"}
                </span>
              ))}
            </>
          )}
        </span>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-primary" />
          <span>Beschikbaar</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-muted border border-border" />
          <span>Niet beschikbaar</span>
        </div>
        <Badge variant="outline" className="ml-auto">
          Klik of sleep om te selecteren
        </Badge>
      </div>

      {/* Grid */}
      <div className="overflow-x-auto">
        <div className="min-w-[600px]">
          {/* Header row */}
          <div className="grid grid-cols-[60px_repeat(7,1fr)] gap-1 mb-1">
            <div /> {/* Empty corner */}
            {DAYS.map(({ label, dayOfWeek }) => (
              <div
                key={dayOfWeek}
                className="text-center py-2 font-medium text-sm cursor-pointer hover:bg-muted rounded transition-colors"
                onClick={() => {
                  // Toggle full day - if any cell is off, turn all on, else turn all off
                  const hasAnyOff = HOURS.some((h) => !grid[getCellKey(dayOfWeek, h)]);
                  setFullDay(dayOfWeek, hasAnyOff);
                }}
              >
                {label}
              </div>
            ))}
          </div>

          {/* Time rows */}
          {HOURS.map((hour) => (
            <div key={hour} className="grid grid-cols-[60px_repeat(7,1fr)] gap-1 mb-1">
              <div className="text-xs text-muted-foreground flex items-center justify-end pr-2">
                {hour.toString().padStart(2, "0")}:00
              </div>
              {DAYS.map(({ dayOfWeek }) => {
                const key = getCellKey(dayOfWeek, hour);
                const isAvailable = grid[key];
                return (
                  <div
                    key={key}
                    className={cn(
                      "h-6 rounded cursor-pointer transition-colors select-none",
                      isAvailable
                        ? "bg-primary hover:bg-primary/80"
                        : "bg-muted hover:bg-muted/80 border border-border"
                    )}
                    onMouseDown={() => handleMouseDown(dayOfWeek, hour)}
                    onMouseEnter={() => handleMouseEnter(dayOfWeek, hour)}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Save button */}
      <div className="flex justify-end pt-4 border-t">
        <Button
          onClick={handleSave}
          disabled={!hasChanges || setAvailability.isPending || noDriversAssigned}
          variant="taxi"
        >
          {setAvailability.isPending ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Opslaan...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Opslaan
            </>
          )}
        </Button>
      </div>
    </div>
  );
};
