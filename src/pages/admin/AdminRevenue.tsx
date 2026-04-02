import { AdminLayout } from "@/components/admin/AdminLayout";
import RevenueDiary from "@/components/admin/RevenueDiary";
import BusinessRevenueBreakdown from "@/components/admin/BusinessRevenueBreakdown";

export default function AdminRevenue() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Omzet</h1>
          <p className="text-muted-foreground">Omzetdagboek en financieel overzicht</p>
        </div>
        <BusinessRevenueBreakdown />
        <RevenueDiary />
      </div>
    </AdminLayout>
  );
}
