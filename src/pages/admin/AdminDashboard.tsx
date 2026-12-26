import { ActivityDashboard } from "@/components/admin/ActivityDashboard";
import { AdminLayout } from "@/components/admin/AdminLayout";

export default function AdminDashboard() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground">Alle activiteiten van FRADES in één oogopslag</p>
        </div>
        <ActivityDashboard />
      </div>
    </AdminLayout>
  );
}
