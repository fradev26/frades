import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Calculator, MapPin, Clock, TrendingUp, AlertTriangle, CheckCircle } from "lucide-react";
import { calculateAdvancedPrice, ExtendedPricingConfig, formatPrice, formatPercent } from "@/lib/advancedPricing";
import { PricingZone } from "@/hooks/usePricingZones";

interface PricingSimulatorProps {
  pricing: ExtendedPricingConfig;
  zones: PricingZone[];
}

export function PricingSimulator({ pricing, zones }: PricingSimulatorProps) {
  const [distance, setDistance] = useState(15);
  const [duration, setDuration] = useState(25);
  const [pickupTime, setPickupTime] = useState(() => {
    const now = new Date();
    return now.toISOString().slice(0, 16);
  });
  const [pickupAddress, setPickupAddress] = useState("Gent Centrum");
  const [destinationAddress, setDestinationAddress] = useState("Zaventem Airport");
  const [surgeMultiplier, setSurgeMultiplier] = useState(1.0);

  const breakdown = calculateAdvancedPrice({
    distanceKm: distance,
    durationMin: duration,
    pricing,
    pickupTime: new Date(pickupTime),
    pickupAddress,
    destinationAddress,
    zones: zones.map(z => ({
      ...z,
      center_lat: z.center_lat ?? undefined,
      center_lng: z.center_lng ?? undefined,
      radius_km: z.radius_km ?? undefined,
      demand_score: z.demand_score ?? undefined,
      supply_score: z.supply_score ?? undefined,
      multiplier: z.multiplier ?? undefined,
      new_ride_probability: z.new_ride_probability ?? undefined,
      is_active: z.is_active ?? undefined,
    })) as any,
    currentSurgeMultiplier: surgeMultiplier,
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calculator className="h-5 w-5 text-primary" />
          Prijssimulator
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Input Section */}
          <div className="space-y-4">
            <h4 className="font-medium text-sm text-muted-foreground">Ritparameters</h4>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="sim_distance" className="text-sm">Afstand (km)</Label>
                <Input
                  id="sim_distance"
                  type="number"
                  min="1"
                  value={distance}
                  onChange={(e) => setDistance(parseFloat(e.target.value) || 1)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sim_duration" className="text-sm">Duur (min)</Label>
                <Input
                  id="sim_duration"
                  type="number"
                  min="1"
                  value={duration}
                  onChange={(e) => setDuration(parseFloat(e.target.value) || 1)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="sim_time" className="text-sm">Ophaaltijd</Label>
              <Input
                id="sim_time"
                type="datetime-local"
                value={pickupTime}
                onChange={(e) => setPickupTime(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="sim_pickup" className="text-sm">Ophaallocatie</Label>
                <Input
                  id="sim_pickup"
                  value={pickupAddress}
                  onChange={(e) => setPickupAddress(e.target.value)}
                  placeholder="bv. Gent Centrum"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sim_dest" className="text-sm">Bestemming</Label>
                <Input
                  id="sim_dest"
                  value={destinationAddress}
                  onChange={(e) => setDestinationAddress(e.target.value)}
                  placeholder="bv. Brussels Airport"
                />
              </div>
            </div>

            {pricing.surge_enabled && (
              <div className="space-y-2">
                <Label htmlFor="sim_surge" className="text-sm">Surge multiplier</Label>
                <Input
                  id="sim_surge"
                  type="number"
                  step="0.1"
                  min={pricing.min_surge_multiplier || 1}
                  max={pricing.max_surge_multiplier || 2.5}
                  value={surgeMultiplier}
                  onChange={(e) => setSurgeMultiplier(parseFloat(e.target.value) || 1)}
                />
              </div>
            )}
          </div>

          {/* Results Section */}
          <div className="space-y-4">
            <h4 className="font-medium text-sm text-muted-foreground">Prijsberekening</h4>
            
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Startprijs</span>
                <span>{formatPrice(breakdown.basePrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Afstand ({distance}km × €{(pricing.price_per_km || 0).toFixed(2)})</span>
                <span>{formatPrice(breakdown.distancePrice)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tijd ({duration}min × €{(pricing.price_per_minute || 0).toFixed(2)})</span>
                <span>{formatPrice(breakdown.timePrice)}</span>
              </div>
              
              {breakdown.repositioningCost > 0 && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Repositionering</span>
                  <span>{formatPrice(breakdown.repositioningCost)}</span>
                </div>
              )}

              {breakdown.combinedMultiplier !== 1 && (
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Multipliers</span>
                  <Badge variant="secondary">×{breakdown.combinedMultiplier.toFixed(2)}</Badge>
                </div>
              )}

              <div className="flex justify-between pt-2 border-t">
                <span className="text-muted-foreground">Subtotaal</span>
                <span className="font-medium">{formatPrice(breakdown.subtotal)}</span>
              </div>

              {breakdown.surchargesApplied.length > 0 && (
                <div className="space-y-1 pt-2">
                  {breakdown.surchargesApplied.map((surcharge, i) => (
                    <div key={i} className="flex justify-between text-xs">
                      <span className="text-muted-foreground">{surcharge}</span>
                    </div>
                  ))}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Toeslagen totaal</span>
                    <span>+{formatPrice(breakdown.totalSurcharges)}</span>
                  </div>
                </div>
              )}

              <div className="flex justify-between pt-2 border-t text-lg font-bold">
                <span>Totaalprijs</span>
                <span className="text-primary">{formatPrice(breakdown.totalPrice)}</span>
              </div>
            </div>

            {/* Profitability Analysis */}
            <div className="pt-4 border-t space-y-3">
              <h4 className="font-medium text-sm text-muted-foreground flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Rendementsanalyse
              </h4>
              
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="p-3 rounded-lg bg-secondary/50">
                  <p className="text-muted-foreground text-xs">Operationele kost</p>
                  <p className="font-medium">{formatPrice(breakdown.totalOperationalCost)}</p>
                </div>
                <div className="p-3 rounded-lg bg-secondary/50">
                  <p className="text-muted-foreground text-xs">Bruto winst</p>
                  <p className="font-medium">{formatPrice(breakdown.grossProfit)}</p>
                </div>
                <div className={`p-3 rounded-lg ${breakdown.meetsTargets ? 'bg-green-500/10' : 'bg-destructive/10'}`}>
                  <p className="text-muted-foreground text-xs">Marge</p>
                  <p className={`font-medium ${breakdown.meetsTargets ? 'text-green-600' : 'text-destructive'}`}>
                    {formatPercent(breakdown.businessMarginPercent)}
                  </p>
                </div>
                <div className={`p-3 rounded-lg ${breakdown.meetsTargets ? 'bg-green-500/10' : 'bg-destructive/10'}`}>
                  <p className="text-muted-foreground text-xs">Chauffeur €/uur</p>
                  <p className={`font-medium ${breakdown.meetsTargets ? 'text-green-600' : 'text-destructive'}`}>
                    {formatPrice(breakdown.driverRevenuePerHour)}
                  </p>
                </div>
              </div>

              {breakdown.deadMileagePercent > 0 && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-muted-foreground">Dead mileage:</span>
                  <Badge variant={breakdown.deadMileagePercent > 40 ? "destructive" : "secondary"}>
                    {formatPercent(breakdown.deadMileagePercent)}
                  </Badge>
                </div>
              )}

              {breakdown.warnings.length > 0 && (
                <div className="p-3 rounded-lg bg-destructive/10 space-y-1">
                  {breakdown.warnings.map((warning, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm text-destructive">
                      <AlertTriangle className="h-4 w-4 shrink-0" />
                      <span>{warning}</span>
                    </div>
                  ))}
                </div>
              )}

              {breakdown.meetsTargets && breakdown.warnings.length === 0 && (
                <div className="p-3 rounded-lg bg-green-500/10 flex items-center gap-2 text-sm text-green-600">
                  <CheckCircle className="h-4 w-4" />
                  <span>Alle rendementstargets behaald</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
