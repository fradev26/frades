import { useUpdateBlocker, APP_VERSION } from "@/lib/updateBlockers";
import { useQuery } from "@tanstack/react-query";
import { Navigation, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useRideTrack } from "@/hooks/useRideTrack";
import { useRideWakeLock } from "@/hooks/useRideWakeLock";

/** Finds this driver's in-progress ride and records its GPS track. */
export const RideTrackIndicator = ({ driverId }: { driverId: string }) => {
  const { data: rideId } = useQuery({
    queryKey: ["driver-active-track-ride", driverId],
    queryFn: async () => {
      const { data } = await supabase
        .from("rides")
        .select("id")
        .eq("driver_id", driverId)
        .eq("status", "in_progress")
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      return data?.id ?? null;
    },
    refetchInterval: 15_000,
  });

  const { isTracking, permissionDenied, unsupported } = useRideTrack(rideId ?? null);
  useUpdateBlocker("ride-in-progress", !!rideId);
  const wakeLock = useRideWakeLock(!!rideId);

  if (!rideId) return null;

  if (permissionDenied || unsupported) {
    return (
      <div className="mb-3 rounded-lg border border-destructive bg-destructive/10 p-3 text-sm text-destructive flex gap-2">
        <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
        <div>
          <p className="font-semibold">Locatietoegang geweigerd</p>
          <p>De rit kan niet gevolgd worden. Sta locatietoegang toe in de instellingen van je toestel; anders moet je de gereden kilometers manueel ingeven.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-3 rounded-lg border border-border bg-muted/50 p-3 text-xs text-muted-foreground space-y-1">
      <p className="flex items-center gap-2 font-medium text-foreground">
        <Navigation className={`w-3.5 h-3.5 ${isTracking ? "text-primary animate-pulse" : ""}`} />
        {isTracking ? "Rit wordt gevolgd" : "GPS zoeken…"}
        {wakeLock === "active" && (
          <span className="ml-auto rounded border border-border px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground">Scherm blijft aan</span>
        )}
        {(wakeLock === "unsupported" || wakeLock === "failed") && (
          <span className="ml-auto rounded border border-border px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground">Scherm kan uitvallen</span>
        )}
      </p>
      <p>Houd de app open tijdens de rit voor correcte kilometers.</p>
    </div>
  );
};
