import { useState } from "react";
import { MapPin, Navigation, AlertCircle, Loader2, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useDriverLocation } from "@/hooks/useDriverLocation";
import { formatDistanceToNow } from "date-fns";
import { nl } from "date-fns/locale";

interface DriverLocationTrackerProps {
  driverId: string;
  className?: string;
}

export function DriverLocationTracker({ driverId, className }: DriverLocationTrackerProps) {
  const {
    currentLocation,
    isTracking,
    isLoading,
    locationError,
    startTracking,
    stopTracking,
    getCurrentLocation,
    isUpdating,
  } = useDriverLocation({ driverId });

  const [isGettingLocation, setIsGettingLocation] = useState(false);

  const handleGetCurrentLocation = async () => {
    setIsGettingLocation(true);
    try {
      await getCurrentLocation();
    } catch (err) {
      console.error("Failed to get location:", err);
    } finally {
      setIsGettingLocation(false);
    }
  };

  return (
    <Card className={cn("", className)}>
      <CardContent className="p-4 space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MapPin className={cn(
              "h-5 w-5",
              isTracking ? "text-success animate-pulse" : "text-muted-foreground"
            )} />
            <span className="font-medium text-sm">GPS Locatie</span>
          </div>
          
          {isTracking ? (
            <Badge variant="default" className="bg-success gap-1">
              <CheckCircle className="h-3 w-3" />
              Actief
            </Badge>
          ) : currentLocation ? (
            <Badge variant="secondary">Gestopt</Badge>
          ) : (
            <Badge variant="outline">Inactief</Badge>
          )}
        </div>

        {/* Location Display */}
        {currentLocation && (
          <div className="p-3 rounded-lg bg-secondary/50 space-y-1">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Coördinaten</span>
              <span className="font-mono text-xs">
                {currentLocation.lat.toFixed(5)}, {currentLocation.lng.toFixed(5)}
              </span>
            </div>
            {currentLocation.timestamp && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Laatst bijgewerkt</span>
                <span className="text-xs">
                  {formatDistanceToNow(new Date(currentLocation.timestamp), { 
                    addSuffix: true, 
                    locale: nl 
                  })}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Error Display */}
        {locationError && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{locationError}</span>
          </div>
        )}

        {/* Controls */}
        <div className="flex gap-2">
          {!isTracking ? (
            <>
              <Button
                onClick={startTracking}
                variant="default"
                className="flex-1 gap-2"
                disabled={isLoading}
              >
                <Navigation className="h-4 w-4" />
                Start Tracking
              </Button>
              <Button
                onClick={handleGetCurrentLocation}
                variant="outline"
                size="icon"
                disabled={isGettingLocation}
              >
                {isGettingLocation ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <MapPin className="h-4 w-4" />
                )}
              </Button>
            </>
          ) : (
            <Button
              onClick={stopTracking}
              variant="destructive"
              className="flex-1 gap-2"
            >
              <Navigation className="h-4 w-4" />
              Stop Tracking
            </Button>
          )}
        </div>

        {/* Status indicator */}
        {isUpdating && (
          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="h-3 w-3 animate-spin" />
            <span>Locatie opslaan...</span>
          </div>
        )}

        {/* Info */}
        <p className="text-xs text-muted-foreground text-center">
          {isTracking 
            ? "Je locatie wordt elke 30 seconden bijgewerkt" 
            : "Start tracking om je locatie te delen met dispatch"
          }
        </p>
      </CardContent>
    </Card>
  );
}
