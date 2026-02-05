import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Moon, Calendar, Plane, Clock, ArrowRight, ArrowLeft, ArrowLeftRight } from "lucide-react";

interface PricingSurchargesProps {
  pricing: {
    night_surcharge_percent: number | null;
    weekend_surcharge_percent: number | null;
    airport_surcharge: number | null;
    airport_surcharge_to: number | null;
    airport_surcharge_from: number | null;
    peak_hour_factor: number;
  };
  onUpdate: (field: string, value: number) => void;
}

export function PricingSurcharges({ pricing, onUpdate }: PricingSurchargesProps) {
  const airportTo = pricing.airport_surcharge_to ?? pricing.airport_surcharge ?? 0;
  const airportFrom = pricing.airport_surcharge_from ?? (pricing.airport_surcharge ?? 0) * 0.5;

  return (
    <div className="space-y-6">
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
          <div className="grid md:grid-cols-2 gap-4">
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
              <p className="text-xs text-muted-foreground">Procentuele toeslag voor nachtelijke ritten</p>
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
              <p className="text-xs text-muted-foreground">Procentuele toeslag voor weekendritten</p>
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
              <p className="text-xs text-muted-foreground">Multiplier voor spitsuren (1.0 = geen toeslag)</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plane className="h-5 w-5 text-primary" />
            Luchthaven Tarieven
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
              <p className="text-xs text-muted-foreground">
                Hogere toeslag (chauffeur moet terugrijden)
              </p>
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
              <p className="text-xs text-muted-foreground">
                Lagere toeslag (back-to-back kans)
              </p>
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
                <p className="font-medium text-success">+€{airportFrom.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground mt-1">Back-to-back mogelijk</p>
              </div>
              <div className="p-3 rounded-lg bg-background">
                <p className="text-muted-foreground mb-1">Binnen luchthaven</p>
                <p className="font-medium text-success">+€{airportFrom.toFixed(2)}</p>
                <p className="text-xs text-muted-foreground mt-1">Laagste tarief</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-secondary/30">
        <CardContent className="pt-6">
          <h4 className="font-medium text-sm mb-3">Toeslag combinaties</h4>
          <div className="grid md:grid-cols-3 gap-4 text-sm">
            <div className="p-3 rounded-lg bg-background">
              <p className="text-muted-foreground">Zaterdagnacht naar luchthaven</p>
              <p className="font-mono mt-1">
                +{pricing.night_surcharge_percent || 0}% +{pricing.weekend_surcharge_percent || 0}% +€{airportTo.toFixed(2)}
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
        </CardContent>
      </Card>
    </div>
  );
}
