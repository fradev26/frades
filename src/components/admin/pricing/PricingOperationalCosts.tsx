import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Fuel, Wrench, CircleDot, TrendingDown, Users, Shield, Cpu, FileText } from "lucide-react";

interface PricingOperationalCostsProps {
  pricing: {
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

export function PricingOperationalCosts({ pricing, onUpdate }: PricingOperationalCostsProps) {
  const totalVariablePerKm = 
    (pricing.fuel_cost_per_km || 0) + 
    (pricing.maintenance_cost_per_km || 0) + 
    (pricing.tire_wear_per_km || 0) + 
    (pricing.depreciation_per_km || 0);

  const totalFixedPerHour = 
    (pricing.driver_cost_per_hour || 0) + 
    (pricing.insurance_cost_per_hour || 0) + 
    (pricing.platform_cost_per_hour || 0) + 
    (pricing.license_cost_per_hour || 0);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Fuel className="h-5 w-5 text-primary" />
            Variabele kosten (per km)
          </CardTitle>
          <CardDescription>
            Kosten die stijgen naarmate er meer kilometers worden gereden
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="fuel_cost" className="flex items-center gap-2">
                <Fuel className="h-4 w-4 text-muted-foreground" />
                Brandstof / Elektriciteit
              </Label>
              <div className="relative">
                <Input
                  id="fuel_cost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={pricing.fuel_cost_per_km || 0}
                  onChange={(e) => onUpdate("fuel_cost_per_km", parseFloat(e.target.value) || 0)}
                  className="pr-12"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€/km</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="maintenance_cost" className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-muted-foreground" />
                Onderhoud
              </Label>
              <div className="relative">
                <Input
                  id="maintenance_cost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={pricing.maintenance_cost_per_km || 0}
                  onChange={(e) => onUpdate("maintenance_cost_per_km", parseFloat(e.target.value) || 0)}
                  className="pr-12"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€/km</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="tire_cost" className="flex items-center gap-2">
                <CircleDot className="h-4 w-4 text-muted-foreground" />
                Bandenslijtage
              </Label>
              <div className="relative">
                <Input
                  id="tire_cost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={pricing.tire_wear_per_km || 0}
                  onChange={(e) => onUpdate("tire_wear_per_km", parseFloat(e.target.value) || 0)}
                  className="pr-12"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€/km</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="depreciation_cost" className="flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-muted-foreground" />
                Afschrijving
              </Label>
              <div className="relative">
                <Input
                  id="depreciation_cost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={pricing.depreciation_per_km || 0}
                  onChange={(e) => onUpdate("depreciation_per_km", parseFloat(e.target.value) || 0)}
                  className="pr-12"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€/km</span>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Totaal variabel per km</span>
              <span className="text-lg font-bold text-primary">€{totalVariablePerKm.toFixed(2)}/km</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Vaste kosten (per uur)
          </CardTitle>
          <CardDescription>
            Kosten die afhangen van de duur van de rit, ongeacht afstand
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="driver_cost" className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                Chauffeurskost
              </Label>
              <div className="relative">
                <Input
                  id="driver_cost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={pricing.driver_cost_per_hour || 0}
                  onChange={(e) => onUpdate("driver_cost_per_hour", parseFloat(e.target.value) || 0)}
                  className="pr-12"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€/uur</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="insurance_cost" className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-muted-foreground" />
                Verzekering
              </Label>
              <div className="relative">
                <Input
                  id="insurance_cost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={pricing.insurance_cost_per_hour || 0}
                  onChange={(e) => onUpdate("insurance_cost_per_hour", parseFloat(e.target.value) || 0)}
                  className="pr-12"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€/uur</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="platform_cost" className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-muted-foreground" />
                Platformkost
              </Label>
              <div className="relative">
                <Input
                  id="platform_cost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={pricing.platform_cost_per_hour || 0}
                  onChange={(e) => onUpdate("platform_cost_per_hour", parseFloat(e.target.value) || 0)}
                  className="pr-12"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€/uur</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="license_cost" className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-muted-foreground" />
                Licenties
              </Label>
              <div className="relative">
                <Input
                  id="license_cost"
                  type="number"
                  step="0.01"
                  min="0"
                  value={pricing.license_cost_per_hour || 0}
                  onChange={(e) => onUpdate("license_cost_per_hour", parseFloat(e.target.value) || 0)}
                  className="pr-12"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">€/uur</span>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Totaal vast per uur</span>
              <span className="text-lg font-bold text-primary">€{totalFixedPerHour.toFixed(2)}/uur</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-secondary/30">
        <CardContent className="pt-6">
          <h4 className="font-medium text-sm mb-3">Kostenoverzicht per rit (15km, 25min)</h4>
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Variabele kosten</p>
              <p className="font-mono">15 km × €{totalVariablePerKm.toFixed(2)} = <span className="font-bold">€{(15 * totalVariablePerKm).toFixed(2)}</span></p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Vaste kosten</p>
              <p className="font-mono">0.42 uur × €{totalFixedPerHour.toFixed(2)} = <span className="font-bold">€{(0.42 * totalFixedPerHour).toFixed(2)}</span></p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t">
            <div className="flex justify-between items-center">
              <span className="font-medium">Totale operationele kost</span>
              <span className="text-xl font-bold text-primary">
                €{(15 * totalVariablePerKm + 0.42 * totalFixedPerHour).toFixed(2)}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
