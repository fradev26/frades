import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Clock, Timer, Euro } from "lucide-react";

interface PricingWaitingTimeProps {
  pricing: {
    free_waiting_minutes: number;
    waiting_price_per_minute: number;
  };
  onUpdate: (field: string, value: number) => void;
}

export function PricingWaitingTime({ pricing, onUpdate }: PricingWaitingTimeProps) {
  const exampleWaiting = 18; // 18 minutes waiting
  const billable = Math.max(0, exampleWaiting - pricing.free_waiting_minutes);
  const waitingCost = billable * pricing.waiting_price_per_minute;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Timer className="h-5 w-5 text-primary" />
            Wachttijd Tarieven
          </CardTitle>
          <CardDescription>
            Configureer de gratis wachttijd en het tarief voor extra wachtminuten
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="free_waiting_minutes" className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                Gratis wachttijd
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
                Aantal minuten gratis wachttijd bij ophalen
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
                Tarief per minuut na de gratis wachttijd
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-secondary/30">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Timer className="h-5 w-5 text-primary" />
            </div>
            <div className="flex-1">
              <h4 className="font-medium text-sm">Wachttijd Berekening</h4>
              <p className="text-sm text-muted-foreground mt-1">
                Bij een wachttijd van {exampleWaiting} minuten:
              </p>
              <div className="mt-3 p-3 bg-background rounded-lg space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Totale wachttijd</span>
                  <span>{exampleWaiting} min</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Gratis minuten</span>
                  <span className="text-success">-{pricing.free_waiting_minutes} min</span>
                </div>
                <div className="flex justify-between text-sm border-t pt-2">
                  <span className="text-muted-foreground">Factureerbare minuten</span>
                  <span>{billable} min</span>
                </div>
                <div className="flex justify-between text-sm font-medium">
                  <span>Wachttijd kost</span>
                  <span className="text-primary">
                    {billable} × €{pricing.waiting_price_per_minute.toFixed(2)} = €{waitingCost.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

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
              <p>De eerste {pricing.free_waiting_minutes} minuten zijn gratis</p>
            </div>
            <div className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">3</span>
              <p>Daarna wordt €{pricing.waiting_price_per_minute.toFixed(2)} per minuut aangerekend</p>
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
