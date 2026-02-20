import { useState } from "react";
import { format, Locale } from "date-fns";
import { nl, enUS, fr, de } from "date-fns/locale";
import { Clock, MapPin, Navigation, Pencil, X, RotateCcw, Star, Locate, ChevronDown, ChevronUp } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { RideMeter } from "@/components/rides/RideMeter";
import { usePricingConfig } from "@/hooks/usePricing";
import { useRideTracking } from "@/hooks/useRideTracking";
import { TrackingMap } from "@/components/tracking/TrackingMap";
import { TrackingInfoPanel } from "@/components/tracking/TrackingInfoPanel";

const dateLocales: Record<string, Locale> = { nl, en: enUS, fr, de };

export interface CustomerRide {
  id: string;
  pickupLocation: string;
  dropoffLocation: string;
  pickupTime: string;
  price: number;
  status: "pending" | "accepted" | "in_progress" | "completed" | "cancelled";
  driverId?: string | null;
  startedAt?: string | null;
  estimatedDistanceKm?: number | null;
  estimatedDurationMinutes?: number | null;
  actualWaitingMinutes?: number | null;
  waitingCost?: number | null;
}

interface CustomerRideCardProps {
  ride: CustomerRide;
  variant: "planned" | "past";
  onEdit?: (ride: CustomerRide) => void;
  onCancel?: (id: string) => void;
  onRebook?: (ride: CustomerRide) => void;
  onRate?: (ride: CustomerRide) => void;
  rating?: number;
}

const canCancel = (pickupTime: string): boolean => {
  const pickup = new Date(pickupTime);
  const now = new Date();
  const hoursUntilPickup = (pickup.getTime() - now.getTime()) / (1000 * 60 * 60);
  return hoursUntilPickup > 24;
};

const getHoursUntilPickup = (pickupTime: string): number => {
  const pickup = new Date(pickupTime);
  const now = new Date();
  return Math.max(0, (pickup.getTime() - now.getTime()) / (1000 * 60 * 60));
};


const CustomerRideCard = ({
  ride,
  variant,
  onEdit,
  onCancel,
  onRebook,
  onRate,
  rating,
}: CustomerRideCardProps) => {
  const { t, i18n } = useTranslation('common');
  const { data: pricing } = usePricingConfig();
  const currentLocale = dateLocales[i18n.language] || nl;
  const [showTracking, setShowTracking] = useState(false);
  
  const isTrackable = ["accepted", "in_progress"].includes(ride.status);
  const { trackingData } = useRideTracking(isTrackable ? ride.id : undefined);
  
  const pickupDate = new Date(ride.pickupTime);
  const canCancelRide = canCancel(ride.pickupTime);
  const hoursLeft = getHoursUntilPickup(ride.pickupTime);
  const showRateButton = variant === "past" && ride.status === "completed" && !rating;
  const showMeter = ride.status === "in_progress" && ride.startedAt && pricing;

  const getStatusConfig = (status: CustomerRide['status']) => {
    const configs = {
      pending: {
        label: t('status.pending'),
        className: "bg-amber-200 text-amber-900 dark:bg-amber-800/40 dark:text-amber-300",
      },
      accepted: {
        label: t('status.accepted'),
        className: "bg-emerald-200 text-emerald-900 dark:bg-emerald-800/40 dark:text-emerald-300",
      },
      in_progress: {
        label: t('status.inProgress'),
        className: "bg-blue-200 text-blue-900 dark:bg-blue-800/40 dark:text-blue-300",
      },
      completed: {
        label: t('status.completed'),
        className: "bg-green-200 text-green-900 dark:bg-green-800/40 dark:text-green-300",
      },
      cancelled: {
        label: t('status.cancelled'),
        className: "bg-red-200 text-red-900 dark:bg-red-800/40 dark:text-red-300",
      },
    };
    return configs[status];
  };

  const statusConfig = getStatusConfig(ride.status);

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        {/* Date Header */}
        <div className="bg-muted px-4 py-2 border-b border-border">
          <span className="text-sm font-medium text-foreground">
            {format(pickupDate, "d MMM yyyy", { locale: currentLocale })}
          </span>
        </div>

        {/* Time and Status Row */}
        <div className="px-4 py-3 flex items-center justify-between border-b border-border">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Clock className="w-4 h-4" />
            <span className="text-sm font-medium">
              {format(pickupDate, "HH:mm")}
            </span>
          </div>
          <Badge className={statusConfig.className} variant="secondary">
            {statusConfig.label}
          </Badge>
        </div>

        {/* Route */}
        <div className="px-4 py-3 space-y-2 border-b border-border">
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 rounded-full bg-success mt-1.5 shrink-0" />
            <span className="text-sm text-foreground line-clamp-1">
              {ride.pickupLocation}
            </span>
          </div>
          <div className="flex items-start gap-3">
            <div className="w-2 h-2 rounded-full bg-primary mt-1.5 shrink-0" />
            <span className="text-sm text-foreground line-clamp-1">
              {ride.dropoffLocation}
            </span>
          </div>
        </div>

        {/* Live Meter for in_progress rides */}
        {showMeter && (
          <div className="px-4 py-3 border-b border-border">
            <RideMeter
              startedAt={ride.startedAt!}
              basePrice={pricing.base_price}
              estimatedPrice={ride.price}
              waitingCost={ride.waitingCost || 0}
              pricePerMinute={pricing.price_per_minute}
              pricePerKm={pricing.price_per_km}
              estimatedDistanceKm={ride.estimatedDistanceKm || 0}
              variant="customer"
            />
          </div>
        )}

        {/* Inline Tracking */}
        {isTrackable && trackingData && (
          <div className="border-b border-border">
            <button
              onClick={() => setShowTracking(!showTracking)}
              className="w-full px-4 py-2.5 flex items-center justify-between text-sm font-medium text-primary hover:bg-primary/5 transition-colors"
            >
              <span className="flex items-center gap-2">
                <Locate className="w-4 h-4" />
                {trackingData.etaMinutes != null
                  ? `Live tracking — ETA ${trackingData.etaMinutes} min`
                  : "Live tracking"}
              </span>
              {showTracking ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showTracking && (
              <div>
                <div className="h-48 border-t border-border">
                  <TrackingMap tracking={trackingData} height="192px" />
                </div>
                <TrackingInfoPanel tracking={trackingData} compact />
                <div className="px-4 pb-3">
                  <Button asChild variant="outline" size="sm" className="w-full">
                    <Link to={`/track/${ride.id}`}>
                      <Navigation className="w-4 h-4 mr-2" />
                      Fullscreen tracking
                    </Link>
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Price and Actions */}
        <div className="px-4 py-3 flex items-center justify-between">
          <span className="text-sm font-semibold text-foreground">
            EUR {ride.price.toFixed(2)}
          </span>

          <div className="flex items-center gap-2">
            {variant === "planned" && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onEdit?.(ride)}
                  className="h-8 px-3"
                >
                  <Pencil className="w-4 h-4 mr-1" />
                  {t('edit')}
                </Button>

                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => onCancel?.(ride.id)}
                          disabled={!canCancelRide}
                          className="h-8 px-3 text-destructive hover:text-destructive hover:bg-destructive/10"
                        >
                          <X className="w-4 h-4 mr-1" />
                          {t('cancel')}
                        </Button>
                      </div>
                    </TooltipTrigger>
                    {!canCancelRide && (
                      <TooltipContent>
                        <p>
                          {t('cancellationPolicy')}
                          {hoursLeft > 0 && ` (${Math.round(hoursLeft)} ${t('hoursRemaining')})`}
                        </p>
                      </TooltipContent>
                    )}
                  </Tooltip>
                </TooltipProvider>
              </>
            )}

            {variant === "past" && ride.status === "completed" && (
              <div className="flex items-center gap-2">
                {rating ? (
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Star className="w-4 h-4 fill-primary text-primary" />
                    <span>{rating}/5</span>
                  </div>
                ) : (
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => onRate?.(ride)}
                    className="h-8 px-3"
                  >
                    <Star className="w-4 h-4 mr-1" />
                    {t('rate')}
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onRebook?.(ride)}
                  className="h-8 px-3"
                >
                  <RotateCcw className="w-4 h-4 mr-1" />
                  {t('rebook')}
                </Button>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default CustomerRideCard;
