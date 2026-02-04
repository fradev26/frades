import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { MapPin, Plus, Trash2, Edit2, TrendingUp, TrendingDown } from "lucide-react";
import { usePricingZones, useCreatePricingZone, useUpdatePricingZone, useDeletePricingZone, PricingZone } from "@/hooks/usePricingZones";

interface PricingZonesProps {
  pricingConfigId: string;
}

interface ZoneFormData {
  name: string;
  center_lat: number;
  center_lng: number;
  radius_km: number;
  demand_score: number;
  supply_score: number;
  multiplier: number;
  new_ride_probability: number;
  is_active: boolean;
}

const defaultZone: ZoneFormData = {
  name: "",
  center_lat: 51.0543,
  center_lng: 3.7174,
  radius_km: 5,
  demand_score: 5,
  supply_score: 5,
  multiplier: 1.0,
  new_ride_probability: 0.3,
  is_active: true,
};

export function PricingZones({ pricingConfigId }: PricingZonesProps) {
  const { data: zones = [], isLoading } = usePricingZones(pricingConfigId);
  const createZone = useCreatePricingZone();
  const updateZone = useUpdatePricingZone();
  const deleteZone = useDeletePricingZone();

  const [isOpen, setIsOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<PricingZone | null>(null);
  const [formData, setFormData] = useState<ZoneFormData>(defaultZone);

  const handleOpenCreate = () => {
    setEditingZone(null);
    setFormData(defaultZone);
    setIsOpen(true);
  };

  const handleOpenEdit = (zone: PricingZone) => {
    setEditingZone(zone);
    setFormData({
      name: zone.name,
      center_lat: zone.center_lat || 51.0543,
      center_lng: zone.center_lng || 3.7174,
      radius_km: zone.radius_km || 5,
      demand_score: zone.demand_score || 5,
      supply_score: zone.supply_score || 5,
      multiplier: zone.multiplier || 1.0,
      new_ride_probability: zone.new_ride_probability || 0.3,
      is_active: zone.is_active ?? true,
    });
    setIsOpen(true);
  };

  const handleSave = () => {
    if (editingZone) {
      updateZone.mutate({ id: editingZone.id, ...formData });
    } else {
      createZone.mutate({ pricing_config_id: pricingConfigId, ...formData });
    }
    setIsOpen(false);
  };

  const handleDelete = (id: string) => {
    if (confirm("Weet je zeker dat je deze zone wilt verwijderen?")) {
      deleteZone.mutate(id);
    }
  };

  const getDemandSupplyRatio = (zone: PricingZone) => {
    const demand = zone.demand_score || 5;
    const supply = zone.supply_score || 5;
    return demand / supply;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-primary" />
                Prijszones
              </CardTitle>
              <CardDescription>
                Configureer zones met eigen vraag/aanbod dynamiek en prijsmultipliers
              </CardDescription>
            </div>
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
              <DialogTrigger asChild>
                <Button onClick={handleOpenCreate}>
                  <Plus className="h-4 w-4 mr-2" />
                  Nieuwe zone
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>
                    {editingZone ? "Zone bewerken" : "Nieuwe zone"}
                  </DialogTitle>
                </DialogHeader>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="zone_name">Zonenaam</Label>
                    <Input
                      id="zone_name"
                      placeholder="bv. Gent Centrum"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Latitude</Label>
                      <Input
                        type="number"
                        step="0.0001"
                        value={formData.center_lat}
                        onChange={(e) => setFormData({ ...formData, center_lat: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Longitude</Label>
                      <Input
                        type="number"
                        step="0.0001"
                        value={formData.center_lng}
                        onChange={(e) => setFormData({ ...formData, center_lng: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Radius (km)</Label>
                    <Input
                      type="number"
                      step="0.5"
                      min="0.5"
                      value={formData.radius_km}
                      onChange={(e) => setFormData({ ...formData, radius_km: parseFloat(e.target.value) || 5 })}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Vraagscore (0-10)</Label>
                      <Input
                        type="number"
                        min="0"
                        max="10"
                        step="0.5"
                        value={formData.demand_score}
                        onChange={(e) => setFormData({ ...formData, demand_score: parseFloat(e.target.value) || 5 })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Aanbodscore (0-10)</Label>
                      <Input
                        type="number"
                        min="0"
                        max="10"
                        step="0.5"
                        value={formData.supply_score}
                        onChange={(e) => setFormData({ ...formData, supply_score: parseFloat(e.target.value) || 5 })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Prijsmultiplier</Label>
                      <Input
                        type="number"
                        step="0.1"
                        min="0.5"
                        max="3"
                        value={formData.multiplier}
                        onChange={(e) => setFormData({ ...formData, multiplier: parseFloat(e.target.value) || 1 })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Kans nieuwe rit (0-1)</Label>
                      <Input
                        type="number"
                        step="0.05"
                        min="0"
                        max="1"
                        value={formData.new_ride_probability}
                        onChange={(e) => setFormData({ ...formData, new_ride_probability: parseFloat(e.target.value) || 0.3 })}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="zone_active">Actief</Label>
                    <Switch
                      id="zone_active"
                      checked={formData.is_active}
                      onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                    />
                  </div>
                </div>

                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsOpen(false)}>
                    Annuleren
                  </Button>
                  <Button onClick={handleSave} disabled={!formData.name}>
                    {editingZone ? "Bijwerken" : "Aanmaken"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Laden...</div>
          ) : zones.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <MapPin className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Nog geen zones geconfigureerd</p>
              <p className="text-sm mt-1">Voeg zones toe om locatiegebaseerde prijzen te activeren</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {zones.map((zone) => {
                const ratio = getDemandSupplyRatio(zone);
                return (
                  <div
                    key={zone.id}
                    className={`p-4 rounded-lg border ${zone.is_active ? 'bg-background' : 'bg-muted/50 opacity-60'}`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h4 className="font-medium flex items-center gap-2">
                          {zone.name}
                          {!zone.is_active && (
                            <Badge variant="secondary" className="text-xs">Inactief</Badge>
                          )}
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          Radius: {zone.radius_km}km
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => handleOpenEdit(zone)}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive"
                          onClick={() => handleDelete(zone.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <span className="text-muted-foreground">Vraag/Aanbod:</span>
                        <span className="ml-2 font-medium flex items-center gap-1">
                          {zone.demand_score}/{zone.supply_score}
                          {ratio > 1.2 ? (
                            <TrendingUp className="h-4 w-4 text-green-500" />
                          ) : ratio < 0.8 ? (
                            <TrendingDown className="h-4 w-4 text-red-500" />
                          ) : null}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Multiplier:</span>
                        <span className="ml-2 font-medium">×{(zone.multiplier || 1).toFixed(2)}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Nieuwe rit kans:</span>
                        <span className="ml-2 font-medium">{((zone.new_ride_probability || 0.3) * 100).toFixed(0)}%</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Effectief:</span>
                        <span className="ml-2 font-bold text-primary">
                          ×{((zone.multiplier || 1) * Math.min(Math.max(ratio, 0.8), 1.5)).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-secondary/30">
        <CardContent className="pt-6">
          <h4 className="font-medium text-sm mb-3">Zone factor berekening</h4>
          <p className="text-sm text-muted-foreground">
            Effectieve zone factor = Base multiplier × (Vraag / Aanbod)
          </p>
          <p className="text-sm text-muted-foreground mt-2">
            De vraag/aanbod ratio wordt beperkt tussen 0.8× en 1.5× om extreme prijsschommelingen te voorkomen.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
