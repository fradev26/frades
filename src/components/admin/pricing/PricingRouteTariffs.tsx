import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Euro, Clock, MapPin, Timer, Moon, Calendar } from "lucide-react";

interface PricingRouteTariffsProps {
  pricing: {
    base_price: number;
    price_per_km: number;
    price_per_minute: number;
    hourly_rate: number | null;
    night_surcharge_percent: number | null;
    weekend_surcharge_percent: number | null;
    peak_hour_factor: number;
  };
  onUpdate: (field: string, value: number) => void;
}

export function PricingRouteTariffs({ pricing, onUpdate }: PricingRouteTariffsProps) {
  return (
    <div className="space-y-6">
      {/* Base tariffs */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Euro className="h-5 w-5 text-primary" />
            Basistarieven
          </CardTitle>
          <CardDescription>
            De fundamentele tarieven die de basisprijs van elke route-rit bepalen
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="base_price" className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                Startprijs
              </Label>
              <div className="relative">
                <Input
                  id="base_price"
                  type="number"
                  step="0.01"
                  min="0"
                  value={pricing.base_price}
                  onChange={(e) => onUpdate("base_price", parseFloat(e.target.value) || 0)}
                  className="pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€</span>
              </div>
              <p className="text-xs text-muted-foreground">Vaste kost bij aanvang van elke rit</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="price_per_km" className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                Prijs per kilometer
              </Label>
              <div className="relative">
                <Input
                  id="price_per_km"
                  type="number"
                  step="0.01"
                  min="0"
                  value={pricing.price_per_km}
                  onChange={(e) => onUpdate("price_per_km", parseFloat(e.target.value) || 0)}
                  className="pr-12"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€/km</span>
              </div>
              <p className="text-xs text-muted-foreground">Tarief per gereden kilometer</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="price_per_minute" className="flex items-center gap-2">
                <Timer className="h-4 w-4 text-muted-foreground" />
                Prijs per minuut
              </Label>
              <div className="relative">
                <Input
                  id="price_per_minute"
                  type="number"
                  step="0.01"
                  min="0"
                  value={pricing.price_per_minute}
                  onChange={(e) => onUpdate("price_per_minute", parseFloat(e.target.value) || 0)}
                  className="pr-14"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€/min</span>
              </div>
              <p className="text-xs text-muted-foreground">Tijdstarief voor ritten</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="hourly_rate" className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                Uurtarief (fallback)
              </Label>
              <div className="relative">
                <Input
                  id="hourly_rate"
                  type="number"
                  step="0.01"
                  min="0"
                  value={pricing.hourly_rate || 45}
                  onChange={(e) => onUpdate("hourly_rate", parseFloat(e.target.value) || 0)}
                  className="pr-12"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€/uur</span>
              </div>
              <p className="text-xs text-muted-foreground">Standaard uurtarief als fallback</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Time-based surcharges */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Moon className="h-5 w-5 text-primary" />
            Tijdsgebonden toeslagen
          </CardTitle>
          <CardDescription>
            Extra kosten die afhankelijk zijn van het tijdstip van de rit
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="night_surcharge" className="flex items-center gap-2">
                <Moon className="h-4 w-4 text-muted-foreground" />
                Nachttoeslag (22:00 - 06:00)
              </Label>
              <div className="relative">
                <Input
                  id="night_surcharge"
                  type="number"
                  min="0"
                  max="100"
                  value={pricing.night_surcharge_percent || 0}
                  onChange={(e) => onUpdate("night_surcharge_percent", parseInt(e.target.value) || 0)}
                  className="pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="weekend_surcharge" className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                Weekendtoeslag (Za & Zo)
              </Label>
              <div className="relative">
                <Input
                  id="weekend_surcharge"
                  type="number"
                  min="0"
                  max="100"
                  value={pricing.weekend_surcharge_percent || 0}
                  onChange={(e) => onUpdate("weekend_surcharge_percent", parseInt(e.target.value) || 0)}
                  className="pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="peak_hour_factor" className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                Piekuren factor (7-9u & 17-19u)
              </Label>
              <div className="relative">
                <Input
                  id="peak_hour_factor"
                  type="number"
                  step="0.01"
                  min="1"
                  max="3"
                  value={pricing.peak_hour_factor || 1}
                  onChange={(e) => onUpdate("peak_hour_factor", parseFloat(e.target.value) || 1)}
                  className="pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">×</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Example calculation */}
      <Card className="bg-secondary/30">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Euro className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h4 className="font-medium text-sm">Voorbeeld berekening</h4>
              <p className="text-sm text-muted-foreground mt-1">
                Een rit van 15 km in 25 minuten:
              </p>
              <p className="text-sm font-mono mt-2">
                €{pricing.base_price.toFixed(2)} + (15 × €{pricing.price_per_km.toFixed(2)}) + (25 × €{pricing.price_per_minute.toFixed(2)}) = 
                <span className="font-bold text-primary ml-1">
                  €{(pricing.base_price + 15 * pricing.price_per_km + 25 * pricing.price_per_minute).toFixed(2)}
                </span>
              </p>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t">
            <h4 className="font-medium text-sm mb-3">Toeslag combinaties</h4>
            <div className="grid md:grid-cols-3 gap-4 text-sm">
              <div className="p-3 rounded-lg bg-background">
                <p className="text-muted-foreground">Zaterdagnacht</p>
                <p className="font-mono mt-1">
                  +{pricing.night_surcharge_percent || 0}% +{pricing.weekend_surcharge_percent || 0}%
                </p>
              </div>
              <div className="p-3 rounded-lg bg-background">
                <p className="text-muted-foreground">Doordeweekse spits</p>
                <p className="font-mono mt-1">×{(pricing.peak_hour_factor || 1).toFixed(2)}</p>
              </div>
              <div className="p-3 rounded-lg bg-background">
                <p className="text-muted-foreground">Zondagmiddag</p>
                <p className="font-mono mt-1">+{pricing.weekend_surcharge_percent || 0}%</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
