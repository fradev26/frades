import { useMemo } from "react";
import { CheckCircle2, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { analyzeDriverGrid, DEFAULT_CAPACITY_HOURS, MIN_REST_HOURS, GridState } from "@/lib/shiftDetection";
import { DRIVER_COLORS } from "@/hooks/useVehicleAvailability";

interface DriverInfo {
  driverId: string;
  driverName: string;
  grid: GridState;
}

interface WeeklyOverviewTableProps {
  drivers: DriverInfo[];
  selectedDriverId: string | null;
  onSelectDriver: (driverId: string) => void;
}

export const WeeklyOverviewTable = ({
  drivers,
  selectedDriverId,
  onSelectDriver,
}: WeeklyOverviewTableProps) => {
  const driverAnalyses = useMemo(() => {
    return drivers.map((d, idx) => {
      const stats = analyzeDriverGrid(d.grid);
      return { ...d, stats, colorIdx: idx };
    });
  }, [drivers]);

  if (drivers.length === 0) return null;

  return (
    <TooltipProvider>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Chauffeur</TableHead>
              <TableHead className="text-right">Uren</TableHead>
              <TableHead className="text-right">Shifts</TableHead>
              <TableHead className="text-right">Kortste rust</TableHead>
              <TableHead className="text-center">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {driverAnalyses.map(({ driverId, driverName, stats, colorIdx }) => {
              const hasWarnings = stats.warnings.length > 0;
              const color = DRIVER_COLORS[colorIdx % DRIVER_COLORS.length];
              const isSelected = driverId === selectedDriverId;

              return (
                <TableRow
                  key={driverId}
                  className={cn(
                    "cursor-pointer transition-colors",
                    isSelected && "bg-accent"
                  )}
                  onClick={() => onSelectDriver(driverId)}
                >
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <div
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{ backgroundColor: color.hex }}
                      />
                      <span className={cn("text-sm", isSelected && "font-semibold")}>
                        {driverName}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <span className={cn(
                      "text-sm font-medium",
                      stats.totalHours > DEFAULT_CAPACITY_HOURS && "text-destructive"
                    )}>
                      {stats.totalHours}u
                    </span>
                    <span className="text-xs text-muted-foreground"> / {DEFAULT_CAPACITY_HOURS}u</span>
                  </TableCell>
                  <TableCell className="text-right text-sm">{stats.shiftCount}</TableCell>
                  <TableCell className="text-right">
                    {stats.shortestRest !== null ? (
                      <span className={cn(
                        "text-sm font-medium",
                        stats.shortestRest < MIN_REST_HOURS && "text-destructive"
                      )}>
                        {stats.shortestRest}u
                      </span>
                    ) : (
                      <span className="text-sm text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    {hasWarnings ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Badge variant="destructive" className="gap-1 text-xs cursor-help">
                            <AlertTriangle className="h-3 w-3" />
                            {stats.warnings.length}
                          </Badge>
                        </TooltipTrigger>
                        <TooltipContent side="left" className="max-w-xs">
                          <p className="font-medium mb-1">{stats.warnings.length} waarschuwing{stats.warnings.length > 1 ? "en" : ""}</p>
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
                    ) : (
                      <Badge variant="outline" className="gap-1 text-xs text-emerald-600 border-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        OK
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </TooltipProvider>
  );
};
