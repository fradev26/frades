import { useState, useEffect, useMemo, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Save, Loader2, Users, Check, BarChart3 } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import {
  useVehicleDriversAvailability,
  useSetVehicleAvailabilityPerDriver,
  AvailabilitySlot,
  DRIVER_COLORS,
  DriverWithAvailability,
} from "@/hooks/useVehicleAvailability";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  analyzeDriverGrid,
  getCellWarning,
  getShiftTooltip,
  getShiftForCell,
  filterPersonalGrid,
  GridState,
  DriverStats,
} from "@/lib/shiftDetection";
import { DriverStatsPanel } from "./availability/DriverStatsPanel";

interface VehicleAvailabilityGridProps {
  vehicleId: string;
  onGridsChange?: (grids: Record<string, GridState>, drivers: DriverWithAvailability[]) => void;
}

/** KPI panel showing personal vs shared (purple) hours per driver */
const HoursDistributionKPI = ({
  drivers,
  grids,
  allDriverIds,
}: {
  drivers: DriverWithAvailability[];
  grids: Record<string, GridState>;
  allDriverIds: string[];
}) => {
  const stats = useMemo(() => {
    let totalShared = 0;
    let totalAll = 0;

    const perDriver = drivers.map((driver, idx) => {
      const raw = grids[driver.driverId] || {};
      const personal = filterPersonalGrid(driver.driverId, grids, allDriverIds);
      const rawCount = Object.values(raw).filter(Boolean).length;
      const personalCount = Object.values(personal).filter(Boolean).length;
      const sharedCount = rawCount - personalCount;
      totalShared += sharedCount;
      totalAll += rawCount;
      return {
        id: driver.driverId,
        name: driver.driverName || driver.driverEmail,
        color: DRIVER_COLORS[idx % DRIVER_COLORS.length],
        rawHours: rawCount,
        personalHours: personalCount,
        sharedHours: sharedCount,
        personalPercent: rawCount > 0 ? Math.round((personalCount / rawCount) * 100) : 0,
      };
    });

    return { perDriver, totalShared, totalAll, sharedPercent: totalAll > 0 ? Math.round((totalShared / totalAll) * 100) : 0 };
  }, [drivers, grids, allDriverIds]);

  return (
    <div className="p-4 rounded-lg border bg-card space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-muted-foreground" />
          <h3 className="font-semibold text-sm">Uren Verdeling</h3>
        </div>
        <Badge variant="outline" className="text-xs">
          Totaal gedeeld: {stats.totalShared}u ({stats.sharedPercent}%)
        </Badge>
      </div>

      <div className="space-y-2">
        {stats.perDriver.map((d) => (
          <div key={d.id} className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: d.color.hex }} />
            <span className="text-xs font-medium w-24 truncate">{d.name}</span>
            <div className="flex-1">
              <Progress
                value={d.personalPercent}
                className="h-2.5 [&>div]:transition-all"
                style={{
                  // @ts-ignore custom var
                  "--progress-color": d.color.hex,
                } as React.CSSProperties}
              />
            </div>
            <span className="text-xs tabular-nums text-muted-foreground w-28 text-right">
              {d.personalHours}u persoonlijk · {d.sharedHours}u <span style={{ color: "#a855f7" }}>●</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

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

type DriverGridState = Record<string, Record<string, boolean>>;

const buildGridFromDrivers = (drivers: DriverWithAvailability[]): DriverGridState => {
  const grids: DriverGridState = {};
  drivers.forEach((driver) => {
    grids[driver.driverId] = {};
    driver.availability.forEach((slot) => {
      if (slot.day_of_week === null || !slot.is_available) return;
      const startHour = parseInt(slot.start_time.split(":")[0]);
      const endHour = parseInt(slot.end_time.split(":")[0]);
      for (let hour = startHour; hour < endHour; hour++) {
        if (hour >= 0 && hour <= 23) {
          grids[driver.driverId][`${slot.day_of_week}-${hour}`] = true;
        }
      }
    });
  });
  return grids;
};

export const VehicleAvailabilityGrid = ({ vehicleId, onGridsChange }: VehicleAvailabilityGridProps) => {
  const { data: driversWithAvailability = [], isLoading } = useVehicleDriversAvailability(vehicleId);
  const setAvailability = useSetVehicleAvailabilityPerDriver();

  const ALL_DRIVERS_ID = "__ALL__";
  const [grids, setGrids] = useState<DriverGridState>({});
  const [selectedDriverId, setSelectedDriverId] = useState<string | null>(null);
  const isAllDriversView = selectedDriverId === ALL_DRIVERS_ID;
  const [isDragging, setIsDragging] = useState(false);
  const [dragValue, setDragValue] = useState<boolean>(true);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (driversWithAvailability.length === 0) {
      setGrids({});
      setSelectedDriverId(null);
      return;
    }
    const newGrids = buildGridFromDrivers(driversWithAvailability);
    setGrids(newGrids);
    if (!selectedDriverId || !driversWithAvailability.find(d => d.driverId === selectedDriverId)) {
      setSelectedDriverId(driversWithAvailability[0].driverId);
    }
    setHasChanges(false);
  }, [driversWithAvailability]);

  // Notify parent of grid changes — pass personal (filtered) grids for capacity calculations
  useEffect(() => {
    if (onGridsChange && driversWithAvailability.length > 0) {
      const driverIds = driversWithAvailability.map(d => d.driverId);
      const personalGrids: Record<string, GridState> = {};
      driverIds.forEach(id => {
        personalGrids[id] = filterPersonalGrid(id, grids, driverIds);
      });
      onGridsChange(personalGrids, driversWithAvailability);
    }
  }, [grids, driversWithAvailability, onGridsChange]);

  const getCellKey = (dayOfWeek: number, hour: number) => `${dayOfWeek}-${hour}`;

  const selectedDriverIndex = driversWithAvailability.findIndex(d => d.driverId === selectedDriverId);
  const selectedDriver = selectedDriverIndex >= 0 ? driversWithAvailability[selectedDriverIndex] : null;
  const selectedColor = selectedDriverIndex >= 0 ? DRIVER_COLORS[selectedDriverIndex % DRIVER_COLORS.length] : null;

  const allDriverIds = useMemo(() => driversWithAvailability.map(d => d.driverId), [driversWithAvailability]);

  // Compute stats for the selected driver using personal grid (excluding purple/shared slots)
  const selectedDriverStats: DriverStats | null = useMemo(() => {
    if (!selectedDriverId || isAllDriversView || !grids[selectedDriverId]) return null;
    const personalGrid = filterPersonalGrid(selectedDriverId, grids, allDriverIds);
    return analyzeDriverGrid(personalGrid);
  }, [grids, selectedDriverId, isAllDriversView, allDriverIds]);

  const handleMouseDown = (dayOfWeek: number, hour: number) => {
    if (!selectedDriverId) return;
    const key = getCellKey(dayOfWeek, hour);

    if (isAllDriversView) {
      // Check if ALL drivers have this cell → toggle all off, otherwise toggle all on
      const allHave = driversWithAvailability.every(d => grids[d.driverId]?.[key]);
      const newValue = !allHave;
      setDragValue(newValue);
      setIsDragging(true);
      setGrids((prev) => {
        const updated = { ...prev };
        driversWithAvailability.forEach(d => {
          updated[d.driverId] = { ...updated[d.driverId], [key]: newValue };
        });
        return updated;
      });
      setHasChanges(true);
      return;
    }

    const currentValue = grids[selectedDriverId]?.[key] || false;
    const newValue = !currentValue;
    setDragValue(newValue);
    setIsDragging(true);
    setGrids((prev) => ({
      ...prev,
      [selectedDriverId]: { ...prev[selectedDriverId], [key]: newValue },
    }));
    setHasChanges(true);
  };

  const handleMouseEnter = (dayOfWeek: number, hour: number) => {
    if (!isDragging || !selectedDriverId) return;
    const key = getCellKey(dayOfWeek, hour);

    if (isAllDriversView) {
      setGrids((prev) => {
        const updated = { ...prev };
        driversWithAvailability.forEach(d => {
          updated[d.driverId] = { ...updated[d.driverId], [key]: dragValue };
        });
        return updated;
      });
      setHasChanges(true);
      return;
    }

    setGrids((prev) => ({
      ...prev,
      [selectedDriverId]: { ...prev[selectedDriverId], [key]: dragValue },
    }));
    setHasChanges(true);
  };

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    document.addEventListener("mouseup", handleMouseUp);
    return () => document.removeEventListener("mouseup", handleMouseUp);
  }, [handleMouseUp]);

  // Double-click: select/deselect entire shift
  const handleDoubleClick = (dayOfWeek: number, hour: number) => {
    if (!selectedDriverId) return;

    if (isAllDriversView) {
      // Toggle full day for all drivers
      const allHave = driversWithAvailability.every(d => grids[d.driverId]?.[getCellKey(dayOfWeek, hour)]);
      setGrids((prev) => {
        const updated = { ...prev };
        driversWithAvailability.forEach(d => {
          const driverGrid = { ...updated[d.driverId] };
          HOURS.forEach(h => {
            driverGrid[getCellKey(dayOfWeek, h)] = !allHave;
          });
          updated[d.driverId] = driverGrid;
        });
        return updated;
      });
      setHasChanges(true);
      return;
    }

    if (!selectedDriverStats) return;
    const shift = getShiftForCell(dayOfWeek, hour, selectedDriverStats.shifts);
    if (shift) {
      setGrids((prev) => {
        const driverGrid = { ...prev[selectedDriverId] };
        for (let h = shift.startHour; h < shift.endHour; h++) {
          driverGrid[getCellKey(shift.dayOfWeek, h)] = false;
        }
        return { ...prev, [selectedDriverId]: driverGrid };
      });
      setHasChanges(true);
    }
  };

  const setFullDay = (dayOfWeek: number, available: boolean) => {
    if (!selectedDriverId) return;

    if (isAllDriversView) {
      setGrids((prev) => {
        const updated = { ...prev };
        driversWithAvailability.forEach(d => {
          const driverGrid = { ...updated[d.driverId] };
          HOURS.forEach((hour) => {
            driverGrid[getCellKey(dayOfWeek, hour)] = available;
          });
          updated[d.driverId] = driverGrid;
        });
        return updated;
      });
      setHasChanges(true);
      return;
    }

    setGrids((prev) => {
      const driverGrid = { ...prev[selectedDriverId] };
      HOURS.forEach((hour) => {
        driverGrid[getCellKey(dayOfWeek, hour)] = available;
      });
      return { ...prev, [selectedDriverId]: driverGrid };
    });
    setHasChanges(true);
  };

  const handleSave = async () => {
    const driverSlots: { driverId: string; slots: AvailabilitySlot[] }[] = [];
    driversWithAvailability.forEach((driver) => {
      const driverGrid = grids[driver.driverId] || {};
      const slots: AvailabilitySlot[] = [];
      DAYS.forEach(({ dayOfWeek }) => {
        let startHour: number | null = null;
        HOURS.forEach((hour, index) => {
          const key = getCellKey(dayOfWeek, hour);
          const isAvailable = driverGrid[key] || false;
          const isLastHour = index === HOURS.length - 1;
          if (isAvailable && startHour === null) startHour = hour;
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
      driverSlots.push({ driverId: driver.driverId, slots });
    });

    try {
      await setAvailability.mutateAsync({ vehicleId, driverSlots });
      setHasChanges(false);
    } catch (error) {
      // Error handled by mutation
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

  const getCellStyle = (dayOfWeek: number, hour: number) => {
    const key = getCellKey(dayOfWeek, hour);
    const availableDriverIndices = driversWithAvailability
      .map((d, idx) => (grids[d.driverId]?.[key] ? idx : -1))
      .filter((idx) => idx !== -1);
    const totalDrivers = driversWithAvailability.length;

    if (availableDriverIndices.length === 0) {
      return { className: "bg-muted hover:bg-muted/80 border border-border", style: {} };
    }

    // "Alle chauffeurs" view: purple shading
    if (isAllDriversView) {
      if (availableDriverIndices.length === totalDrivers) {
        // All drivers available → solid purple
        return { className: "hover:opacity-80", style: { backgroundColor: "#a855f7" } };
      }
      // Partial → light purple
      const opacity = 0.25 + (availableDriverIndices.length / totalDrivers) * 0.45;
      return {
        className: "hover:opacity-80",
        style: { backgroundColor: `rgba(168, 85, 247, ${opacity})` },
      };
    }

    // All drivers available → solid purple (in any view)
    if (availableDriverIndices.length === totalDrivers && totalDrivers > 1) {
      return { className: "hover:opacity-80", style: { backgroundColor: "#a855f7" } };
    }

    if (availableDriverIndices.length === 1) {
      const colorIdx = availableDriverIndices[0] % DRIVER_COLORS.length;
      return {
        className: `${DRIVER_COLORS[colorIdx].bg} ${DRIVER_COLORS[colorIdx].hover}`,
        style: {},
      };
    }

    const colors = availableDriverIndices.map((idx) => DRIVER_COLORS[idx % DRIVER_COLORS.length].hex);
    const stripeWidth = 100 / colors.length;
    const gradientStops = colors
      .map((color, i) => `${color} ${i * stripeWidth}%, ${color} ${(i + 1) * stripeWidth}%`)
      .join(", ");
    return {
      className: "hover:opacity-80",
      style: { background: `repeating-linear-gradient(45deg, ${gradientStops})` },
    };
  };

  // Get warning border for the selected driver's cell
  const getCellWarningBorder = (dayOfWeek: number, hour: number): string => {
    if (!selectedDriverStats || !selectedDriverId || !grids[selectedDriverId]?.[getCellKey(dayOfWeek, hour)]) {
      return "";
    }
    const warning = getCellWarning(dayOfWeek, hour, selectedDriverStats.shifts, selectedDriverStats.restPeriods);
    if (warning) return `border-2 ${warning.borderColor}`;
    return "";
  };

  // Build tooltip text
  const getCellTooltipText = (dayOfWeek: number, hour: number): string | null => {
    if (!selectedDriverStats || !selectedDriverId || !grids[selectedDriverId]?.[getCellKey(dayOfWeek, hour)]) {
      return null;
    }
    return getShiftTooltip(dayOfWeek, hour, selectedDriverStats.shifts, selectedDriverStats.restPeriods);
  };

  return (
    <TooltipProvider delayDuration={200}>
      <div className="space-y-4">
        {/* Driver selector */}
        <div className="p-4 bg-muted/50 rounded-lg space-y-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">Selecteer chauffeur om te bewerken:</span>
          </div>

          {noDriversAssigned ? (
            <span className="text-sm text-destructive font-medium">
              Geen chauffeurs toegewezen aan deze wagen
            </span>
          ) : (
            <div className="flex flex-wrap gap-2">
              {/* "Alle chauffeurs" button */}
              <button
                onClick={() => setSelectedDriverId(ALL_DRIVERS_ID)}
                className={cn(
                  "flex items-center gap-2 px-3 py-2 rounded-lg border-2 transition-all",
                  isAllDriversView
                    ? "border-foreground shadow-md scale-105"
                    : "border-transparent hover:border-muted-foreground/30"
                )}
                style={{ backgroundColor: isAllDriversView ? "rgba(168, 85, 247, 0.15)" : undefined }}
              >
                <div className={cn(
                  "w-5 h-5 rounded-full flex items-center justify-center"
                )}
                  style={{ backgroundColor: "#a855f7" }}
                >
                  {isAllDriversView && <Check className="w-3 h-3 text-white" />}
                </div>
                <span className={cn("text-sm font-medium", isAllDriversView && "font-bold")}>
                  Alle chauffeurs
                </span>
              </button>

              {driversWithAvailability.map((driver, idx) => {
                const color = DRIVER_COLORS[idx % DRIVER_COLORS.length];
                const isSelected = driver.driverId === selectedDriverId;
                return (
                  <button
                    key={driver.driverId}
                    onClick={() => setSelectedDriverId(driver.driverId)}
                    className={cn(
                      "flex items-center gap-2 px-3 py-2 rounded-lg border-2 transition-all",
                      isSelected
                        ? "border-foreground shadow-md scale-105"
                        : "border-transparent hover:border-muted-foreground/30"
                    )}
                    style={{ backgroundColor: isSelected ? color.hex + "20" : undefined }}
                  >
                    <div className={cn("w-5 h-5 rounded-full flex items-center justify-center", color.bg)}>
                      {isSelected && <Check className="w-3 h-3 text-white" />}
                    </div>
                    <span className={cn("text-sm font-medium", isSelected && "font-bold")}>
                      {driver.driverName || driver.driverEmail}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Driver stats panel */}
        {isAllDriversView && driversWithAvailability.length > 0 && (
          <>
            <HoursDistributionKPI
              drivers={driversWithAvailability}
              grids={grids}
              allDriverIds={allDriverIds}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {driversWithAvailability.map((driver, idx) => {
                const color = DRIVER_COLORS[idx % DRIVER_COLORS.length];
                return (
                  <DriverStatsPanel
                    key={driver.driverId}
                    driverName={driver.driverName || driver.driverEmail}
                    grid={filterPersonalGrid(driver.driverId, grids, allDriverIds)}
                    colorHex={color.hex}
                  />
                );
              })}
            </div>
          </>
        )}
        {!isAllDriversView && selectedDriver && selectedColor && grids[selectedDriverId!] && (
          <DriverStatsPanel
            driverName={selectedDriver.driverName || selectedDriver.driverEmail}
            grid={filterPersonalGrid(selectedDriverId!, grids, allDriverIds)}
            colorHex={selectedColor.hex}
          />
        )}

        {/* Legend */}
        <div className="flex items-center gap-4 text-sm flex-wrap">
          {isAllDriversView ? (
            <>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded" style={{ backgroundColor: "#a855f7" }} />
                <span>Alle chauffeurs</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded" style={{ backgroundColor: "rgba(168, 85, 247, 0.45)" }} />
                <span>Gedeeltelijk</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-muted border border-border" />
                <span>Geen</span>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded" style={{ backgroundColor: selectedColor?.hex || "#3b82f6" }} />
                <span>Beschikbaar</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-muted border border-border" />
                <span>Niet beschikbaar</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded border-2 border-destructive bg-muted" />
                <span className="text-xs">Rust &lt; 11u</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded border-2 border-orange-500 bg-muted" />
                <span className="text-xs">Shift &gt; 10u</span>
              </div>
            </>
          )}
          <Badge variant="outline" className="ml-auto">
            {isAllDriversView ? "Klik = alle chauffeurs tegelijk" : "Dubbelklik = selecteer shift"}
          </Badge>
        </div>

        {/* Grid */}
        <div className="overflow-x-auto">
          <div className="min-w-[600px]">
            {/* Header row */}
            <div className="grid grid-cols-[60px_repeat(7,1fr)] gap-1 mb-1">
              <div />
              {DAYS.map(({ label, dayOfWeek }) => (
                <div
                  key={dayOfWeek}
                  className="text-center py-2 font-medium text-sm rounded transition-colors cursor-pointer hover:bg-muted"
                  onClick={() => {
                    if (!selectedDriverId) return;
                    const driverGrid = grids[selectedDriverId] || {};
                    const hasAnyOff = HOURS.some((h) => !driverGrid[getCellKey(dayOfWeek, h)]);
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
                  const warningBorder = getCellWarningBorder(dayOfWeek, hour);
                  const tooltipText = getCellTooltipText(dayOfWeek, hour);

                  const cell = (
                    <div
                      key={`${dayOfWeek}-${hour}`}
                      className={cn(
                        "h-6 rounded transition-all select-none",
                        "cursor-pointer",
                        cellStyle.className,
                        warningBorder
                      )}
                      style={cellStyle.style}
                      onMouseDown={() => handleMouseDown(dayOfWeek, hour)}
                      onMouseEnter={() => handleMouseEnter(dayOfWeek, hour)}
                      onDoubleClick={() => handleDoubleClick(dayOfWeek, hour)}
                    />
                  );

                  if (tooltipText) {
                    return (
                      <Tooltip key={`${dayOfWeek}-${hour}`}>
                        <TooltipTrigger asChild>{cell}</TooltipTrigger>
                        <TooltipContent side="top" className="text-xs max-w-xs">
                          {tooltipText}
                        </TooltipContent>
                      </Tooltip>
                    );
                  }

                  return cell;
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
    </TooltipProvider>
  );
};
