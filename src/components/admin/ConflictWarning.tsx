import { AlertTriangle, Clock, Car } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { format } from "date-fns";
import { nl } from "date-fns/locale";
import type { ConflictResult } from "@/hooks/useConflictDetection";

interface ConflictWarningProps {
  conflict: ConflictResult;
  compact?: boolean;
}

export function ConflictWarning({ conflict, compact = false }: ConflictWarningProps) {
  if (!conflict.hasConflict) return null;

  const delayMinutes = Math.abs(conflict.gapMinutes);
  const trafficPercent = Math.round((conflict.trafficMultiplier - 1) * 100);

  if (compact) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge variant="destructive" className="gap-1 cursor-help">
              <AlertTriangle className="w-3 h-3" />
              {delayMinutes}min
              {conflict.isRushHour && <Car className="w-3 h-3" />}
            </Badge>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="font-medium">Planningsconflict</p>
            <p className="text-sm text-muted-foreground mt-1">
              Chauffeur kan pas om {format(conflict.earliestArrival, "HH:mm", { locale: nl })} aankomen, 
              maar moet om {format(conflict.requiredArrival, "HH:mm", { locale: nl })} bij de klant zijn.
            </p>
            <p className="text-sm mt-1">
              Reistijd: {conflict.travelTimeMinutes} min
              {conflict.isRushHour && ` (+${trafficPercent}% spitsuur)`}
              {" "}+ {conflict.bufferMinutes} min buffer
              {conflict.isEstimate && " (schatting)"}
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg">
      <div className="flex items-start gap-2">
        <AlertTriangle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="font-medium text-destructive">Planningsconflict</p>
          <p className="text-sm text-muted-foreground mt-1">
            Chauffeur kan pas om {format(conflict.earliestArrival, "HH:mm", { locale: nl })} aankomen, 
            maar rit start om {format(conflict.requiredArrival, "HH:mm", { locale: nl })}.
          </p>
          <div className="flex items-center gap-4 mt-2 text-sm flex-wrap">
            <span className="flex items-center gap-1 text-muted-foreground">
              <Clock className="w-3 h-3" />
              Reistijd: {conflict.travelTimeWithTraffic} min
            </span>
            {conflict.isRushHour && (
              <Badge variant="secondary" className="text-xs gap-1">
                <Car className="w-3 h-3" />
                Spitsuur +{trafficPercent}%
              </Badge>
            )}
            <span className="text-muted-foreground">
              Buffer: {conflict.bufferMinutes} min
            </span>
            {conflict.isEstimate && (
              <Badge variant="outline" className="text-xs">Schatting</Badge>
            )}
          </div>
        </div>
        <Badge variant="destructive">
          -{delayMinutes} min
        </Badge>
      </div>
    </div>
  );
}

interface TravelTimeIndicatorProps {
  fromLocation: string;
  toLocation: string;
  durationMinutes: number;
  isEstimate?: boolean;
  isRushHour?: boolean;
}

export function TravelTimeIndicator({ 
  fromLocation, 
  toLocation, 
  durationMinutes,
  isEstimate = false,
  isRushHour = false,
}: TravelTimeIndicatorProps) {
  return (
    <div className={`flex items-center gap-2 p-2 rounded-md text-xs ${
      isRushHour ? "bg-warning/10 text-warning-foreground" : "bg-muted/50 text-muted-foreground"
    }`}>
      <Clock className="w-3 h-3" />
      <span className="truncate">
        {fromLocation} → {toLocation}
      </span>
      <span className="ml-auto font-medium whitespace-nowrap flex items-center gap-1">
        ~{durationMinutes} min{isEstimate && "*"}
        {isRushHour && <Car className="w-3 h-3" />}
      </span>
    </div>
  );
}
