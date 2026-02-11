import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Loader2, MessageCircle, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useRideTracking } from "@/hooks/useRideTracking";
import { useDriverProximityNotification } from "@/hooks/useDriverProximityNotification";
import { TrackingMap } from "@/components/tracking/TrackingMap";
import { TrackingInfoPanel } from "@/components/tracking/TrackingInfoPanel";
import { ChatPanel } from "@/components/chat/ChatPanel";

export default function TrackRide() {
  const { rideId } = useParams<{ rideId: string }>();
  const { trackingData, isLoading } = useRideTracking(rideId);
  const [showChat, setShowChat] = useState(false);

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
  const isChatActive = ["accepted", "in_progress"].includes(trackingData.rideStatus);

  return (
    <div className={`flex flex-col h-screen bg-background ${showChat ? "overflow-hidden" : ""}`}>
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border shrink-0 z-10 justify-between">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon" className="shrink-0">
            <Link to="/portal/activity">
              <ArrowLeft className="w-5 h-5" />
            </Link>
          </Button>
          <h1 className="font-semibold text-lg">
            {isTrackableRide ? "Live Tracking" : "Rit Details"}
          </h1>
        </div>
        {isChatActive && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowChat(!showChat)}
            className={`${showChat ? "bg-primary text-primary-foreground" : ""}`}
          >
            {showChat ? <X className="w-5 h-5" /> : <MessageCircle className="w-5 h-5" />}
          </Button>
        )}
      </div>

      {/* Main Content */}
      <div className="flex flex-1 min-h-0 gap-4 overflow-hidden">
        {/* Map + Info (left side or full width) */}
        <div className={`flex flex-col transition-all ${showChat ? "flex-1" : "w-full"}`}>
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
            <TrackingInfoPanel tracking={trackingData} compact={showChat} />
          </Card>
        </div>

        {/* Chat Panel (right side on desktop, overlay on mobile) */}
        {showChat && (
          <Card className="shrink-0 w-full sm:w-80 max-h-[50vh] sm:max-h-full rounded-none border-l border-t-0 border-r-0 border-b-0 shadow-lg overflow-hidden">
            <ChatPanel
              rideId={rideId!}
              isActive={isChatActive}
              driverName={trackingData.driverName || undefined}
            />
          </Card>
        )}
      </div>
    </div>
  );
}
