import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Save, Loader2, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useVehicleDriversAvailability,
  useSetVehicleAvailability,
  AvailabilitySlot,
  DRIVER_COLORS,
  DriverWithAvailability,
} from "@/hooks/useVehicleAvailability";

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

const HOURS = Array.from({ length: 24 }, (_, i) => i);

// Grid state: "dayOfWeek-hour" -> Set of driverIds that are available
type GridState = Record<string, Set<string>>;

// Build grid from driver availability data
const buildGridFromDrivers = (drivers: DriverWithAvailability[]): GridState => {
  const grid: GridState = {};

  drivers.forEach((driver) => {
    driver.availability.forEach((slot) => {
      if (slot.day_of_week === null || !slot.is_available) return;

      const startHour = parseInt(slot.start_time.split(":")[0]);
      const endHour = parseInt(slot.end_time.split(":")[0]);

      for (let hour = startHour; hour < endHour; hour++) {
        if (hour >= 0 && hour <= 23) {
          const key = `${slot.day_of_week}-${hour}`;
          if (!grid[key]) {
            grid[key] = new Set();
          }
          grid[key].add(driver.driverId);
        }
      }
    });
  });

  return grid;
};

export const VehicleAvailabilityGrid = ({ vehicleId }: VehicleAvailabilityGridProps) => {
  const { data: driversWithAvailability = [], isLoading } = useVehicleDriversAvailability(vehicleId);
  const setAvailability = useSetVehicleAvailability();

  const [grid, setGrid] = useState<GridState>({});
  const [isDragging, setIsDragging] = useState(false);
  const [dragValue, setDragValue] = useState<boolean>(true);
  const [hasChanges, setHasChanges] = useState(false);

  // Initialize grid from existing availability
  useEffect(() => {
    if (driversWithAvailability.length === 0) {
      setGrid({});
      return;
    }
    const newGrid = buildGridFromDrivers(driversWithAvailability);
    setGrid(newGrid);
    setHasChanges(false);
  }, [driversWithAvailability]);

  const getCellKey = (dayOfWeek: number, hour: number) => `${dayOfWeek}-${hour}`;

  // Get all driver IDs
  const allDriverIds = driversWithAvailability.map((d) => d.driverId);

  const handleMouseDown = (dayOfWeek: number, hour: number) => {
    const key = getCellKey(dayOfWeek, hour);
    const currentDrivers = grid[key] || new Set();
    // If any drivers are available, toggle to none; otherwise toggle to all
    const newValue = currentDrivers.size === 0;
    setDragValue(newValue);
    setIsDragging(true);

    setGrid((prev) => {
      const newGrid = { ...prev };
      if (newValue) {
        newGrid[key] = new Set(allDriverIds);
      } else {
        delete newGrid[key];
      }
      return newGrid;
    });
    setHasChanges(true);
  };

  const handleMouseEnter = (dayOfWeek: number, hour: number) => {
    if (!isDragging) return;
    const key = getCellKey(dayOfWeek, hour);

    setGrid((prev) => {
      const newGrid = { ...prev };
      if (dragValue) {
        newGrid[key] = new Set(allDriverIds);
      } else {
        delete newGrid[key];
      }
      return newGrid;
    });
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
    setGrid((prev) => {
      const newGrid = { ...prev };
      HOURS.forEach((hour) => {
        const key = getCellKey(dayOfWeek, hour);
        if (available) {
          newGrid[key] = new Set(allDriverIds);
        } else {
          delete newGrid[key];
        }
      });
      return newGrid;
    });
    setHasChanges(true);
  };

  const handleSave = async () => {
    // Convert grid to slots format - all drivers get the same slots
    const slots: AvailabilitySlot[] = [];

    DAYS.forEach(({ dayOfWeek }) => {
      let startHour: number | null = null;

      HOURS.forEach((hour, index) => {
        const key = getCellKey(dayOfWeek, hour);
        const isAvailable = (grid[key]?.size || 0) > 0;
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

  const noDriversAssigned = driversWithAvailability.length === 0;

  // Get cell color based on which drivers are available
  const getCellStyle = (dayOfWeek: number, hour: number) => {
    const key = getCellKey(dayOfWeek, hour);
    const driverSet = grid[key];

    if (!driverSet || driverSet.size === 0) {
      return {
        className: "bg-muted hover:bg-muted/80 border border-border",
        style: {},
      };
    }

    // Find which drivers are in this cell
    const driverIndices = driversWithAvailability
      .map((d, idx) => (driverSet.has(d.driverId) ? idx : -1))
      .filter((idx) => idx !== -1);

    if (driverIndices.length === 1) {
      // Single driver - solid color
      const colorIdx = driverIndices[0] % DRIVER_COLORS.length;
      return {
        className: `${DRIVER_COLORS[colorIdx].bg} ${DRIVER_COLORS[colorIdx].hover}`,
        style: {},
      };
    }

    // Multiple drivers - gradient stripes
    const colors = driverIndices.map((idx) => DRIVER_COLORS[idx % DRIVER_COLORS.length].hex);
    const stripeWidth = 100 / colors.length;
    const gradientStops = colors
      .map((color, i) => `${color} ${i * stripeWidth}%, ${color} ${(i + 1) * stripeWidth}%`)
      .join(", ");

    return {
      className: "hover:opacity-80",
      style: {
        background: `repeating-linear-gradient(45deg, ${gradientStops})`,
      },
    };
  };

  return (
    <div className="space-y-4">
      {/* Driver legend with colors */}
      <div className="flex flex-wrap items-center gap-4 p-3 bg-muted/50 rounded-lg">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Chauffeurs:</span>
        </div>
        {noDriversAssigned ? (
          <span className="text-sm text-destructive font-medium">
            Geen chauffeurs toegewezen aan deze wagen
          </span>
        ) : (
          driversWithAvailability.map((driver, idx) => {
            const color = DRIVER_COLORS[idx % DRIVER_COLORS.length];
            return (
              <div key={driver.driverId} className="flex items-center gap-2">
                <div className={cn("w-4 h-4 rounded", color.bg)} />
                <span className="text-sm">{driver.driverName || driver.driverEmail}</span>
              </div>
            );
          })
        )}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-sm">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded bg-blue-500" />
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
                  const hasAnyOff = HOURS.some((h) => {
                    const key = getCellKey(dayOfWeek, h);
                    return !grid[key] || grid[key].size === 0;
                  });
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
                const cellStyle = getCellStyle(dayOfWeek, hour);
                return (
                  <div
                    key={`${dayOfWeek}-${hour}`}
                    className={cn(
                      "h-6 rounded cursor-pointer transition-colors select-none",
                      cellStyle.className
                    )}
                    style={cellStyle.style}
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
