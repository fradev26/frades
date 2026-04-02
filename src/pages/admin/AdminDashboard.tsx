import KPIDashboard from "@/components/admin/KPIDashboard";
import { AdminLayout } from "@/components/admin/AdminLayout";

export default function AdminDashboard() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground">Overzicht van uw bedrijfsstatistieken</p>
        </div>
        <KPIDashboard />
      </div>
    </AdminLayout>
  );
}
