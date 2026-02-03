import { useState } from "react";
import { Users, Plus } from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import DriverDialog from "@/components/admin/DriverDialog";
import { useDrivers } from "@/hooks/useDrivers";

export default function AdminDrivers() {
  const [driverDialogOpen, setDriverDialogOpen] = useState(false);
  const { data: drivers, isLoading } = useDrivers();

  const statusColors: Record<string, string> = {
    online: "bg-green-100 text-green-700 border-green-200",
    offline: "bg-gray-100 text-gray-600 border-gray-200",
    on_ride: "bg-blue-100 text-blue-700 border-blue-200",
    break: "bg-yellow-100 text-yellow-700 border-yellow-200",
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Chauffeurs</h1>
            <p className="text-muted-foreground">Beheer uw chauffeurs</p>
          </div>
          <Button variant="taxi" onClick={() => setDriverDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Chauffeur Toevoegen
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Chauffeurs</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 w-full" />)}
              </div>
            ) : drivers?.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                Geen chauffeurs. Nodig er een uit om te beginnen.
              </div>
            ) : (
              <div className="space-y-3">
                {drivers?.map(driver => (
                  <div key={driver.id} className="flex items-center gap-4 p-4 bg-secondary rounded-lg">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                      <Users className="w-6 h-6 text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{driver.profile?.full_name || driver.profile?.email}</p>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{driver.total_rides || 0} ritten</span>
                        <span>•</span>
                        <span>★ {driver.rating?.toFixed(1) || "5.0"}</span>
                        {driver.vehicle && (
                          <>
                            <span>•</span>
                            <span>{driver.vehicle.license_plate}</span>
                          </>
                        )}
                      </div>
                    </div>
                    <Badge className={statusColors[driver.status]}>
                      {driver.status === "online" ? "Online" : 
                       driver.status === "on_ride" ? "Onderweg" : 
                       driver.status === "break" ? "Pauze" : "Offline"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <DriverDialog 
          open={driverDialogOpen} 
          onOpenChange={setDriverDialogOpen}
        />
      </div>
    </AdminLayout>
  );
}
