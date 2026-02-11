import { useTranslation } from "react-i18next";
import { MapPin, Clock, Car, Star, Phone, Navigation } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { formatDistanceToNow } from "date-fns";
import { nl, enUS, fr, de } from "date-fns/locale";
import type { TrackingData } from "@/hooks/useRideTracking";

const dateLocales: Record<string, any> = { nl, en: enUS, fr, de };

interface TrackingInfoPanelProps {
  tracking: TrackingData;
  compact?: boolean;
}

export function TrackingInfoPanel({ tracking, compact = false }: TrackingInfoPanelProps) {
  const { t, i18n } = useTranslation("common");
  const locale = dateLocales[i18n.language] || nl;

  const statusConfig: Record<string, { label: string; className: string }> = {
    accepted: { label: t("status.accepted"), className: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" },
    in_progress: { label: t("status.inProgress"), className: "bg-primary/10 text-primary" },
    completed: { label: t("status.completed"), className: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" },
    pending: { label: t("status.pending"), className: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" },
  };

  const status = statusConfig[tracking.rideStatus] || statusConfig.pending;

  const etaLabel = tracking.rideStatus === "in_progress"
    ? "ETA bestemming"
    : "ETA ophalen";

  return (
    <div className={`space-y-4 ${compact ? "p-3" : "p-4"}`}>
      {/* ETA Banner */}
      {tracking.etaMinutes != null && (
        <div className="flex items-center justify-between p-3 rounded-xl bg-primary/10">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            <span className="text-sm font-medium text-muted-foreground">{etaLabel}</span>
          </div>
          <span className="text-2xl font-bold text-primary">
            {tracking.etaMinutes} min
          </span>
        </div>
      )}

      {/* Status */}
      <div className="flex items-center justify-between">
        <Badge className={status.className} variant="secondary">{status.label}</Badge>
        {tracking.driverLastUpdate && (
          <span className="text-xs text-muted-foreground">
            Bijgewerkt {formatDistanceToNow(new Date(tracking.driverLastUpdate), { addSuffix: true, locale })}
          </span>
        )}
      </div>

      {/* Route */}
      <div className="space-y-2">
        <div className="flex items-start gap-3">
          <div className="w-2.5 h-2.5 rounded-full bg-success mt-1.5 shrink-0" />
          <span className="text-sm">{tracking.pickupLocation}</span>
        </div>
        <div className="flex items-start gap-3">
          <div className="w-2.5 h-2.5 rounded-full bg-primary mt-1.5 shrink-0" />
          <span className="text-sm">{tracking.dropoffLocation}</span>
        </div>
      </div>

      {!compact && <Separator />}

      {/* Driver Info */}
      {tracking.driverName && !compact && (
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
            <Car className="w-6 h-6 text-muted-foreground" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm">{tracking.driverName}</p>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              {tracking.driverRating && (
                <span className="flex items-center gap-0.5">
                  <Star className="w-3 h-3 fill-primary text-primary" />
                  {tracking.driverRating.toFixed(1)}
                </span>
              )}
              {tracking.vehicleBrand && tracking.vehicleModel && (
                <span>{tracking.vehicleBrand} {tracking.vehicleModel}</span>
              )}
            </div>
            {tracking.vehicleLicensePlate && (
              <p className="text-xs font-mono mt-0.5 text-muted-foreground">
                {tracking.vehicleLicensePlate}
              </p>
            )}
            {tracking.vehicleColor && (
              <p className="text-xs text-muted-foreground capitalize">{tracking.vehicleColor}</p>
            )}
          </div>
        </div>
      )}

      {/* Distance info */}
      {tracking.distanceKm != null && !compact && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Navigation className="w-4 h-4" />
          <span>{tracking.distanceKm.toFixed(1)} km afstand</span>
        </div>
      )}

      {/* Price */}
      {tracking.price != null && !compact && (
        <div className="flex items-center justify-between pt-2 border-t border-border">
          <span className="text-sm text-muted-foreground">Ritprijs</span>
          <span className="font-semibold">EUR {tracking.price.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
}
