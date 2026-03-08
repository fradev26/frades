import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Clock, Timer, Euro, Plane } from "lucide-react";

interface PricingWaitingTimeProps {
  pricing: {
    free_waiting_minutes: number;
    waiting_price_per_minute: number;
    airport_free_waiting_minutes?: number;
  };
  onUpdate: (field: string, value: number) => void;
}

export function PricingWaitingTime({ pricing, onUpdate }: PricingWaitingTimeProps) {
  const airportFreeMinutes = pricing.airport_free_waiting_minutes ?? 30;
  const exampleWaiting = 18;
  const billable = Math.max(0, exampleWaiting - pricing.free_waiting_minutes);
  // Per begonnen kwartier
  const billableQuarters = billable > 0 ? Math.ceil(billable / 15) : 0;
  const billableRounded = billableQuarters * 15;
  const waitingCost = billableRounded * pricing.waiting_price_per_minute;

  const exampleAirport = 40;
  const airportBillable = Math.max(0, exampleAirport - airportFreeMinutes);
  const airportQuarters = airportBillable > 0 ? Math.ceil(airportBillable / 15) : 0;
  const airportBillableRounded = airportQuarters * 15;
  const airportCost = airportBillableRounded * pricing.waiting_price_per_minute;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Timer className="h-5 w-5 text-primary" />
            Wachttijd Tarieven
          </CardTitle>
          <CardDescription>
            Configureer de gratis wachttijd en het tarief voor extra wachtminuten. Facturering per begonnen kwartier.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="free_waiting_minutes" className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                Gratis wachttijd (standaard)
              </Label>
              <div className="relative">
                <Input
                  id="free_waiting_minutes"
                  type="number"
                  step="1"
                  min="0"
                  max="60"
                  value={pricing.free_waiting_minutes}
                  onChange={(e) => onUpdate("free_waiting_minutes", parseInt(e.target.value) || 0)}
                  className="pr-12"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">min</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Standaard gratis wachttijd bij ophalen
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="airport_free_waiting_minutes" className="flex items-center gap-2">
                <Plane className="h-4 w-4 text-muted-foreground" />
                Gratis wachttijd (luchthaven)
              </Label>
              <div className="relative">
                <Input
                  id="airport_free_waiting_minutes"
                  type="number"
                  step="1"
                  min="0"
                  max="120"
                  value={airportFreeMinutes}
                  onChange={(e) => onUpdate("airport_free_waiting_minutes", parseInt(e.target.value) || 0)}
                  className="pr-12"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">min</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Extra wachttijd voor luchthavenophalingen
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="waiting_price_per_minute" className="flex items-center gap-2">
                <Euro className="h-4 w-4 text-muted-foreground" />
                Tarief per minuut
              </Label>
              <div className="relative">
                <Input
                  id="waiting_price_per_minute"
                  type="number"
                  step="0.05"
                  min="0"
                  value={pricing.waiting_price_per_minute}
                  onChange={(e) => onUpdate("waiting_price_per_minute", parseFloat(e.target.value) || 0)}
                  className="pr-14"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€/min</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Per begonnen kwartier na de gratis wachttijd
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="bg-secondary/30">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Timer className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <h4 className="font-medium text-sm">Standaard Rit</h4>
                <p className="text-sm text-muted-foreground mt-1">
                  Wachttijd van {exampleWaiting} minuten:
                </p>
                <div className="mt-3 p-3 bg-background rounded-lg space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Totale wachttijd</span>
                    <span>{exampleWaiting} min</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Gratis minuten</span>
                    <span className="text-green-600">-{pricing.free_waiting_minutes} min</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Afgerond per kwartier</span>
                    <span>{billableRounded} min</span>
                  </div>
                  <div className="flex justify-between text-sm font-medium border-t pt-2">
                    <span>Wachttijd kost</span>
                    <span className="text-primary">€{waitingCost.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-secondary/30">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Plane className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <h4 className="font-medium text-sm">Luchthaven Rit</h4>
                <p className="text-sm text-muted-foreground mt-1">
                  Wachttijd van {exampleAirport} minuten:
                </p>
                <div className="mt-3 p-3 bg-background rounded-lg space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Totale wachttijd</span>
                    <span>{exampleAirport} min</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Gratis minuten</span>
                    <span className="text-green-600">-{airportFreeMinutes} min</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Afgerond per kwartier</span>
                    <span>{airportBillableRounded} min</span>
                  </div>
                  <div className="flex justify-between text-sm font-medium border-t pt-2">
                    <span>Wachttijd kost</span>
                    <span className="text-primary">€{airportCost.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="bg-muted/30">
        <CardContent className="pt-6">
          <h4 className="font-medium text-sm mb-3">Hoe werkt het?</h4>
          <div className="space-y-3 text-sm text-muted-foreground">
            <div className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">1</span>
              <p>Chauffeur arriveert en start de wachttijd timer in de app</p>
            </div>
            <div className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">2</span>
              <p>De eerste {pricing.free_waiting_minutes} minuten zijn gratis (luchthaven: {airportFreeMinutes} min)</p>
            </div>
            <div className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">3</span>
              <p>Daarna wordt per begonnen kwartier €{(pricing.waiting_price_per_minute * 15).toFixed(2)} aangerekend</p>
            </div>
            <div className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">4</span>
              <p>Wachttijd stopt automatisch bij start van de rit</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
