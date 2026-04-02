import { AdminLayout } from "@/components/admin/AdminLayout";
import CustomerTable from "@/components/admin/CustomerTable";

export default function AdminCustomers() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Klanten</h1>
          <p className="text-muted-foreground">Beheer en bekijk klantgegevens</p>
        </div>
        <CustomerTable />
      </div>
    </AdminLayout>
  );
}
