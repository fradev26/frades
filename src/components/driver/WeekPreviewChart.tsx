import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { filterPersonalGrid, analyzeDriverGrid, type GridState } from "@/lib/shiftDetection";
import type { DriverAvailability } from "@/hooks/useDriverAvailability";

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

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

interface WeekPreviewChartProps {
  driverId: string;
  vehicleId: string | null;
}

export const WeekPreviewChart = ({ driverId, vehicleId }: WeekPreviewChartProps) => {
  const { t } = useTranslation("driver");

  const { data: allAvailability } = useQuery({
    queryKey: ["vehicle-drivers-availability", vehicleId],
    queryFn: async () => {
      if (!vehicleId) return { drivers: [] as string[], rows: [] as DriverAvailability[] };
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

  const stats = useMemo(() => {
    if (!allAvailability || !driverId) return null;
    const { drivers: allDriverIds, rows } = allAvailability;
    const grids: Record<string, GridState> = {};
    for (const id of allDriverIds) {
      grids[id] = availabilityToGrid(rows.filter(r => r.driver_id === id));
    }
    const personalGrid = filterPersonalGrid(driverId, grids, allDriverIds);
    return analyzeDriverGrid(personalGrid);
  }, [allAvailability, driverId]);

  if (!stats) return null;

  const today = new Date().getDay();
  const maxHours = Math.max(...Object.values(stats.hoursPerDay), 1);

  return (
    <div className="mt-3">
      <div className="flex items-end gap-1 h-10">
        {DAY_ORDER.map((day, i) => {
          const hours = stats.hoursPerDay[day] || 0;
          const heightPercent = (hours / maxHours) * 100;
          const isToday = day === today;

          return (
            <div key={day} className="flex-1 flex flex-col items-center gap-0.5">
              <div className="w-full flex items-end justify-center h-8">
                <div
                  className={`w-full max-w-[20px] rounded-sm transition-all ${
                    hours === 0
                      ? "bg-muted h-[2px]"
                      : isToday
                        ? "bg-primary"
                        : "bg-muted-foreground/30"
                  }`}
                  style={{ height: hours > 0 ? `${Math.max(heightPercent, 12)}%` : undefined }}
                />
              </div>
              <span className={`text-[9px] leading-none ${
                isToday ? "text-primary font-semibold" : "text-muted-foreground"
              }`}>
                {t(`days.${DAY_KEYS[i]}`)}
              </span>
            </div>
          );
        })}
      </div>
      <p className="text-[10px] text-muted-foreground text-right mt-1">
        {t("schedule.weeklyHours", { hours: stats.totalHours })}
      </p>
    </div>
  );
};
