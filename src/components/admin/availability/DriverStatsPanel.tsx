import { useMemo } from "react";
import { Clock, AlertTriangle, Battery, Moon, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DriverStats,
  analyzeDriverGrid,
  DEFAULT_CAPACITY_HOURS,
  MIN_REST_HOURS,
  GridState,
} from "@/lib/shiftDetection";
import { Progress } from "@/components/ui/progress";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const DAY_LABELS: Record<number, string> = {
  1: "Ma", 2: "Di", 3: "Wo", 4: "Do", 5: "Vr", 6: "Za", 0: "Zo",
};

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

interface DriverStatsPanelProps {
  driverName: string;
  grid: GridState;
  colorHex: string;
}

export const DriverStatsPanel = ({ driverName, grid, colorHex }: DriverStatsPanelProps) => {
  const stats: DriverStats = useMemo(() => analyzeDriverGrid(grid), [grid]);

  const capacityPercent = Math.round((stats.totalHours / DEFAULT_CAPACITY_HOURS) * 100);
  const capacityColor =
    capacityPercent > 100
      ? "text-destructive"
      : capacityPercent >= 90
        ? "text-yellow-600 dark:text-yellow-400"
        : "text-emerald-600 dark:text-emerald-400";

  const progressColor =
    capacityPercent > 100
      ? "[&>div]:bg-destructive"
      : capacityPercent >= 90
        ? "[&>div]:bg-yellow-500"
        : "[&>div]:bg-emerald-500";

  const restColor =
    stats.shortestRest !== null && stats.shortestRest < MIN_REST_HOURS
      ? "text-destructive"
      : "text-emerald-600 dark:text-emerald-400";

  return (
    <TooltipProvider>
      <div className="p-4 rounded-lg border bg-card space-y-3">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: colorHex }} />
          <h3 className="font-semibold text-sm">{driverName}</h3>
          {stats.warnings.length > 0 && (
            <Tooltip>
              <TooltipTrigger>
                <span className="flex items-center gap-1 text-xs text-destructive">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {stats.warnings.length} waarschuwing{stats.warnings.length > 1 ? "en" : ""}
                </span>
              </TooltipTrigger>
              <TooltipContent side="bottom" className="max-w-xs">
                <ul className="space-y-1 text-xs">
                  {stats.warnings.map((w, i) => (
                    <li key={i} className="flex items-start gap-1">
                      <span>{w.severity === "red" ? "🔴" : w.severity === "orange" ? "🟠" : "🟡"}</span>
                      <span>{w.message}</span>
                    </li>
                  ))}
                </ul>
              </TooltipContent>
            </Tooltip>
          )}
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* Capacity */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Battery className="h-3.5 w-3.5" />
              Capaciteit
            </div>
            <div className={cn("text-lg font-bold", capacityColor)}>
              {stats.totalHours}u
              <span className="text-xs font-normal text-muted-foreground"> / {DEFAULT_CAPACITY_HOURS}u</span>
            </div>
            <Progress value={Math.min(capacityPercent, 100)} className={cn("h-1.5", progressColor)} />
          </div>

          {/* Shifts */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Zap className="h-3.5 w-3.5" />
              Shifts
            </div>
            <div className="text-lg font-bold">{stats.shiftCount}</div>
          </div>

          {/* Shortest rest */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Moon className="h-3.5 w-3.5" />
              Kortste rust
            </div>
            <div className={cn("text-lg font-bold", restColor)}>
              {stats.shortestRest !== null ? `${stats.shortestRest}u` : "—"}
            </div>
          </div>

          {/* Longest rest */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              Langste rust
            </div>
            <div className="text-lg font-bold">
              {stats.longestRest !== null ? `${stats.longestRest}u` : "—"}
            </div>
          </div>
        </div>

        {/* Per-day breakdown */}
        <div className="flex gap-1 pt-1">
          {DAY_ORDER.map((day) => {
            const h = stats.hoursPerDay[day] || 0;
            return (
              <Tooltip key={day}>
                <TooltipTrigger asChild>
                  <div className="flex-1 text-center">
                    <div className="text-[10px] text-muted-foreground">{DAY_LABELS[day]}</div>
                    <div
                      className="h-5 rounded-sm mx-auto mt-0.5 transition-all"
                      style={{
                        backgroundColor: h > 0 ? colorHex : "hsl(var(--muted))",
                        opacity: h > 0 ? Math.max(0.3, h / 12) : 1,
                        width: "100%",
                      }}
                    />
                    <div className="text-[10px] font-medium mt-0.5">{h > 0 ? `${h}u` : "—"}</div>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="bottom">
                  <p className="text-xs">{DAY_LABELS[day]}: {h}u gepland</p>
                </TooltipContent>
              </Tooltip>
            );
          })}
        </div>
      </div>
    </TooltipProvider>
  );
};
