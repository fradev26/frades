import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Clock, Plus, Edit2, Trash2, Euro } from "lucide-react";
import { toast } from "sonner";

interface BookingConfig {
  id: string;
  name: string;
  type: string;
  price: number;
  max_hours: number | null;
  extra_hour_rate: number | null;
  included_waiting_minutes: number | null;
  description: string | null;
  is_active: boolean;
}

interface FormData {
  name: string;
  type: string;
  price: number;
  max_hours: number | null;
  extra_hour_rate: number | null;
  included_waiting_minutes: number;
  description: string;
  is_active: boolean;
}

const defaultForm: FormData = {
  name: "",
  type: "hourly",
  price: 0,
  max_hours: null,
  extra_hour_rate: null,
  included_waiting_minutes: 0,
  description: "",
  is_active: true,
};

export function PricingHourlyBlocks() {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<BookingConfig | null>(null);
  const [form, setForm] = useState<FormData>(defaultForm);

  const { data: configs = [], isLoading } = useQuery({
    queryKey: ["business-bookings-config"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("business_bookings_config")
        .select("*")
        .order("price", { ascending: true });
      if (error) throw error;
      return data as BookingConfig[];
    },
  });

  const upsertMutation = useMutation({
    mutationFn: async (data: FormData & { id?: string }) => {
      const { id, ...rest } = data;
      if (id) {
        const { error } = await supabase.from("business_bookings_config").update(rest).eq("id", id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("business_bookings_config").insert(rest);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["business-bookings-config"] });
      toast.success(editing ? "Blok bijgewerkt" : "Blok aangemaakt");
      setIsOpen(false);
    },
    onError: () => toast.error("Fout bij opslaan"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("business_bookings_config").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["business-bookings-config"] });
      toast.success("Blok verwijderd");
    },
  });

  const handleOpenCreate = () => {
    setEditing(null);
    setForm(defaultForm);
    setIsOpen(true);
  };

  const handleOpenEdit = (c: BookingConfig) => {
    setEditing(c);
    setForm({
      name: c.name,
      type: c.type,
      price: c.price,
      max_hours: c.max_hours,
      extra_hour_rate: c.extra_hour_rate,
      included_waiting_minutes: c.included_waiting_minutes ?? 0,
      description: c.description ?? "",
      is_active: c.is_active,
    });
    setIsOpen(true);
  };

  const handleSave = () => {
    upsertMutation.mutate({ ...form, id: editing?.id });
  };

  const hourlyConfigs = configs.filter(c => c.type === "hourly");
  const otherConfigs = configs.filter(c => c.type !== "hourly");

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" />
                Uurblokken
              </CardTitle>
              <CardDescription>
                Vaste prijzen voor boekingen per uur. Klanten kiezen een blok; extra uren worden per uur bijgerekend.
              </CardDescription>
            </div>
            <Button onClick={handleOpenCreate} size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Nieuw blok
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Laden...</div>
          ) : hourlyConfigs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Nog geen uurblokken geconfigureerd</p>
            </div>
          ) : (
            <div className="space-y-3">
              {hourlyConfigs.map((c) => (
                <div
                  key={c.id}
                  className={`p-4 rounded-lg border flex flex-col md:flex-row md:items-center gap-4 ${!c.is_active ? "opacity-50 bg-muted/50" : "bg-background"}`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium">{c.name}</h4>
                      {!c.is_active && <Badge variant="secondary" className="text-xs">Inactief</Badge>}
                    </div>
                    {c.description && (
                      <p className="text-sm text-muted-foreground">{c.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-6 text-sm">
                    <div className="text-center">
                      <p className="text-muted-foreground text-xs">Prijs</p>
                      <p className="font-bold text-primary text-lg">€{c.price}</p>
                    </div>
                    {c.max_hours && (
                      <div className="text-center">
                        <p className="text-muted-foreground text-xs">Max uren</p>
                        <p className="font-medium">{c.max_hours}u</p>
                      </div>
                    )}
                    {c.extra_hour_rate && (
                      <div className="text-center">
                        <p className="text-muted-foreground text-xs">Extra uur</p>
                        <p className="font-medium">€{c.extra_hour_rate}/u</p>
                      </div>
                    )}
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenEdit(c)}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => {
                          if (confirm("Verwijderen?")) deleteMutation.mutate(c.id);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {otherConfigs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Overige boekingstypen</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {otherConfigs.map((c) => (
                <div
                  key={c.id}
                  className={`p-4 rounded-lg border flex flex-col md:flex-row md:items-center gap-4 ${!c.is_active ? "opacity-50 bg-muted/50" : "bg-background"}`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline">{c.type}</Badge>
                      <h4 className="font-medium">{c.name}</h4>
                    </div>
                    {c.description && <p className="text-sm text-muted-foreground">{c.description}</p>}
                  </div>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="font-bold text-primary text-lg">€{c.price}</span>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleOpenEdit(c)}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        onClick={() => {
                          if (confirm("Verwijderen?")) deleteMutation.mutate(c.id);
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="bg-secondary/30">
        <CardContent className="pt-6">
          <h4 className="font-medium text-sm mb-3">Hoe werkt het?</h4>
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>1. Klant kiest een uurblok (bv. 2 uur = €180)</p>
            <p>2. Na afloop van het blok wordt per extra uur het extra-uurtarief bijgerekend</p>
            <p>3. Eigen voertuig (chauffeur-only) boekingen krijgen een aparte prijs</p>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Blok bewerken" : "Nieuw blok"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Naam</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="bv. 2 Uur Pakket" />
            </div>
            <div className="space-y-2">
              <Label>Type</Label>
              <Input value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} placeholder="hourly" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Prijs (€)</Label>
                <Input type="number" step="1" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: parseFloat(e.target.value) || 0 })} />
              </div>
              <div className="space-y-2">
                <Label>Max uren</Label>
                <Input type="number" min="1" value={form.max_hours ?? ""} onChange={(e) => setForm({ ...form, max_hours: e.target.value ? parseInt(e.target.value) : null })} placeholder="—" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Extra uur tarief (€)</Label>
                <Input type="number" step="1" min="0" value={form.extra_hour_rate ?? ""} onChange={(e) => setForm({ ...form, extra_hour_rate: e.target.value ? parseFloat(e.target.value) : null })} placeholder="—" />
              </div>
              <div className="space-y-2">
                <Label>Incl. wachtminuten</Label>
                <Input type="number" min="0" value={form.included_waiting_minutes} onChange={(e) => setForm({ ...form, included_waiting_minutes: parseInt(e.target.value) || 0 })} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Beschrijving</Label>
              <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Optionele beschrijving" />
            </div>
            <div className="flex items-center justify-between">
              <Label>Actief</Label>
              <Switch checked={form.is_active} onCheckedChange={(checked) => setForm({ ...form, is_active: checked })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsOpen(false)}>Annuleren</Button>
            <Button onClick={handleSave} disabled={!form.name || !form.type}>
              {editing ? "Bijwerken" : "Aanmaken"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
