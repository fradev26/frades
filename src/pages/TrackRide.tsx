import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useRideTracking } from "@/hooks/useRideTracking";
import { useDriverProximityNotification } from "@/hooks/useDriverProximityNotification";
import { TrackingMap } from "@/components/tracking/TrackingMap";
import { TrackingInfoPanel } from "@/components/tracking/TrackingInfoPanel";

export default function TrackRide() {
  const { rideId } = useParams<{ rideId: string }>();
  const { trackingData, isLoading } = useRideTracking(rideId);

  // Trigger proximity notification when driver is within 2 minutes
  const isTrackable = trackingData && ["accepted", "in_progress"].includes(trackingData.rideStatus);
  useDriverProximityNotification({
    etaMinutes: trackingData?.etaMinutes ?? null,
    isActive: isTrackable ?? false,
    driverName: trackingData?.driverName ?? null,
    rideId,
    proximityThreshold: 2,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!trackingData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-background p-4 gap-4">
        <p className="text-muted-foreground">Rit niet gevonden</p>
        <Button asChild variant="outline">
          <Link to="/portal/activity">Terug naar ritten</Link>
        </Button>
      </div>
    );
  }

  const isTrackableRide = ["accepted", "in_progress"].includes(trackingData.rideStatus);

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0 z-10">
        <Button asChild variant="ghost" size="icon" className="shrink-0">
          <Link to="/portal/activity">
            <ArrowLeft className="w-5 h-5" />
          </Link>
        </Button>
        <h1 className="font-semibold text-lg">
          {isTrackableRide ? "Live Tracking" : "Rit Details"}
        </h1>
      </div>

      {/* Map */}
      <div className="flex-1 min-h-0 relative">
        {isTrackableRide && trackingData.driverLat ? (
          <TrackingMap tracking={trackingData} />
        ) : (
          <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
            {isTrackableRide
              ? "Wachten op chauffeur locatie…"
              : "Tracking niet beschikbaar voor deze rit"}
          </div>
        )}
      </div>

      {/* Bottom Info Panel */}
      <Card className="shrink-0 rounded-t-2xl rounded-b-none border-t border-x-0 border-b-0 shadow-[0_-4px_20px_rgba(0,0,0,0.1)]">
        <TrackingInfoPanel tracking={trackingData} />
      </Card>
    </div>
  );
}
