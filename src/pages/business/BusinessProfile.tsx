import { useState, useEffect } from "react";
import { BusinessLayout } from "@/components/business/BusinessLayout";
import { useAuth } from "@/hooks/useAuth";
import { useBusinessRides } from "@/hooks/useBusinessRides";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Save, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function BusinessProfile() {
  const { user } = useAuth();
  const { rides } = useBusinessRides();
  const { t } = useTranslation('business');
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState({
    company_name: "",
    company_vat: "",
    full_name: "",
    phone: "",
    email: "",
    billing_street: "",
    billing_zip: "",
    billing_city: "",
  });

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("company_name, company_vat, full_name, phone, email, billing_address")
      .eq("id", user.id)
      .single()
      .then(({ data }) => {
        if (data) {
          let billing_street = "";
          let billing_zip = "";
          let billing_city = "";
          if (data.billing_address) {
            const parts = data.billing_address.split(",").map((s: string) => s.trim());
            billing_street = parts[0] || "";
            if (parts[1]) {
              const zipCity = parts[1].split(" ");
              billing_zip = zipCity[0] || "";
              billing_city = zipCity.slice(1).join(" ") || "";
            }
          }
          setProfile({
            company_name: data.company_name || "",
            company_vat: data.company_vat || "",
            full_name: data.full_name || "",
            phone: data.phone || "",
            email: data.email || "",
            billing_street,
            billing_zip,
            billing_city,
          });
        }
      });
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setLoading(true);

    const billing_address = [
      profile.billing_street,
      [profile.billing_zip, profile.billing_city].filter(Boolean).join(" "),
    ].filter(Boolean).join(", ");

    const { error } = await supabase
      .from("profiles")
      .update({
        company_name: profile.company_name,
        company_vat: profile.company_vat,
        full_name: profile.full_name,
        phone: profile.phone,
        billing_address,
      })
      .eq("id", user.id);

    setLoading(false);
    if (error) toast.error(t('profile.saveError'));
    else toast.success(t('profile.saveSuccess'));
  };

  const totalRides = rides.length;
  const completedRides = rides.filter(r => r.status === "completed").length;

  return (
    <BusinessLayout>
      <div className="space-y-8">
        <h1 className="text-3xl font-bold tracking-tight">{t('profile.title')}</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">{t('profile.companyDetails')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{t('profile.companyName')}</Label>
                    <Input value={profile.company_name} onChange={e => setProfile(p => ({ ...p, company_name: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>{t('profile.vatNumber')}</Label>
                    <Input value={profile.company_vat} onChange={e => setProfile(p => ({ ...p, company_vat: e.target.value }))} />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{t('profile.contactPerson')}</Label>
                    <Input value={profile.full_name} onChange={e => setProfile(p => ({ ...p, full_name: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>{t('profile.phone')}</Label>
                    <Input value={profile.phone} onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>{t('profile.email')}</Label>
                  <Input value={profile.email} disabled className="opacity-60" />
                </div>
                <div className="space-y-2">
                  <Label>{t('profile.street')}</Label>
                  <Input value={profile.billing_street} onChange={e => setProfile(p => ({ ...p, billing_street: e.target.value }))} />
                </div>
                <div className="grid grid-cols-[1fr_2fr] gap-4">
                  <div className="space-y-2">
                    <Label>{t('profile.zip')}</Label>
                    <Input value={profile.billing_zip} onChange={e => setProfile(p => ({ ...p, billing_zip: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>{t('profile.city')}</Label>
                    <Input value={profile.billing_city} onChange={e => setProfile(p => ({ ...p, billing_city: e.target.value }))} />
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button onClick={handleSave} disabled={loading}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                    {t('profile.save')}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">{t('profile.accountOverview')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{t('profile.totalRides')}</span>
                  <span className="font-medium">{totalRides}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{t('profile.completedRides')}</span>
                  <span className="font-medium">{completedRides}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{t('profile.email')}</span>
                  <span className="font-medium text-xs truncate max-w-[160px]">{profile.email}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{t('profile.invoicingType')}</span>
                  <span className="font-medium">{t('profile.monthly')}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </BusinessLayout>
  );
}
