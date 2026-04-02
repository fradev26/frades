import { useMemo } from "react";
import { Lightbulb, AlertCircle, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  analyzeDriverGrid,
  generateSuggestions,
  DriverAnalysis,
  Suggestion,
  GridState,
} from "@/lib/shiftDetection";

interface DriverInfo {
  driverId: string;
  driverName: string;
  grid: GridState;
}

interface SuggestionPanelProps {
  drivers: DriverInfo[];
}

const severityConfig = {
  error: {
    icon: AlertCircle,
    className: "text-destructive bg-destructive/10 border-destructive/20",
  },
  warning: {
    icon: AlertCircle,
    className: "text-yellow-600 dark:text-yellow-400 bg-yellow-50 dark:bg-yellow-950/30 border-yellow-200 dark:border-yellow-800",
  },
  info: {
    icon: Info,
    className: "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800",
  },
};

export const SuggestionPanel = ({ drivers }: SuggestionPanelProps) => {
  const suggestions = useMemo(() => {
    const analyses: DriverAnalysis[] = drivers.map((d) => ({
      driverId: d.driverId,
      driverName: d.driverName,
      stats: analyzeDriverGrid(d.grid),
    }));
    return generateSuggestions(analyses);
  }, [drivers]);

  if (suggestions.length === 0) {
    return (
      <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 text-sm">
        <Lightbulb className="h-4 w-4 flex-shrink-0" />
        <span>Geen problemen gevonden — planning ziet er goed uit!</span>
      </div>
    );
  }

  // Sort: errors first, then warnings, then info
  const priorityOrder = { error: 0, warning: 1, info: 2 };
  const sorted = [...suggestions].sort(
    (a, b) => priorityOrder[a.severity] - priorityOrder[b.severity]
  );

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <Lightbulb className="h-4 w-4" />
        Suggesties ({suggestions.length})
      </div>
      <div className="space-y-1.5 max-h-48 overflow-y-auto">
        {sorted.map((suggestion, i) => {
          const config = severityConfig[suggestion.severity];
          const Icon = config.icon;
          return (
            <div
              key={i}
              className={cn("flex items-start gap-2 p-2.5 rounded-md border text-xs", config.className)}
            >
              <Icon className="h-3.5 w-3.5 mt-0.5 flex-shrink-0" />
              <span>{suggestion.message}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
