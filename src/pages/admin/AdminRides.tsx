import { AdminLayout } from "@/components/admin/AdminLayout";
import RidesTable from "@/components/admin/RidesTable";
import { ChironStatusPanel } from "@/components/admin/ChironStatusPanel";

export default function AdminRides() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Ritten</h1>
          <p className="text-muted-foreground">Overzicht en beheer van alle ritten</p>
        </div>
        <ChironStatusPanel />
        <RidesTable />
      </div>
    </AdminLayout>
  );
}
