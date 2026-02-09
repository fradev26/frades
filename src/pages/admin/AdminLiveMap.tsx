import { AdminLayout } from "@/components/admin/AdminLayout";
import VehicleLocationMap from "@/components/admin/VehicleLocationMap";

export default function AdminLiveMap() {
  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Live Kaart</h1>
          <p className="text-muted-foreground">Real-time locaties van online chauffeurs</p>
        </div>
        <VehicleLocationMap />
      </div>
    </AdminLayout>
  );
}
