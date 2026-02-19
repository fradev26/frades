import { useState, useEffect } from "react";
import { BusinessLayout } from "@/components/business/BusinessLayout";
import { useAuth } from "@/hooks/useAuth";
import { useCorporatePremium } from "@/hooks/useCorporatePremium";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Crown, Save, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function BusinessProfile() {
  const { user } = useAuth();
  const { isPremium, monthlyRideCount } = useCorporatePremium();
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState({
    company_name: "",
    company_vat: "",
    full_name: "",
    phone: "",
    email: "",
    billing_address: "",
  });

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("company_name, company_vat, full_name, phone, email, billing_address")
      .eq("id", user.id)
      .single()
      .then(({ data }) => {
        if (data) setProfile({
          company_name: data.company_name || "",
          company_vat: data.company_vat || "",
          full_name: data.full_name || "",
          phone: data.phone || "",
          email: data.email || "",
          billing_address: data.billing_address || "",
        });
      });
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setLoading(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        company_name: profile.company_name,
        company_vat: profile.company_vat,
        full_name: profile.full_name,
        phone: profile.phone,
        billing_address: profile.billing_address,
      })
      .eq("id", user.id);

    setLoading(false);
    if (error) toast.error("Fout bij opslaan");
    else toast.success("Profiel bijgewerkt");
  };

  return (
    <BusinessLayout>
      <div className="max-w-2xl space-y-8">
        <h1 className="text-3xl font-bold tracking-tight">Bedrijfsprofiel</h1>

        {/* Premium Status */}
        <Card>
          <CardContent className="p-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Crown className={`h-6 w-6 ${isPremium ? "text-primary" : "text-muted-foreground"}`} />
              <div>
                <p className="font-semibold">{isPremium ? "Corporate Premium" : "Standaard"}</p>
                <p className="text-sm text-muted-foreground">
                  {monthlyRideCount} ritten deze maand
                  {!isPremium && " • 8+ ritten/maand = Corporate Premium"}
                </p>
              </div>
            </div>
            <Badge variant={isPremium ? "default" : "outline"}>
              {isPremium ? "Actief" : "Standaard"}
            </Badge>
          </CardContent>
        </Card>

        {/* Company Details */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Bedrijfsgegevens</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Bedrijfsnaam</Label>
                <Input value={profile.company_name} onChange={e => setProfile(p => ({ ...p, company_name: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>BTW-nummer</Label>
                <Input value={profile.company_vat} onChange={e => setProfile(p => ({ ...p, company_vat: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Contactpersoon</Label>
                <Input value={profile.full_name} onChange={e => setProfile(p => ({ ...p, full_name: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Telefoon</Label>
                <Input value={profile.phone} onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>E-mail</Label>
              <Input value={profile.email} disabled className="opacity-60" />
            </div>
            <div className="space-y-2">
              <Label>Factuuradres</Label>
              <Textarea value={profile.billing_address} onChange={e => setProfile(p => ({ ...p, billing_address: e.target.value }))} rows={3} />
            </div>
            <Button onClick={handleSave} disabled={loading} className="w-full">
              {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
              Opslaan
            </Button>
          </CardContent>
        </Card>
      </div>
    </BusinessLayout>
  );
}
