import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function AdminSettings() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Instellingen</h1>
          <p className="text-muted-foreground">Beheer systeeminstellingen</p>
        </div>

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
