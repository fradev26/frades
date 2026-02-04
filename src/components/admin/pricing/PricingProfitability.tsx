import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Target, TrendingUp, AlertTriangle, Users, Percent, Euro } from "lucide-react";

interface PricingProfitabilityProps {
  pricing: {
    min_driver_revenue_per_hour: number;
    min_business_margin_percent: number;
    target_profit_per_ride: number;
    // For calculations
    base_price: number;
    price_per_km: number;
    price_per_minute: number;
    fuel_cost_per_km: number;
    maintenance_cost_per_km: number;
    tire_wear_per_km: number;
    depreciation_per_km: number;
    driver_cost_per_hour: number;
    insurance_cost_per_hour: number;
    platform_cost_per_hour: number;
    license_cost_per_hour: number;
  };
  onUpdate: (field: string, value: number) => void;
}

export function PricingProfitability({ pricing, onUpdate }: PricingProfitabilityProps) {
  // Calculate example ride profitability (15km, 25min)
  const exampleDistance = 15;
  const exampleDuration = 25;
  const exampleHours = exampleDuration / 60;

  const revenue = 
    pricing.base_price + 
    exampleDistance * pricing.price_per_km + 
    exampleDuration * pricing.price_per_minute;

  const variableCosts = exampleDistance * (
    (pricing.fuel_cost_per_km || 0) +
    (pricing.maintenance_cost_per_km || 0) +
    (pricing.tire_wear_per_km || 0) +
    (pricing.depreciation_per_km || 0)
  );

  const fixedCosts = exampleHours * (
    (pricing.driver_cost_per_hour || 0) +
    (pricing.insurance_cost_per_hour || 0) +
    (pricing.platform_cost_per_hour || 0) +
    (pricing.license_cost_per_hour || 0)
  );

  const totalCosts = variableCosts + fixedCosts;
  const profit = revenue - totalCosts;
  const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
  const driverRevenuePerHour = exampleHours > 0 ? profit / exampleHours : 0;

  const meetsDriverTarget = driverRevenuePerHour >= (pricing.min_driver_revenue_per_hour || 25);
  const meetsMarginTarget = margin >= (pricing.min_business_margin_percent || 20);
  const meetsProfitTarget = profit >= (pricing.target_profit_per_ride || 15);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" />
            Rendementstargets
          </CardTitle>
          <CardDescription>
            Stel minimale marges en winsttargets in voor automatische waarschuwingen
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="min_driver_revenue" className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                Min. chauffeur €/uur
              </Label>
              <div className="relative">
                <Input
                  id="min_driver_revenue"
                  type="number"
                  step="1"
                  min="0"
                  value={pricing.min_driver_revenue_per_hour || 25}
                  onChange={(e) => onUpdate("min_driver_revenue_per_hour", parseFloat(e.target.value) || 0)}
                  className="pr-12"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€/uur</span>
              </div>
              <p className="text-xs text-muted-foreground">Minimum bruto uurloon chauffeur</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="min_margin" className="flex items-center gap-2">
                <Percent className="h-4 w-4 text-muted-foreground" />
                Min. bedrijfsmarge
              </Label>
              <div className="relative">
                <Input
                  id="min_margin"
                  type="number"
                  step="1"
                  min="0"
                  max="100"
                  value={pricing.min_business_margin_percent || 20}
                  onChange={(e) => onUpdate("min_business_margin_percent", parseFloat(e.target.value) || 0)}
                  className="pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">%</span>
              </div>
              <p className="text-xs text-muted-foreground">Minimum winstmarge op omzet</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="target_profit" className="flex items-center gap-2">
                <Euro className="h-4 w-4 text-muted-foreground" />
                Target winst/rit
              </Label>
              <div className="relative">
                <Input
                  id="target_profit"
                  type="number"
                  step="1"
                  min="0"
                  value={pricing.target_profit_per_ride || 15}
                  onChange={(e) => onUpdate("target_profit_per_ride", parseFloat(e.target.value) || 0)}
                  className="pr-8"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€</span>
              </div>
              <p className="text-xs text-muted-foreground">Streefwinst per rit</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Rendementsanalyse
          </CardTitle>
          <CardDescription>
            Berekening op basis van voorbeeldrit (15km, 25 minuten)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h4 className="font-medium">Opbrengst</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Startprijs</span>
                  <span>€{pricing.base_price.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Afstand ({exampleDistance}km × €{pricing.price_per_km.toFixed(2)})</span>
                  <span>€{(exampleDistance * pricing.price_per_km).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Tijd ({exampleDuration}min × €{pricing.price_per_minute.toFixed(2)})</span>
                  <span>€{(exampleDuration * pricing.price_per_minute).toFixed(2)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t font-medium">
                  <span>Totaal omzet</span>
                  <span>€{revenue.toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-medium">Kosten</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Variabele kosten</span>
                  <span>-€{variableCosts.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Vaste kosten</span>
                  <span>-€{fixedCosts.toFixed(2)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t font-medium">
                  <span>Totaal kosten</span>
                  <span>-€{totalCosts.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-6 border-t">
            <div className="grid md:grid-cols-3 gap-4">
              <div className={`p-4 rounded-lg ${meetsProfitTarget ? 'bg-green-500/10' : 'bg-destructive/10'}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Nettowinst</span>
                  {meetsProfitTarget ? (
                    <Badge variant="default" className="bg-green-500">✓</Badge>
                  ) : (
                    <Badge variant="destructive">✗</Badge>
                  )}
                </div>
                <p className={`text-2xl font-bold ${meetsProfitTarget ? 'text-green-600' : 'text-destructive'}`}>
                  €{profit.toFixed(2)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Target: €{(pricing.target_profit_per_ride || 15).toFixed(2)}
                </p>
              </div>

              <div className={`p-4 rounded-lg ${meetsMarginTarget ? 'bg-green-500/10' : 'bg-destructive/10'}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Marge</span>
                  {meetsMarginTarget ? (
                    <Badge variant="default" className="bg-green-500">✓</Badge>
                  ) : (
                    <Badge variant="destructive">✗</Badge>
                  )}
                </div>
                <p className={`text-2xl font-bold ${meetsMarginTarget ? 'text-green-600' : 'text-destructive'}`}>
                  {margin.toFixed(1)}%
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Target: {pricing.min_business_margin_percent || 20}%
                </p>
              </div>

              <div className={`p-4 rounded-lg ${meetsDriverTarget ? 'bg-green-500/10' : 'bg-destructive/10'}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Chauffeur €/uur</span>
                  {meetsDriverTarget ? (
                    <Badge variant="default" className="bg-green-500">✓</Badge>
                  ) : (
                    <Badge variant="destructive">✗</Badge>
                  )}
                </div>
                <p className={`text-2xl font-bold ${meetsDriverTarget ? 'text-green-600' : 'text-destructive'}`}>
                  €{driverRevenuePerHour.toFixed(2)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Target: €{pricing.min_driver_revenue_per_hour || 25}/uur
                </p>
              </div>
            </div>
          </div>

          {(!meetsProfitTarget || !meetsMarginTarget || !meetsDriverTarget) && (
            <div className="mt-4 p-4 rounded-lg bg-destructive/10 flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-destructive">Targets niet behaald</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Overweeg de basistarieven te verhogen of de operationele kosten te verlagen om de rendementstargets te behalen.
                </p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
