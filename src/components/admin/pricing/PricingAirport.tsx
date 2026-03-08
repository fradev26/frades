import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plane, ArrowRight, ArrowLeft, ArrowLeftRight, Clock, Timer } from "lucide-react";

interface PricingAirportProps {
  pricing: {
    airport_surcharge: number | null;
    airport_surcharge_to: number | null;
    airport_surcharge_from: number | null;
    airport_free_waiting_minutes: number;
    free_waiting_minutes: number;
    waiting_price_per_minute: number;
  };
  onUpdate: (field: string, value: number) => void;
}

const AIRPORT_PRESETS = [
  { name: "Brussels Airport (Zaventem)", price: 145 },
  { name: "Charleroi Airport", price: 195 },
  { name: "Antwerpen Luchthaven", price: 145 },
  { name: "Eindhoven Airport", price: 195 },
  { name: "Düsseldorf Airport", price: 350 },
  { name: "Lille Airport", price: 195 },
  { name: "Amsterdam Schiphol", price: 395 },
  { name: "Paris CDG", price: 595 },
];

export function PricingAirport({ pricing, onUpdate }: PricingAirportProps) {
  const airportTo = pricing.airport_surcharge_to ?? pricing.airport_surcharge ?? 0;
  const airportFrom = pricing.airport_surcharge_from ?? (pricing.airport_surcharge ?? 0) * 0.5;

  return (
    <div className="space-y-6">
      {/* Directional surcharges */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plane className="h-5 w-5 text-primary" />
            Luchthaven Toeslagen
          </CardTitle>
          <CardDescription>
            Richtingsafhankelijke toeslagen voor luchthaven ritten
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="airport_surcharge_to" className="flex items-center gap-2">
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
                Naar luchthaven
              </Label>
              <div className="relative">
                <Input
                  id="airport_surcharge_to"
                  type="number"
                  step="0.01"
                  min="0"
                  value={airportTo}
                  onChange={(e) => onUpdate("airport_surcharge_to", parseFloat(e.target.value) || 0)}
                  className="pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€</span>
              </div>
              <p className="text-xs text-muted-foreground">Hogere toeslag (chauffeur moet terugrijden)</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="airport_surcharge_from" className="flex items-center gap-2">
                <ArrowLeft className="h-4 w-4 text-muted-foreground" />
                Vanaf luchthaven
              </Label>
              <div className="relative">
                <Input
                  id="airport_surcharge_from"
                  type="number"
                  step="0.01"
                  min="0"
                  value={airportFrom}
                  onChange={(e) => onUpdate("airport_surcharge_from", parseFloat(e.target.value) || 0)}
                  className="pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€</span>
              </div>
              <p className="text-xs text-muted-foreground">Lagere toeslag (back-to-back kans)</p>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-secondary/50 space-y-3">
            <h4 className="font-medium text-sm flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4" />
              Richting logica
            </h4>
            <div className="grid md:grid-cols-3 gap-3 text-sm">
              <div className="p-3 rounded-lg bg-background">
                <p className="text-muted-foreground mb-1">Gent → Airport</p>
                <p className="font-medium text-primary">+€{airportTo.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground mt-1">Dead mileage retour</p>
              </div>
              <div className="p-3 rounded-lg bg-background">
                <p className="text-muted-foreground mb-1">Airport → Gent</p>
                <p className="font-medium text-green-600">+€{airportFrom.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground mt-1">Back-to-back mogelijk</p>
              </div>
              <div className="p-3 rounded-lg bg-background">
                <p className="text-muted-foreground mb-1">Ophaal × 2,25</p>
                <p className="font-medium text-primary">×2.25</p>
                <p className="text-xs text-muted-foreground mt-1">Multiplier ophaalrit</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Airport presets */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Plane className="h-4 w-4 text-primary" />
            Vaste Luchthaventarieven
          </CardTitle>
          <CardDescription>
            Referentieprijzen voor populaire luchthavens (vanuit Gent)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-3">
            {AIRPORT_PRESETS.map((a) => (
              <div key={a.name} className="p-3 rounded-lg border bg-background">
                <p className="text-sm font-medium truncate">{a.name}</p>
                <p className="text-lg font-bold text-primary mt-1">€{a.price}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Airport waiting time */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Timer className="h-4 w-4 text-primary" />
            Wachttijd Luchthaven
          </CardTitle>
          <CardDescription>
            Luchthavenophalingen krijgen extra gratis wachttijd i.v.m. bagageafhaling en douane
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Plane className="h-4 w-4 text-muted-foreground" />
                Gratis wachttijd luchthaven
              </Label>
              <div className="relative">
                <Input
                  type="number"
                  step="1"
                  min="0"
                  max="120"
                  value={pricing.airport_free_waiting_minutes}
                  onChange={(e) => onUpdate("airport_free_waiting_minutes", parseInt(e.target.value) || 0)}
                  className="pr-12"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">min</span>
              </div>
              <p className="text-xs text-muted-foreground">
                vs. standaard {pricing.free_waiting_minutes} min gratis
              </p>
            </div>

            <div className="p-4 rounded-lg bg-secondary/50">
              <h4 className="font-medium text-sm mb-2">Voorbeeld: 40 min wachten</h4>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Gratis</span>
                  <span className="text-green-600">-{pricing.airport_free_waiting_minutes} min</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Te betalen</span>
                  <span>{Math.max(0, 40 - pricing.airport_free_waiting_minutes)} min</span>
                </div>
                <div className="flex justify-between font-medium border-t pt-1">
                  <span>Kost</span>
                  <span className="text-primary">
                    €{(Math.ceil(Math.max(0, 40 - pricing.airport_free_waiting_minutes) / 15) * 15 * pricing.waiting_price_per_minute).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
