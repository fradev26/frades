import { AdminLayout } from "@/components/admin/AdminLayout";
import RatingsTable from "@/components/admin/RatingsTable";

export default function AdminRatings() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Beoordelingen</h1>
          <p className="text-muted-foreground">
            Beheer klantfeedback en beoordelingen
          </p>
        </div>
        <RatingsTable />
      </div>
    </AdminLayout>
  );
}
