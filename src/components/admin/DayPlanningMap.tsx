import { useState, useEffect, useRef } from "react";
import { MapPin, Route, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useMapKitToken } from "@/hooks/useMapKitToken";
import { RideWithDetails } from "@/hooks/useRidesAdmin";
import { format } from "date-fns";

interface DayPlanningMapProps {
  rides: RideWithDetails[];
  isLoading?: boolean;
}

const GENT_CENTER = { latitude: 51.0543, longitude: 3.7174 };

const RIDE_COLORS = [
  "#D4AF37", // gold
  "#3B82F6", // blue
  "#10B981", // green
  "#F59E0B", // amber
  "#8B5CF6", // purple
  "#EF4444", // red
  "#06B6D4", // cyan
  "#EC4899", // pink
];

function useMapKit(token: string | undefined) {
  const [ready, setReady] = useState(false);
  const tokenRef = useRef(token);

  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  useEffect(() => {
    if (!tokenRef.current) return;

    const initMapKit = () => {
      const mk = (window as any).mapkit;
      if (!mk) return;
      try {
        mk.init({
          authorizationCallback: (done: (token: string) => void) =>
            done(tokenRef.current!),
        });
      } catch {
        // Already initialized
      }
      setReady(true);
    };

    if (!(window as any).mapkit) {
      const script = document.createElement("script");
      script.src = "https://cdn.apple-mapkit.com/mk/5.x.x/mapkit.js";
      script.crossOrigin = "anonymous";
      script.onload = initMapKit;
      document.head.appendChild(script);
    } else {
      initMapKit();
    }
  }, []);

  return ready;
}

export function DayPlanningMap({ rides, isLoading }: DayPlanningMapProps) {
  const { data: token, isLoading: tokenLoading } = useMapKitToken();
  const mapKitReady = useMapKit(token);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const overlaysRef = useRef<any[]>([]);
  const annotationsRef = useRef<any[]>([]);

  // Filter rides with coordinates
  const mappableRides = rides.filter(
    (r) => r.pickup_lat && r.pickup_lng && r.dropoff_lat && r.dropoff_lng
  );

  // Group rides by vehicle
  const ridesByVehicle = new Map<string, RideWithDetails[]>();
  for (const ride of mappableRides) {
    const key = ride.vehicle_id || "unassigned";
    if (!ridesByVehicle.has(key)) ridesByVehicle.set(key, []);
    ridesByVehicle.get(key)!.push(ride);
  }

  // Sort each group by pickup_time
  for (const [, vehicleRides] of ridesByVehicle) {
    vehicleRides.sort(
      (a, b) => new Date(a.pickup_time).getTime() - new Date(b.pickup_time).getTime()
    );
  }

  // Create map
  useEffect(() => {
    if (!containerRef.current || !(window as any).mapkit || !mapKitReady) return;
    if (mapRef.current) return;

    const mk = (window as any).mapkit;
    const map = new mk.Map(containerRef.current, {
      center: new mk.Coordinate(GENT_CENTER.latitude, GENT_CENTER.longitude),
      cameraDistance: 30000,
      mapType: mk.Map.MapTypes.Standard,
      showsCompass: mk.FeatureVisibility.Hidden,
      showsMapTypeControl: false,
      isZoomEnabled: true,
      isScrollEnabled: true,
    });
    mapRef.current = map;

    return () => {
      map.destroy();
      mapRef.current = null;
    };
  }, [mapKitReady]);

  // Update markers and routes
  useEffect(() => {
    if (!mapRef.current || !(window as any).mapkit) return;
    const mk = (window as any).mapkit;
    const map = mapRef.current;

    // Clear previous
    if (overlaysRef.current.length) map.removeOverlays(overlaysRef.current);
    if (annotationsRef.current.length) map.removeAnnotations(annotationsRef.current);
    overlaysRef.current = [];
    annotationsRef.current = [];

    if (mappableRides.length === 0) return;

    const newAnnotations: any[] = [];
    const newOverlays: any[] = [];
    let colorIndex = 0;

    for (const [vehicleId, vehicleRides] of ridesByVehicle) {
      const color = RIDE_COLORS[colorIndex % RIDE_COLORS.length];
      colorIndex++;

      for (let i = 0; i < vehicleRides.length; i++) {
        const ride = vehicleRides[i];
        const time = format(new Date(ride.pickup_time), "HH:mm");

        // Pickup marker
        const pickupCoord = new mk.Coordinate(ride.pickup_lat!, ride.pickup_lng!);
        const pickupAnnotation = new mk.MarkerAnnotation(pickupCoord, {
          title: `${time} Ophalen`,
          subtitle: ride.pickup_location?.substring(0, 40),
          color: color,
          glyphText: `${i + 1}`,
        });
        newAnnotations.push(pickupAnnotation);

        // Dropoff marker
        const dropoffCoord = new mk.Coordinate(ride.dropoff_lat!, ride.dropoff_lng!);
        const dropoffAnnotation = new mk.MarkerAnnotation(dropoffCoord, {
          title: `${time} Afzetten`,
          subtitle: ride.dropoff_location?.substring(0, 40),
          color: color,
          glyphText: "✓",
        });
        newAnnotations.push(dropoffAnnotation);

        // Route line (pickup → dropoff)
        const routeLine = new mk.PolylineOverlay(
          [pickupCoord, dropoffCoord],
          {
            style: new mk.Style({
              lineWidth: 4,
              strokeColor: color,
              strokeOpacity: 0.8,
            }),
          }
        );
        newOverlays.push(routeLine);

        // Travel line between rides (dropoff of prev → pickup of next)
        if (i > 0) {
          const prevRide = vehicleRides[i - 1];
          const prevDropoff = new mk.Coordinate(prevRide.dropoff_lat!, prevRide.dropoff_lng!);
          const travelLine = new mk.PolylineOverlay(
            [prevDropoff, pickupCoord],
            {
              style: new mk.Style({
                lineWidth: 2,
                strokeColor: color,
                strokeOpacity: 0.4,
                lineDash: [8, 8],
              }),
            }
          );
          newOverlays.push(travelLine);
        }
      }
    }

    map.addAnnotations(newAnnotations);
    map.addOverlays(newOverlays);
    annotationsRef.current = newAnnotations;
    overlaysRef.current = newOverlays;

    // Fit to show all annotations
    if (newAnnotations.length > 1) {
      const allCoords = newAnnotations.map((a: any) => a.coordinate);
      const region = mk.BoundingRegion
        ? new mk.CoordinateRegion(allCoords[0], new mk.CoordinateSpan(0.1, 0.1))
        : null;
      
      // Use showItems to fit all annotations
      map.showItems(newAnnotations, { animate: true, padding: new mk.Padding(40, 40, 40, 40) });
    }
  }, [mappableRides.length, mapKitReady]);

  const isReady = mapKitReady && !tokenLoading;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3 shrink-0">
        <CardTitle className="flex items-center gap-2 text-base">
          <Route className="w-4 h-4 text-primary" />
          Dagplanning Kaart
          {mappableRides.length > 0 && (
            <Badge variant="secondary" className="ml-auto">
              {mappableRides.length} rit{mappableRides.length !== 1 ? "ten" : ""}
            </Badge>
          )}
        </CardTitle>
        {ridesByVehicle.size > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {Array.from(ridesByVehicle.entries()).map(([vehicleId, vRides], idx) => {
              const vehicle = vRides[0]?.vehicle;
              return (
                <Badge
                  key={vehicleId}
                  variant="outline"
                  className="text-xs"
                  style={{ borderColor: RIDE_COLORS[idx % RIDE_COLORS.length], color: RIDE_COLORS[idx % RIDE_COLORS.length] }}
                >
                  {vehicle?.license_plate || "Geen wagen"} ({vRides.length})
                </Badge>
              );
            })}
          </div>
        )}
      </CardHeader>
      <CardContent className="flex-1 min-h-0">
        {!isReady || isLoading ? (
          <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
            Kaart laden…
          </div>
        ) : mappableRides.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <MapPin className="w-8 h-8 mb-2 opacity-50" />
            <p className="text-sm">Geen ritten met coördinaten</p>
          </div>
        ) : (
          <div
            ref={containerRef}
            className="rounded-lg overflow-hidden border border-border h-full w-full"
            style={{ minHeight: "300px" }}
          />
        )}
      </CardContent>
    </Card>
  );
}
