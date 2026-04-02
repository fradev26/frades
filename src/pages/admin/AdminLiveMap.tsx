import { AdminLayout } from "@/components/admin/AdminLayout";
import VehicleLocationMap from "@/components/admin/VehicleLocationMap";

export default function AdminLiveMap() {
  return (
    <AdminLayout>
      <div className="flex flex-col h-[calc(100vh-7rem)] gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">Live Kaart</h1>
          <p className="text-muted-foreground">Real-time locaties van online chauffeurs</p>
        </div>
        <div className="flex-1 min-h-0">
          <VehicleLocationMap fullHeight />
        </div>
      </div>
    </AdminLayout>
  );
}
