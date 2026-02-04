import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, Beaker } from "lucide-react";
import { useDemoModeEnabled, useUpdateSystemSetting } from "@/hooks/useSystemSettings";
import { toast } from "sonner";

export default function AdminSettings() {
  const { isDemoMode, isLoading } = useDemoModeEnabled();
  const updateSetting = useUpdateSystemSetting();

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

        <Card>
          <CardHeader>
            <CardTitle>Bedrijfsgegevens</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Bedrijfsnaam</Label>
                <Input defaultValue="FRADES" />
              </div>
              <div className="space-y-2">
                <Label>BTW-nummer</Label>
                <Input placeholder="BE0123456789" />
              </div>
              <div className="space-y-2">
                <Label>E-mailadres</Label>
                <Input type="email" placeholder="info@frades.be" />
              </div>
              <div className="space-y-2">
                <Label>Telefoonnummer</Label>
                <Input placeholder="+32 2 123 45 67" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Factuurinstellingen</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Betalingstermijn (dagen)</Label>
                <Input type="number" defaultValue={14} />
              </div>
              <div className="space-y-2">
                <Label>Factuurnummer prefix</Label>
                <Input defaultValue="INV-" />
              </div>
              <div className="space-y-2">
                <Label>BTW-percentage</Label>
                <Input type="number" defaultValue={21} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
