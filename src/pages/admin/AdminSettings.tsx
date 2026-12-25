import { COMPANY_ADDRESS_LINE } from "@/lib/companyAddress";
import { APP_VERSION } from "@/lib/updateBlockers";
import { useState, useEffect } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, Beaker, Building2, FileText, Lock, Loader2, Save } from "lucide-react";
import TeamSettingsCard from "@/components/admin/TeamSettingsCard";
import { useDemoModeEnabled, useUpdateSystemSetting, useSystemSettings, useBulkUpdateSettings } from "@/hooks/useSystemSettings";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const SETTINGS_KEYS = [
  'company_name', 'company_vat', 'company_email', 'company_phone', 'company_address',
  'invoice_payment_days', 'invoice_prefix', 'vat_percentage'
];

export default function AdminSettings() {
  // Demo mode (existing)
  const { isDemoMode, isLoading: demoLoading } = useDemoModeEnabled();
  const updateSetting = useUpdateSystemSetting();

  // Bulk settings
  const { data: settings, isLoading: settingsLoading } = useSystemSettings(SETTINGS_KEYS);
  const bulkUpdate = useBulkUpdateSettings();

  // Company settings state
  const [companyName, setCompanyName] = useState("FRADES");
  const [companyVat, setCompanyVat] = useState("");
  const [companyEmail, setCompanyEmail] = useState("");
  const [companyPhone, setCompanyPhone] = useState("");
  const [companyAddress, setCompanyAddress] = useState(COMPANY_ADDRESS_LINE);

  // Invoice settings state
  const [paymentDays, setPaymentDays] = useState(14);
  const [invoicePrefix, setInvoicePrefix] = useState("INV-");
  const [vatPercentage, setVatPercentage] = useState(21);

  // Password state
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  // Load settings into state
  useEffect(() => {
    if (settings) {
      setCompanyName((settings.company_name as string) || "FRADES");
      setCompanyVat((settings.company_vat as string) || "");
      setCompanyEmail((settings.company_email as string) || "");
      setCompanyPhone((settings.company_phone as string) || "");
      setCompanyAddress((settings.company_address as string) || COMPANY_ADDRESS_LINE);
      setPaymentDays((settings.invoice_payment_days as number) || 14);
      setInvoicePrefix((settings.invoice_prefix as string) || "INV-");
      setVatPercentage((settings.vat_percentage as number) || 21);
    }
  }, [settings]);

  const handleDemoModeToggle = async (checked: boolean) => {
    try {
      await updateSetting.mutateAsync({
        key: "demo_mode_payments",
        value: checked,
      });
      toast.success(checked ? "Demomodus ingeschakeld" : "Demomodus uitgeschakeld");
    } catch (error) {
      console.error("Failed to update demo mode:", error);
      toast.error("Kon demomodus niet wijzigen");
    }
  };

  const handleSaveCompanyInfo = async () => {
    try {
      await bulkUpdate.mutateAsync({
        company_name: companyName,
        company_vat: companyVat,
        company_email: companyEmail,
        company_phone: companyPhone,
        company_address: companyAddress,
      });
      toast.success("Bedrijfsgegevens opgeslagen");
    } catch (error) {
      console.error("Failed to save company info:", error);
      toast.error("Kon bedrijfsgegevens niet opslaan");
    }
  };

  const handleSaveInvoiceSettings = async () => {
    try {
      await bulkUpdate.mutateAsync({
        invoice_payment_days: paymentDays,
        invoice_prefix: invoicePrefix,
        vat_percentage: vatPercentage,
      });
      toast.success("Factuurinstellingen opgeslagen");
    } catch (error) {
      console.error("Failed to save invoice settings:", error);
      toast.error("Kon factuurinstellingen niet opslaan");
    }
  };

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      toast.error("Wachtwoorden komen niet overeen");
      return;
    }
    if (newPassword.length < 8) {
      toast.error("Wachtwoord moet minimaal 8 tekens zijn");
      return;
    }

    setIsChangingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;
      
      toast.success("Wachtwoord gewijzigd");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      console.error("Failed to change password:", error);
      toast.error(error.message || "Kon wachtwoord niet wijzigen");
    } finally {
      setIsChangingPassword(false);
    }
  };

  const isLoading = settingsLoading || demoLoading;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Instellingen</h1>
          <p className="text-muted-foreground">Beheer systeeminstellingen</p>
        </div>

        {/* Developer Settings */}
        <Card className="border-amber-200 dark:border-amber-800">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Beaker className="h-5 w-5 text-amber-600" />
              <CardTitle className="text-lg">Ontwikkelaarsinstellingen</CardTitle>
            </div>
            <CardDescription>
              Test- en debugopties voor ontwikkeling
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label htmlFor="demo-mode" className="text-base font-medium">
                  Demomodus betalingen
                </Label>
                <p className="text-sm text-muted-foreground">
                  Betalingen worden gesimuleerd. Ritten worden direct aangemaakt zonder Stripe checkout.
                </p>
              </div>
              <Switch
                id="demo-mode"
                checked={isDemoMode}
                onCheckedChange={handleDemoModeToggle}
                disabled={isLoading || updateSetting.isPending}
              />
            </div>

            {isDemoMode && (
              <Alert variant="destructive" className="bg-amber-50 border-amber-200 dark:bg-amber-950 dark:border-amber-800">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <AlertDescription className="text-amber-800 dark:text-amber-200">
                  <strong>LET OP:</strong> Demomodus is actief! Schakel dit uit in productie.
                  Alle boekingen worden direct aangemaakt zonder echte betalingsverwerking.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>

        {/* Team / About */}
        <TeamSettingsCard />

        {/* Company Info */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" />
              <CardTitle>Bedrijfsgegevens</CardTitle>
            </div>
            <CardDescription>
              Deze gegevens worden gebruikt op facturen en in communicatie
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="company-name">Bedrijfsnaam</Label>
                <Input
                  id="company-name"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  disabled={isLoading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company-vat">BTW-nummer</Label>
                <Input
                  id="company-vat"
                  value={companyVat}
                  onChange={(e) => setCompanyVat(e.target.value)}
                  placeholder="BE0123456789"
                  disabled={isLoading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company-email">E-mailadres</Label>
                <Input
                  id="company-email"
                  type="email"
                  value={companyEmail}
                  onChange={(e) => setCompanyEmail(e.target.value)}
                  placeholder="taxi@frades.be"
                  disabled={isLoading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="company-phone">Telefoonnummer</Label>
                <Input
                  id="company-phone"
                  value={companyPhone}
                  onChange={(e) => setCompanyPhone(e.target.value)}
                  placeholder="+32 2 123 45 67"
                  disabled={isLoading}
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="company-address">Adres</Label>
                <Input
                  id="company-address"
                  value={companyAddress}
                  onChange={(e) => setCompanyAddress(e.target.value)}
                  disabled={isLoading}
                />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <Button 
                onClick={handleSaveCompanyInfo} 
                disabled={bulkUpdate.isPending || isLoading}
              >
                {bulkUpdate.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Opslaan
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Invoice Settings */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" />
              <CardTitle>Factuurinstellingen</CardTitle>
            </div>
            <CardDescription>
              Standaard instellingen voor nieuwe facturen
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="payment-days">Betalingstermijn (dagen)</Label>
                <Input
                  id="payment-days"
                  type="number"
                  min={1}
                  max={90}
                  value={paymentDays}
                  onChange={(e) => setPaymentDays(parseInt(e.target.value) || 14)}
                  disabled={isLoading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="invoice-prefix">Factuurnummer prefix</Label>
                <Input
                  id="invoice-prefix"
                  value={invoicePrefix}
                  onChange={(e) => setInvoicePrefix(e.target.value)}
                  disabled={isLoading}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="vat-percentage">BTW-percentage (%)</Label>
                <Input
                  id="vat-percentage"
                  type="number"
                  min={0}
                  max={100}
                  value={vatPercentage}
                  onChange={(e) => setVatPercentage(parseInt(e.target.value) || 21)}
                  disabled={isLoading}
                />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <Button 
                onClick={handleSaveInvoiceSettings} 
                disabled={bulkUpdate.isPending || isLoading}
              >
                {bulkUpdate.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Opslaan
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Password Change */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-primary" />
              <CardTitle>Wachtwoord wijzigen</CardTitle>
            </div>
            <CardDescription>
              Wijzig het wachtwoord van je admin account
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="new-password">Nieuw wachtwoord</Label>
                <Input
                  id="new-password"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimaal 8 tekens"
                  disabled={isChangingPassword}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Bevestig wachtwoord</Label>
                <Input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Herhaal wachtwoord"
                  disabled={isChangingPassword}
                />
              </div>
            </div>
            <div className="flex justify-end pt-2">
              <Button 
                onClick={handleChangePassword} 
                disabled={isChangingPassword || !newPassword || !confirmPassword}
              >
                {isChangingPassword ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Lock className="h-4 w-4 mr-2" />
                )}
                Wachtwoord wijzigen
              </Button>
            </div>
          </CardContent>
        </Card>
        <p className="text-xs text-muted-foreground">App-versie: {APP_VERSION}</p>
      </div>
    </AdminLayout>
  );
}
