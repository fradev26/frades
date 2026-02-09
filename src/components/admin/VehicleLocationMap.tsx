import { MapPin, Radio } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useOnlineDriversLocations } from "@/hooks/useDriverLocation";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { formatDistanceToNow } from "date-fns";
import { nl } from "date-fns/locale";

// Fix default marker icon issue with webpack/vite
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

const GENT_CENTER: [number, number] = [51.0543, 3.7174];

export default function VehicleLocationMap() {
  const { data: drivers, isLoading } = useOnlineDriversLocations();

  const hasDrivers = drivers && drivers.length > 0;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          <MapPin className="w-5 h-5 text-primary" />
          Live Locaties
          {hasDrivers && (
            <span className="flex items-center gap-1 text-sm font-normal text-muted-foreground ml-auto">
              <Radio className="w-3.5 h-3.5 text-green-500 animate-pulse" />
              {drivers.length} online
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!hasDrivers && !isLoading ? (
          <div className="flex items-center justify-center h-[200px] text-muted-foreground border border-dashed rounded-lg">
            <div className="text-center">
              <MapPin className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p>Geen chauffeurs online</p>
              <p className="text-xs mt-1">Locaties verschijnen wanneer chauffeurs online gaan</p>
            </div>
          </div>
        ) : (
          <div className="rounded-lg overflow-hidden border border-border" style={{ height: 350 }}>
            <MapContainer
              center={GENT_CENTER}
              zoom={13}
              style={{ height: "100%", width: "100%" }}
              scrollWheelZoom={true}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {drivers?.map((driver) => (
                <Marker key={driver.driverId} position={[driver.lat, driver.lng]}>
                  <Popup>
                    <div className="text-sm">
                      <p className="font-semibold">{driver.driverName}</p>
                      {driver.lastUpdate && (
                        <p className="text-xs text-gray-500">
                          {formatDistanceToNow(new Date(driver.lastUpdate), {
                            addSuffix: true,
                            locale: nl,
                          })}
                        </p>
                      )}
                    </div>
                  </Popup>
                </Marker>
              ))}
            </MapContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
