import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Loader2, Save, Users, Plus, Trash2, Upload } from "lucide-react";
import { useSystemSetting, useUpdateSystemSetting } from "@/hooks/useSystemSettings";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { Json } from "@/integrations/supabase/types";

interface TeamDriver {
  name: string;
  image: string;
  linkedin: string;
}

export default function TeamSettingsCard() {
  const { data: setting, isLoading } = useSystemSetting("team_drivers");
  const { data: visibilitySetting, isLoading: visLoading } = useSystemSetting("team_section_visible");
  const updateSetting = useUpdateSystemSetting();
  const [drivers, setDrivers] = useState<TeamDriver[]>([]);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);

  const isVisible = visibilitySetting?.value !== false; // default true

  useEffect(() => {
    if (setting?.value && Array.isArray(setting.value)) {
      setDrivers(setting.value as unknown as TeamDriver[]);
    }
  }, [setting]);

  const handleAddDriver = () => {
    setDrivers([...drivers, { name: "", image: "", linkedin: "" }]);
  };

  const handleRemoveDriver = (index: number) => {
    setDrivers(drivers.filter((_, i) => i !== index));
  };

  const handleChange = (index: number, field: keyof TeamDriver, value: string) => {
    const updated = [...drivers];
    updated[index] = { ...updated[index], [field]: value };
    setDrivers(updated);
  };

  const handleUploadPhoto = async (index: number, file: File) => {
    setUploadingIndex(index);
    try {
      const ext = file.name.split('.').pop();
      const path = `team/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("vehicle-images")
        .upload(path, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from("vehicle-images")
        .getPublicUrl(path);

      handleChange(index, "image", publicUrl);
      toast.success("Foto geüpload");
    } catch (error) {
      console.error("Upload failed:", error);
      toast.error("Kon foto niet uploaden");
    } finally {
      setUploadingIndex(null);
    }
  };

  const handleSave = async () => {
    try {
      await updateSetting.mutateAsync({
        key: "team_drivers",
        value: drivers as unknown as Json,
      });
      toast.success("Teamgegevens opgeslagen");
    } catch (error) {
      console.error("Failed to save team drivers:", error);
      toast.error("Kon teamgegevens niet opslaan");
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            <CardTitle>Team / Over ons</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="team-visible" className="text-sm text-muted-foreground">
              Zichtbaar
            </Label>
            <Switch
              id="team-visible"
              checked={isVisible}
              disabled={visLoading || updateSetting.isPending}
              onCheckedChange={async (checked) => {
                try {
                  await updateSetting.mutateAsync({
                    key: "team_section_visible",
                    value: checked,
                  });
                  toast.success(checked ? "Teamsectie zichtbaar" : "Teamsectie verborgen");
                } catch {
                  toast.error("Kon zichtbaarheid niet wijzigen");
                }
              }}
            />
          </div>
        </div>
        <CardDescription>
          Beheer de chauffeurs die op de Over ons pagina worden getoond
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            {drivers.map((driver, index) => (
              <div key={index} className="flex gap-4 items-start p-4 border border-border rounded-lg">
                {/* Photo */}
                <div className="flex flex-col items-center gap-2">
                  <Avatar className="w-16 h-16">
                    <AvatarImage src={driver.image} alt={driver.name} />
                    <AvatarFallback className="text-lg font-semibold">
                      {driver.name?.split(' ').map(n => n[0]).join('') || '?'}
                    </AvatarFallback>
                  </Avatar>
                  <label className="cursor-pointer">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadPhoto(index, file);
                      }}
                    />
                    <span className="inline-flex items-center gap-1 text-xs text-primary hover:underline">
                      {uploadingIndex === index ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Upload className="h-3 w-3" />
                      )}
                      Foto
                    </span>
                  </label>
                </div>

                {/* Fields */}
                <div className="flex-1 space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Naam</Label>
                    <Input
                      value={driver.name}
                      onChange={(e) => handleChange(index, "name", e.target.value)}
                      placeholder="Volledige naam"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">LinkedIn URL</Label>
                    <Input
                      value={driver.linkedin}
                      onChange={(e) => handleChange(index, "linkedin", e.target.value)}
                      placeholder="https://linkedin.com/in/..."
                    />
                  </div>
                </div>

                {/* Delete */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-destructive hover:text-destructive shrink-0 mt-6"
                  onClick={() => handleRemoveDriver(index)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}

            <Button variant="outline" onClick={handleAddDriver} className="w-full">
              <Plus className="h-4 w-4 mr-2" />
              Chauffeur toevoegen
            </Button>

            <div className="flex justify-end pt-2">
              <Button
                onClick={handleSave}
                disabled={updateSetting.isPending}
              >
                {updateSetting.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Opslaan
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
