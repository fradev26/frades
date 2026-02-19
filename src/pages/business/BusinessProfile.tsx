import { useState, useEffect } from "react";
import { BusinessLayout } from "@/components/business/BusinessLayout";
import { useAuth } from "@/hooks/useAuth";
import { useCorporatePremium } from "@/hooks/useCorporatePremium";
import { useBusinessRides } from "@/hooks/useBusinessRides";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Crown, Save, Loader2, Mail, Phone, Building2, Hash, User, MapPin } from "lucide-react";
import { toast } from "sonner";

export default function BusinessProfile() {
  const { user } = useAuth();
  const { isPremium, monthlyRideCount } = useCorporatePremium();
  const { rides } = useBusinessRides();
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

  const premiumProgress = Math.min((monthlyRideCount / 8) * 100, 100);
  const totalRides = rides.length;
  const completedRides = rides.filter(r => r.status === "completed").length;

  return (
    <BusinessLayout>
      <div className="space-y-8">
        <h1 className="text-3xl font-bold tracking-tight">Bedrijfsprofiel</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left column: Company details form */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Bedrijfsgegevens</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5" /> Bedrijfsnaam</Label>
                    <Input value={profile.company_name} onChange={e => setProfile(p => ({ ...p, company_name: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5"><Hash className="h-3.5 w-3.5" /> BTW-nummer</Label>
                    <Input value={profile.company_vat} onChange={e => setProfile(p => ({ ...p, company_vat: e.target.value }))} />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5"><User className="h-3.5 w-3.5" /> Contactpersoon</Label>
                    <Input value={profile.full_name} onChange={e => setProfile(p => ({ ...p, full_name: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label className="flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" /> Telefoon</Label>
                    <Input value={profile.phone} onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" /> E-mail</Label>
                  <Input value={profile.email} disabled className="opacity-60" />
                </div>
                <div className="space-y-2">
                  <Label className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> Factuuradres</Label>
                  <Textarea value={profile.billing_address} onChange={e => setProfile(p => ({ ...p, billing_address: e.target.value }))} rows={3} />
                </div>
                <Button onClick={handleSave} disabled={loading} className="w-full">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                  Opslaan
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Right column: Status cards */}
          <div className="space-y-6">
            {/* Premium Status */}
            <Card className={isPremium ? "border-primary/30 bg-primary/[0.03]" : ""}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Crown className={isPremium ? "h-5 w-5 text-primary" : "h-5 w-5 text-muted-foreground"} />
                    Corporate Premium
                  </CardTitle>
                  <Badge variant={isPremium ? "default" : "outline"} className={isPremium ? "bg-primary" : ""}>
                    {isPremium ? "Actief" : "Standaard"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* Progress */}
                <div>
                  <div className="flex items-center justify-between text-sm mb-1.5">
                    <span className="text-muted-foreground">Ritten deze maand</span>
                    <span className="font-semibold">{monthlyRideCount} / 8</span>
                  </div>
                  <Progress value={premiumProgress} className="h-2.5" />
                  {!isPremium && (
                    <p className="text-xs text-muted-foreground mt-2">
                      Nog <span className="font-semibold text-foreground">{Math.max(0, 8 - monthlyRideCount)}</span> ritten voor Premium voordelen
                    </p>
                  )}
                </div>

                {/* Benefits list */}
                <div className="space-y-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {isPremium ? "Uw actieve voordelen" : "Voordelen bij 8+ ritten/maand"}
                  </p>
                  <div className="space-y-2.5">
                    <div className={`flex items-start gap-2.5 rounded-lg border p-3 ${isPremium ? "border-primary/20 bg-primary/[0.04]" : "border-border"}`}>
                      <span className="text-base mt-0.5">✈️</span>
                      <div>
                        <p className="text-sm font-medium">-5% op luchthaventarieven</p>
                        <p className="text-xs text-muted-foreground">Automatische korting op alle luchthaven transfers</p>
                      </div>
                    </div>
                    <div className={`flex items-start gap-2.5 rounded-lg border p-3 ${isPremium ? "border-primary/20 bg-primary/[0.04]" : "border-border"}`}>
                      <span className="text-base mt-0.5">🌙</span>
                      <div>
                        <p className="text-sm font-medium">Geen nacht- & weekendtoeslag</p>
                        <p className="text-xs text-muted-foreground">Rij 24/7 tegen hetzelfde tarief, zonder extra kosten</p>
                      </div>
                    </div>
                    <div className={`flex items-start gap-2.5 rounded-lg border p-3 ${isPremium ? "border-primary/20 bg-primary/[0.04]" : "border-border"}`}>
                      <span className="text-base mt-0.5">📊</span>
                      <div>
                        <p className="text-sm font-medium">Vrijstelling surge pricing</p>
                        <p className="text-xs text-muted-foreground">Vaste tarieven, ook tijdens piekuren en evenementen</p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Account Overview */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Account overzicht</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Totaal ritten</span>
                  <span className="font-medium">{totalRides}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Afgeronde ritten</span>
                  <span className="font-medium">{completedRides}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">E-mail</span>
                  <span className="font-medium text-xs truncate max-w-[160px]">{profile.email}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Facturatie</span>
                  <span className="font-medium">Maandelijks</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </BusinessLayout>
  );
}
