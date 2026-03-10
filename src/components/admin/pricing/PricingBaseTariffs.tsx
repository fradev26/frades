import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Euro, Clock, MapPin, Timer } from "lucide-react";

interface PricingBaseTariffsProps {
  pricing: {
    base_price: number;
    price_per_km: number;
    price_per_minute: number;
    hourly_rate: number | null;
  };
  onUpdate: (field: string, value: number) => void;
}

export function PricingBaseTariffs({ pricing, onUpdate }: PricingBaseTariffsProps) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Euro className="h-5 w-5 text-primary" />
            Basistarieven
          </CardTitle>
          <CardDescription>
            De fundamentele tarieven die de basisprijs van elke rit bepalen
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
                Uurtarief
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
              <p className="text-xs text-muted-foreground">Voor ritten op uurbasis</p>
            </div>
          </div>
        </CardContent>
      </Card>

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
                <span className="font-medium ml-1">
                  €{(pricing.base_price + 15 * pricing.price_per_km + 25 * pricing.price_per_minute).toFixed(2)}
                </span>
                <span className="text-muted-foreground ml-1">excl. BTW</span>
              </p>
              <p className="text-sm font-mono mt-1">
                + 6% BTW = 
                <span className="font-bold text-primary ml-1">
                  €{((pricing.base_price + 15 * pricing.price_per_km + 25 * pricing.price_per_minute) * 1.06).toFixed(2)}
                </span>
                <span className="text-muted-foreground ml-1">incl. BTW</span>
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
