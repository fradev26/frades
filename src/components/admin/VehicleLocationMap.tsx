import { useState, useEffect } from "react";
import { MapPin, X, Maximize2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useOnlineDriversLocations } from "@/hooks/useDriverLocation";
import { MapContainer, TileLayer, CircleMarker, Tooltip } from "react-leaflet";
import { openNavigationApp } from "@/lib/utils";
import "leaflet/dist/leaflet.css";

const GENT_CENTER: [number, number] = [51.0543, 3.7174];

// Google Maps-style colored tiles
const TILE_URL = "https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png";

function MapView({ drivers, height }: { drivers: any[]; height: string }) {
  return (
    <MapContainer
      center={GENT_CENTER}
      zoom={13}
      style={{ height, width: "100%" }}
      scrollWheelZoom={true}
      zoomControl={true}
      attributionControl={false}
    >
      <TileLayer url={TILE_URL} />
      {drivers?.map((driver) => (
        <CircleMarker
          key={driver.driverId}
          center={[driver.lat, driver.lng]}
          radius={8}
          pathOptions={{ color: "#fff", fillColor: "hsl(var(--primary))", fillOpacity: 0.9, weight: 2 }}
          eventHandlers={{
            click: () => openNavigationApp(`${driver.lat},${driver.lng}`),
          }}
        >
          <Tooltip direction="top" offset={[0, -8]} permanent={false}>
            {driver.driverName} — tap om te navigeren
          </Tooltip>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}

export default function VehicleLocationMap() {
  const { data: drivers, isLoading } = useOnlineDriversLocations();
  const [fullscreen, setFullscreen] = useState(false);

  const hasDrivers = drivers && drivers.length > 0;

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
    return () => { document.body.style.overflow = ""; };
  }, [fullscreen]);

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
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
        <CardContent>
          {!hasDrivers && !isLoading ? (
            <div className="flex items-center justify-center h-[150px] text-muted-foreground text-sm">
              Geen chauffeurs online
            </div>
          ) : (
            <div
              className="rounded-lg overflow-hidden border border-border cursor-pointer relative group"
              style={{ height: 280 }}
              onClick={() => setFullscreen(true)}
            >
              <div className="absolute top-2 right-2 z-[400] opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                <Button size="icon" variant="secondary" className="h-8 w-8 shadow-md pointer-events-none">
                  <Maximize2 className="w-4 h-4" />
                </Button>
              </div>
              <MapView drivers={drivers || []} height="280px" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Fullscreen overlay - completely separate map instance */}
      {fullscreen && (
        <div className="fixed inset-0 z-[9999] bg-background flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border shrink-0">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary" />
              <h2 className="font-semibold">Live Locaties</h2>
              {hasDrivers && (
                <span className="text-sm text-muted-foreground">
                  — {drivers!.length} chauffeur{drivers!.length !== 1 ? "s" : ""} online
                </span>
              )}
            </div>
            <Button variant="ghost" size="icon" onClick={() => setFullscreen(false)}>
              <X className="w-5 h-5" />
            </Button>
          </div>
          <div className="flex-1 min-h-0">
            <MapView drivers={drivers || []} height="100%" />
          </div>
        </div>
      )}
    </>
  );
}
