import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Building2, Plus, Trash2, Edit2, MapPin } from "lucide-react";
import { 
  useHubLocations, 
  useCreateHubLocation, 
  useUpdateHubLocation, 
  useDeleteHubLocation,
  HubLocation 
} from "@/hooks/useHubLocations";

interface HubFormData {
  name: string;
  lat: number;
  lng: number;
  is_active: boolean;
}

const defaultHub: HubFormData = {
  name: "",
  lat: 51.0543,
  lng: 3.7174,
  is_active: true,
};

export function PricingHubs() {
  const { data: hubs = [], isLoading } = useHubLocations();
  const createHub = useCreateHubLocation();
  const updateHub = useUpdateHubLocation();
  const deleteHub = useDeleteHubLocation();

  const [isOpen, setIsOpen] = useState(false);
  const [editingHub, setEditingHub] = useState<HubLocation | null>(null);
  const [formData, setFormData] = useState<HubFormData>(defaultHub);

  const handleOpenCreate = () => {
    setEditingHub(null);
    setFormData(defaultHub);
    setIsOpen(true);
  };

  const handleOpenEdit = (hub: HubLocation) => {
    setEditingHub(hub);
    setFormData({
      name: hub.name,
      lat: hub.lat,
      lng: hub.lng,
      is_active: hub.is_active,
    });
    setIsOpen(true);
  };

  const handleSave = () => {
    if (editingHub) {
      updateHub.mutate({ id: editingHub.id, ...formData });
    } else {
      createHub.mutate(formData);
    }
    setIsOpen(false);
  };

  const handleDelete = (id: string) => {
    if (confirm("Weet je zeker dat je deze hub wilt verwijderen?")) {
      deleteHub.mutate(id);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-primary" />
                Operationele Hubs
              </CardTitle>
              <CardDescription>
                Configureer de operationele hubs voor zone-gebaseerde prijsberekening
              </CardDescription>
            </div>
            <Dialog open={isOpen} onOpenChange={setIsOpen}>
              <DialogTrigger asChild>
                <Button onClick={handleOpenCreate}>
                  <Plus className="h-4 w-4 mr-2" />
                  Nieuwe hub
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>
                    {editingHub ? "Hub bewerken" : "Nieuwe hub"}
                  </DialogTitle>
                </DialogHeader>
                
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="hub_name">Naam</Label>
                    <Input
                      id="hub_name"
                      placeholder="bv. Gent"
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
                        value={formData.lat}
                        onChange={(e) => setFormData({ ...formData, lat: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Longitude</Label>
                      <Input
                        type="number"
                        step="0.0001"
                        value={formData.lng}
                        onChange={(e) => setFormData({ ...formData, lng: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="hub_active">Actief</Label>
                    <Switch
                      id="hub_active"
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
                    {editingHub ? "Bijwerken" : "Aanmaken"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Laden...</div>
          ) : hubs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Building2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Nog geen hubs geconfigureerd</p>
              <p className="text-sm mt-1">Voeg hubs toe voor zone-gebaseerde prijsberekening</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {hubs.map((hub) => (
                <div
                  key={hub.id}
                  className={`p-4 rounded-lg border ${hub.is_active ? 'bg-background' : 'bg-muted/50 opacity-60'}`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h4 className="font-medium flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-primary" />
                        {hub.name}
                        {!hub.is_active && (
                          <Badge variant="secondary" className="text-xs">Inactief</Badge>
                        )}
                      </h4>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => handleOpenEdit(hub)}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => handleDelete(hub.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="text-sm text-muted-foreground flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    <span>{hub.lat.toFixed(4)}, {hub.lng.toFixed(4)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="bg-secondary/30">
        <CardContent className="pt-6">
          <h4 className="font-medium text-sm mb-3">Hub-selectie logica</h4>
          <p className="text-sm text-muted-foreground">
            Bij elke boeking wordt automatisch de dichtstbijzijnde actieve hub bepaald op basis van de ophaallocatie. 
            De afstand tot deze hub bepaalt in welke zone de rit valt en welke positioneringskost wordt toegepast.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
