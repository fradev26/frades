import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Layers, Euro, AlertTriangle } from "lucide-react";
import { useZonePricingTiers, useUpdateZonePricingTier, ZonePricingTier } from "@/hooks/useZonePricingTiers";

export function PricingZoneTiers() {
  const { data: tiers = [], isLoading } = useZonePricingTiers();
  const updateTier = useUpdateZonePricingTier();

  const handleUpdate = (tier: ZonePricingTier, field: string, value: number | boolean | null) => {
    updateTier.mutate({ id: tier.id, [field]: value });
  };

  const getZoneColor = (zoneNumber: number) => {
    switch (zoneNumber) {
      case 1: return "bg-green-500/10 border-green-500/30";
      case 2: return "bg-blue-500/10 border-blue-500/30";
      case 3: return "bg-yellow-500/10 border-yellow-500/30";
      case 4: return "bg-orange-500/10 border-orange-500/30";
      case 5: return "bg-red-500/10 border-red-500/30";
      default: return "bg-secondary";
    }
  };

  const getZoneBadgeVariant = (zoneNumber: number): "default" | "secondary" | "destructive" | "outline" => {
    switch (zoneNumber) {
      case 1: return "default";
      case 2: return "secondary";
      case 3: return "outline";
      case 4: return "outline";
      case 5: return "destructive";
      default: return "secondary";
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-primary" />
            Zone Tarieven
          </CardTitle>
          <CardDescription>
            Configureer de positioneringskosten per afstandszone
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Laden...</div>
          ) : tiers.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Layers className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Geen zone tarieven gevonden</p>
            </div>
          ) : (
            <div className="space-y-4">
              {tiers.map((tier) => (
                <div
                  key={tier.id}
                  className={`p-4 rounded-lg border ${getZoneColor(tier.zone_number)} ${!tier.is_active ? 'opacity-50' : ''}`}
                >
                  <div className="flex flex-col md:flex-row md:items-center gap-4">
                    {/* Zone info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <Badge variant={getZoneBadgeVariant(tier.zone_number)}>
                          Zone {tier.zone_number}
                        </Badge>
                        {tier.requires_quote && (
                          <Badge variant="outline" className="gap-1">
                            <AlertTriangle className="h-3 w-3" />
                            Offerte
                          </Badge>
                        )}
                        {!tier.is_active && (
                          <Badge variant="secondary">Inactief</Badge>
                        )}
                      </div>
                      <h4 className="font-medium">{tier.zone_name}</h4>
                      <p className="text-sm text-muted-foreground">
                        {tier.min_distance_km} - {tier.max_distance_km ?? '∞'} km van dichtstbijzijnde hub
                      </p>
                    </div>

                    {/* Fees */}
                    <div className="flex flex-wrap items-center gap-4">
                      {!tier.requires_quote && (
                        <>
                          <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">Positioneringskost</Label>
                            <div className="relative w-28">
                              <Euro className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input
                                type="number"
                                step="1"
                                min="0"
                                value={tier.positioning_fee ?? 0}
                                onChange={(e) => handleUpdate(tier, "positioning_fee", parseFloat(e.target.value) || 0)}
                                className="pl-8"
                              />
                            </div>
                          </div>
                          
                          <div className="space-y-1">
                            <Label className="text-xs text-muted-foreground">Min. tarief</Label>
                            <div className="relative w-28">
                              <Euro className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                              <Input
                                type="number"
                                step="1"
                                min="0"
                                value={tier.minimum_fare ?? ''}
                                onChange={(e) => handleUpdate(tier, "minimum_fare", e.target.value ? parseFloat(e.target.value) : null)}
                                className="pl-8"
                                placeholder="—"
                              />
                            </div>
                          </div>
                        </>
                      )}

                      {tier.requires_quote && (
                        <div className="text-sm text-muted-foreground italic">
                          Prijs op aanvraag
                        </div>
                      )}

                      {/* Active toggle */}
                      <div className="flex flex-col items-center gap-1">
                        <Label className="text-xs text-muted-foreground">Actief</Label>
                        <Switch
                          checked={tier.is_active}
                          onCheckedChange={(checked) => handleUpdate(tier, "is_active", checked)}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-secondary/30">
        <CardContent className="pt-6">
          <h4 className="font-medium text-sm mb-3">Zone Toeslag Berekening</h4>
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>
              <strong>Stap 1:</strong> Bepaal de dichtstbijzijnde hub op basis van de ophaallocatie
            </p>
            <p>
              <strong>Stap 2:</strong> Bereken de afstand tussen ophaallocatie en gekozen hub
            </p>
            <p>
              <strong>Stap 3:</strong> Pas de positioneringskost toe op basis van de zone
            </p>
          </div>
          <div className="mt-4 p-3 bg-background rounded-lg">
            <p className="text-sm font-mono">
              Totaal = Basisprijs + (km × €/km) + (min × €/min) + <span className="text-primary font-bold">Zone Toeslag</span> + Toeslagen
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
