import { useState, useEffect, useRef, useCallback } from "react";
import { MapPin, X, Maximize2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useOnlineDriversLocations } from "@/hooks/useDriverLocation";
import { useMapKitToken } from "@/hooks/useMapKitToken";

const GENT_CENTER = { latitude: 51.0543, longitude: 3.7174 };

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
      mk.init({
        authorizationCallback: (done: (token: string) => void) =>
          done(tokenRef.current!),
      });
      setReady(true);
    };

    // Load MapKit JS script if not already loaded
    if (!(window as any).mapkit) {
      const script = document.createElement("script");
      script.src = "https://cdn.apple-mapkit.com/mk/5.x.x/mapkit.js";
      script.crossOrigin = "anonymous";
      script.onload = initMapKit;
      script.onerror = () => console.error("Failed to load MapKit JS");
      document.head.appendChild(script);
    } else {
      // Already loaded
      initMapKit();
    }
  }, []);

  return ready;
}

function AppleMap({
  drivers,
  height,
  className,
}: {
  drivers: any[];
  height: string;
  className?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const annotationsRef = useRef<any[]>([]);

  // Create map once
  useEffect(() => {
    if (!containerRef.current || !(window as any).mapkit) return;
    if (mapRef.current) return; // already created

    const mk = (window as any).mapkit;
    const map = new mk.Map(containerRef.current, {
      center: new mk.Coordinate(GENT_CENTER.latitude, GENT_CENTER.longitude),
      cameraDistance: 15000,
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
  }, []);

  // Update annotations when drivers change
  useEffect(() => {
    if (!mapRef.current || !(window as any).mapkit) return;
    const mk = (window as any).mapkit;
    const map = mapRef.current;

    // Remove old annotations
    if (annotationsRef.current.length) {
      map.removeAnnotations(annotationsRef.current);
    }

    const newAnnotations = (drivers || []).map((driver) => {
      const coord = new mk.Coordinate(driver.lat, driver.lng);
      const annotation = new mk.MarkerAnnotation(coord, {
        title: driver.driverName,
        color: "#D4AF37", // gold/primary color
        glyphText: "🚗",
      });
      return annotation;
    });

    map.addAnnotations(newAnnotations);
    annotationsRef.current = newAnnotations;
  }, [drivers]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ height, width: "100%" }}
    />
  );
}

export default function VehicleLocationMap({ fullHeight = false }: { fullHeight?: boolean }) {
  const { data: drivers, isLoading } = useOnlineDriversLocations();
  const { data: token, isLoading: tokenLoading } = useMapKitToken();
  const mapKitReady = useMapKit(token);
  const [fullscreen, setFullscreen] = useState(false);

  const hasDrivers = drivers && drivers.length > 0;
  const isReady = mapKitReady && !tokenLoading;

  // Close fullscreen on ESC
  useEffect(() => {
    if (!fullscreen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [fullscreen]);

  // Prevent body scroll when fullscreen
  useEffect(() => {
    if (fullscreen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [fullscreen]);

  return (
    <>
      <Card className={fullHeight ? "h-full flex flex-col" : ""}>
        <CardHeader className="pb-3 shrink-0">
          <CardTitle className="flex items-center gap-2 text-base">
            <MapPin className="w-4 h-4 text-primary" />
            Live Locaties
            {hasDrivers && (
              <span className="text-sm font-normal text-muted-foreground ml-auto">
                {drivers.length} online
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className={fullHeight ? "flex-1 min-h-0" : ""}>
          {!isReady || isLoading ? (
            <div className={`flex items-center justify-center ${fullHeight ? "h-full" : "h-[280px]"} text-muted-foreground text-sm`}>
              Kaart laden…
            </div>
          ) : !hasDrivers ? (
            <div className={`flex items-center justify-center ${fullHeight ? "h-full" : "h-[150px]"} text-muted-foreground text-sm`}>
              Geen chauffeurs online
            </div>
          ) : (
            <div
              className="rounded-lg overflow-hidden border border-border cursor-pointer relative group h-full"
              onClick={() => setFullscreen(true)}
            >
              <div className="absolute top-2 right-2 z-[400] opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                <Button
                  size="icon"
                  variant="secondary"
                  className="h-8 w-8 shadow-md pointer-events-none"
                >
                  <Maximize2 className="w-4 h-4" />
                </Button>
              </div>
              <AppleMap
                drivers={drivers || []}
                height={fullHeight ? "100%" : "280px"}
                className="rounded-lg"
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Fullscreen overlay */}
      {fullscreen && isReady && (
        <div className="fixed inset-0 z-[9999] bg-background flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary" />
              <h2 className="font-semibold">Live Locaties</h2>
              {hasDrivers && (
                <span className="text-sm text-muted-foreground">
                  — {drivers!.length} chauffeur
                  {drivers!.length !== 1 ? "s" : ""} online
                </span>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setFullscreen(false)}
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
          <div className="flex-1 min-h-0">
            <AppleMap drivers={drivers || []} height="100%" />
          </div>
        </div>
      )}
    </>
  );
}
