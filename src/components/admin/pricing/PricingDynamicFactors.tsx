import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { TrendingUp, Car, Cloud, CalendarDays, MapPin, Home } from "lucide-react";

interface PricingDynamicFactorsProps {
  pricing: {
    surge_enabled: boolean;
    min_surge_multiplier: number;
    max_surge_multiplier: number;
    traffic_factor: number;
    weather_factor: number;
    event_factor: number;
    hq_location: { lat: number; lng: number } | null;
    empty_km_cost: number;
    base_new_ride_probability: number;
  };
  onUpdate: (field: string, value: number | boolean | { lat: number; lng: number } | null) => void;
}

export function PricingDynamicFactors({ pricing, onUpdate }: PricingDynamicFactorsProps) {
  const hqLocation = pricing.hq_location as { lat: number; lng: number } | null;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Surge Pricing
          </CardTitle>
          <CardDescription>
            Automatische prijsverhoging bij hoge vraag
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="surge_enabled" className="text-base">Surge pricing activeren</Label>
              <p className="text-sm text-muted-foreground">
                Pas prijzen automatisch aan op basis van vraag/aanbod
              </p>
            </div>
            <Switch
              id="surge_enabled"
              checked={pricing.surge_enabled || false}
              onCheckedChange={(checked) => onUpdate("surge_enabled", checked)}
            />
          </div>

          {pricing.surge_enabled && (
            <div className="grid md:grid-cols-2 gap-4 pt-4 border-t">
              <div className="space-y-2">
                <Label htmlFor="min_surge" className="flex items-center gap-2">
                  Minimum multiplier
                </Label>
                <div className="relative">
                  <Input
                    id="min_surge"
                    type="number"
                    step="0.1"
                    min="1"
                    max="2"
                    value={pricing.min_surge_multiplier || 1}
                    onChange={(e) => onUpdate("min_surge_multiplier", parseFloat(e.target.value) || 1)}
                    className="pr-8"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">×</span>
                </div>
                <p className="text-xs text-muted-foreground">Standaard altijd 1.0</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="max_surge" className="flex items-center gap-2">
                  Maximum multiplier
                </Label>
                <div className="relative">
                  <Input
                    id="max_surge"
                    type="number"
                    step="0.1"
                    min="1"
                    max="5"
                    value={pricing.max_surge_multiplier || 2.5}
                    onChange={(e) => onUpdate("max_surge_multiplier", parseFloat(e.target.value) || 2.5)}
                    className="pr-8"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">×</span>
                </div>
                <p className="text-xs text-muted-foreground">Maximale prijsverhoging</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Car className="h-5 w-5 text-primary" />
            Risicofactoren
          </CardTitle>
          <CardDescription>
            Multipliers die de prijs beïnvloeden op basis van externe factoren
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="traffic_factor" className="flex items-center gap-2">
                <Car className="h-4 w-4 text-muted-foreground" />
                Verkeersfactor
              </Label>
              <div className="relative">
                <Input
                  id="traffic_factor"
                  type="number"
                  step="0.01"
                  min="1"
                  max="2"
                  value={pricing.traffic_factor || 1}
                  onChange={(e) => onUpdate("traffic_factor", parseFloat(e.target.value) || 1)}
                  className="pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">×</span>
              </div>
              <p className="text-xs text-muted-foreground">1.0 = normaal verkeer</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="weather_factor" className="flex items-center gap-2">
                <Cloud className="h-4 w-4 text-muted-foreground" />
                Weerfactor
              </Label>
              <div className="relative">
                <Input
                  id="weather_factor"
                  type="number"
                  step="0.01"
                  min="1"
                  max="2"
                  value={pricing.weather_factor || 1}
                  onChange={(e) => onUpdate("weather_factor", parseFloat(e.target.value) || 1)}
                  className="pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">×</span>
              </div>
              <p className="text-xs text-muted-foreground">1.0 = normaal weer</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="event_factor" className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-muted-foreground" />
                Evenementfactor
              </Label>
              <div className="relative">
                <Input
                  id="event_factor"
                  type="number"
                  step="0.01"
                  min="1"
                  max="3"
                  value={pricing.event_factor || 1}
                  onChange={(e) => onUpdate("event_factor", parseFloat(e.target.value) || 1)}
                  className="pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">×</span>
              </div>
              <p className="text-xs text-muted-foreground">1.0 = geen evenement</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Home className="h-5 w-5 text-primary" />
            Repositionering
          </CardTitle>
          <CardDescription>
            Instellingen voor lege kilometers en terugrit naar thuisbasis
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="hq_lat" className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                HQ Locatie (Latitude)
              </Label>
              <Input
                id="hq_lat"
                type="number"
                step="0.0001"
                placeholder="bv. 51.0543"
                value={hqLocation?.lat || ""}
                onChange={(e) => {
                  const lat = parseFloat(e.target.value);
                  if (!isNaN(lat)) {
                    onUpdate("hq_location", { lat, lng: hqLocation?.lng || 0 });
                  } else if (e.target.value === "") {
                    onUpdate("hq_location", null);
                  }
                }}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="hq_lng" className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                HQ Locatie (Longitude)
              </Label>
              <Input
                id="hq_lng"
                type="number"
                step="0.0001"
                placeholder="bv. 3.7174"
                value={hqLocation?.lng || ""}
                onChange={(e) => {
                  const lng = parseFloat(e.target.value);
                  if (!isNaN(lng)) {
                    onUpdate("hq_location", { lat: hqLocation?.lat || 0, lng });
                  } else if (e.target.value === "") {
                    onUpdate("hq_location", null);
                  }
                }}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="empty_km_cost" className="flex items-center gap-2">
                Kost per lege km
              </Label>
              <div className="relative">
                <Input
                  id="empty_km_cost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={pricing.empty_km_cost || 0}
                  onChange={(e) => onUpdate("empty_km_cost", parseFloat(e.target.value) || 0)}
                  className="pr-12"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€/km</span>
              </div>
              <p className="text-xs text-muted-foreground">Kost die wordt doorberekend voor lege kilometers</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="new_ride_prob" className="flex items-center gap-2">
                Kans op nieuwe rit
              </Label>
              <div className="relative">
                <Input
                  id="new_ride_prob"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={pricing.base_new_ride_probability || 0.3}
                  onChange={(e) => onUpdate("base_new_ride_probability", parseFloat(e.target.value) || 0.3)}
                  className="pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
              </div>
              <p className="text-xs text-muted-foreground">0.0 - 1.0 (30% = 0.3)</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
