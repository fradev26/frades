import { MapPin } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useOnlineDriversLocations } from "@/hooks/useDriverLocation";
import { MapContainer, TileLayer, CircleMarker, Tooltip } from "react-leaflet";
import "leaflet/dist/leaflet.css";

const GENT_CENTER: [number, number] = [51.0543, 3.7174];

export default function VehicleLocationMap() {
  const { data: drivers, isLoading } = useOnlineDriversLocations();

  const hasDrivers = drivers && drivers.length > 0;

  return (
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
          <div className="rounded-lg overflow-hidden border border-border" style={{ height: 280 }}>
            <MapContainer
              center={GENT_CENTER}
              zoom={13}
              style={{ height: "100%", width: "100%" }}
              scrollWheelZoom={false}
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
          </div>
        )}
      </CardContent>
    </Card>
  );
}
