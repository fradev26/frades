import { useState } from "react";
import { MapPin, X, Maximize2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useOnlineDriversLocations } from "@/hooks/useDriverLocation";
import { MapContainer, TileLayer, CircleMarker, Tooltip } from "react-leaflet";
import "leaflet/dist/leaflet.css";

const GENT_CENTER: [number, number] = [51.0543, 3.7174];

function MapContent({ drivers }: { drivers: any[] }) {
  return (
    <MapContainer
      center={GENT_CENTER}
      zoom={13}
      style={{ height: "100%", width: "100%" }}
      scrollWheelZoom={true}
      zoomControl={false}
      attributionControl={false}
    >
      <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" />
      {drivers?.map((driver) => (
        <CircleMarker
          key={driver.driverId}
          center={[driver.lat, driver.lng]}
          radius={7}
          pathOptions={{ color: "hsl(var(--primary))", fillColor: "hsl(var(--primary))", fillOpacity: 0.8, weight: 2 }}
        >
          <Tooltip direction="top" offset={[0, -8]}>
            {driver.driverName}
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
              <div className="absolute top-2 right-2 z-[400] opacity-0 group-hover:opacity-100 transition-opacity">
                <Button size="icon" variant="secondary" className="h-8 w-8 shadow-md">
                  <Maximize2 className="w-4 h-4" />
                </Button>
              </div>
              <MapContent drivers={drivers || []} />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Fullscreen overlay */}
      {fullscreen && (
        <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-sm flex flex-col">
          <div className="flex items-center justify-between p-4 border-b border-border">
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
          <div className="flex-1">
            <MapContent drivers={drivers || []} />
          </div>
        </div>
      )}
    </>
  );
}
