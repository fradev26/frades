import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Moon, Calendar, Plane, Clock } from "lucide-react";

interface PricingSurchargesProps {
  pricing: {
    night_surcharge_percent: number | null;
    weekend_surcharge_percent: number | null;
    airport_surcharge: number | null;
    peak_hour_factor: number;
  };
  onUpdate: (field: string, value: number) => void;
}

export function PricingSurcharges({ pricing, onUpdate }: PricingSurchargesProps) {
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
            Locatiegebonden toeslagen
          </CardTitle>
          <CardDescription>
            Extra kosten voor specifieke locaties
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Label htmlFor="airport_surcharge" className="flex items-center gap-2">
              <Plane className="h-4 w-4 text-muted-foreground" />
              Luchthaventoeslag
            </Label>
            <div className="relative max-w-xs">
              <Input
                id="airport_surcharge"
                type="number"
                step="0.01"
                min="0"
                value={pricing.airport_surcharge || 0}
                onChange={(e) => onUpdate("airport_surcharge", parseFloat(e.target.value) || 0)}
                className="pr-8"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Vaste toeslag voor ritten van/naar luchthavens (Zaventem, Charleroi, Schiphol, etc.)
            </p>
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
                +{pricing.night_surcharge_percent || 0}% +{pricing.weekend_surcharge_percent || 0}% +€{(pricing.airport_surcharge || 0).toFixed(2)}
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
