import { useState, useEffect, useCallback } from "react";
import { Car, Timer } from "lucide-react";
import { cn } from "@/lib/utils";

interface RideMeterProps {
  startedAt: string;
  basePrice: number;
  estimatedPrice?: number;
  waitingCost?: number;
  pricePerMinute: number;
  pricePerKm?: number;
  estimatedDistanceKm?: number;
  variant?: "customer" | "driver";
}

interface PriceBreakdown {
  basePrice: number;
  timePrice: number;
  distancePrice: number;
  waitingCost: number;
  total: number;
  elapsedMinutes: number;
  elapsedSeconds: number;
  elapsedHours: number;
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("nl-BE", {
    style: "currency",
    currency: "EUR",
  }).format(value);
};

const formatTime = (hours: number, minutes: number, seconds: number): string => {
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  }
  return `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
};

export const RideMeter = ({
  startedAt,
  basePrice,
  estimatedPrice,
  waitingCost = 0,
  pricePerMinute,
  pricePerKm = 0,
  estimatedDistanceKm = 0,
  variant = "customer",
}: RideMeterProps) => {
  const calculateBreakdown = useCallback((): PriceBreakdown => {
    const now = new Date();
    const startTime = new Date(startedAt);
    const elapsedMs = now.getTime() - startTime.getTime();
    const totalMinutes = elapsedMs / 60000;

    const elapsedHours = Math.floor(totalMinutes / 60);
    const elapsedMinutes = Math.floor(totalMinutes % 60);
    const elapsedSeconds = Math.floor((totalMinutes % 1) * 60);

    const timePrice = totalMinutes * pricePerMinute;
    const distancePrice = estimatedDistanceKm * pricePerKm;

    return {
      basePrice,
      timePrice,
      distancePrice,
      waitingCost,
      total: basePrice + timePrice + distancePrice + waitingCost,
      elapsedMinutes,
      elapsedSeconds,
      elapsedHours,
    };
  }, [startedAt, basePrice, pricePerMinute, pricePerKm, estimatedDistanceKm, waitingCost]);

  const [breakdown, setBreakdown] = useState<PriceBreakdown>(calculateBreakdown);

  useEffect(() => {
    const interval = setInterval(() => {
      setBreakdown(calculateBreakdown());
    }, 1000);

    return () => clearInterval(interval);
  }, [calculateBreakdown]);

  const isCompact = variant === "driver";

  return (
    <div className={cn(
      "rounded-lg border overflow-hidden",
      "bg-gradient-to-br from-primary/5 to-primary/10",
      "border-primary/20"
    )}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-primary/10 border-b border-primary/20">
        <div className="flex items-center gap-2 text-primary">
          <Car className="w-4 h-4" />
          <span className="text-sm font-medium uppercase tracking-wide">Onderweg</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
          </span>
          <span className="text-xs font-medium text-success uppercase">Live</span>
        </div>
      </div>

      {/* Timer Display */}
      <div className="px-4 py-4 text-center border-b border-primary/10">
        <p className="text-3xl font-mono font-bold text-foreground tabular-nums">
          {formatTime(breakdown.elapsedHours, breakdown.elapsedMinutes, breakdown.elapsedSeconds)}
        </p>
        <p className="text-xs text-muted-foreground mt-1">verstreken</p>
      </div>

      {/* Price Breakdown */}
      {!isCompact && (
        <div className="px-4 py-3 space-y-2 text-sm border-b border-primary/10">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Startprijs</span>
            <span className="font-medium">{formatCurrency(breakdown.basePrice)}</span>
          </div>
          {estimatedDistanceKm > 0 && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Afstand (~{estimatedDistanceKm.toFixed(1)}km)</span>
              <span className="font-medium">{formatCurrency(breakdown.distancePrice)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-muted-foreground flex items-center gap-1">
              <Timer className="w-3 h-3" />
              Tijd ({Math.floor(breakdown.elapsedHours * 60 + breakdown.elapsedMinutes)} min)
            </span>
            <span className="font-medium">{formatCurrency(breakdown.timePrice)}</span>
          </div>
          {waitingCost > 0 && (
            <div className="flex justify-between text-warning">
              <span>Wachttijd</span>
              <span className="font-medium">{formatCurrency(waitingCost)}</span>
            </div>
          )}
        </div>
      )}

      {/* Total */}
      <div className="px-4 py-3 bg-primary/5">
        <div className="flex justify-between items-center">
          <div>
            <p className="text-xs text-muted-foreground uppercase tracking-wide">
              Geschatte prijs
            </p>
            {variant === "customer" && (
              <p className="text-[10px] text-muted-foreground mt-0.5">
                (definitieve prijs bij aankomst)
              </p>
            )}
          </div>
          <p className="text-2xl font-bold text-primary">
            {formatCurrency(breakdown.total)}
          </p>
        </div>
        
        {estimatedPrice && variant === "customer" && (
          <div className="mt-2 pt-2 border-t border-primary/10 flex justify-between text-xs">
            <span className="text-muted-foreground">Oorspronkelijke schatting</span>
            <span className="text-muted-foreground">{formatCurrency(estimatedPrice)}</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default RideMeter;
