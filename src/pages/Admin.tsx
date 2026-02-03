import { useState } from "react";
import { 
  Car, Users, Calendar, Settings, Plus, Search, MoreVertical, 
  ChevronLeft, ChevronRight, Euro, MapPin, FileText, UserCheck
} from "lucide-react";
import Header from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import KPIGrid from "@/components/admin/KPIGrid";
import VehicleDialog from "@/components/admin/VehicleDialog";
import DriverDialog from "@/components/admin/DriverDialog";
import CustomerTable from "@/components/admin/CustomerTable";
import RevenueDiary from "@/components/admin/RevenueDiary";
import RidesTable from "@/components/admin/RidesTable";
import { useVehicles, Vehicle } from "@/hooks/useVehicles";
import { useDrivers } from "@/hooks/useDrivers";
import { usePricingConfig, useUpdatePricingConfig } from "@/hooks/usePricing";
import { useRidesByDate } from "@/hooks/useRidesAdmin";
import { format } from "date-fns";
import { nl } from "date-fns/locale";

const Admin = () => {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [vehicleDialogOpen, setVehicleDialogOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [driverDialogOpen, setDriverDialogOpen] = useState(false);

  const { data: vehicles, isLoading: vehiclesLoading } = useVehicles();
  const { data: drivers, isLoading: driversLoading } = useDrivers();
  const { data: pricing, isLoading: pricingLoading } = usePricingConfig();
  const updatePricing = useUpdatePricingConfig();
  const { data: todayRides } = useRidesByDate(format(selectedDate, "yyyy-MM-dd"));

  // Calendar helpers
  const getWeekDates = () => {
    const start = new Date(selectedDate);
    start.setDate(start.getDate() - start.getDay() + 1);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      return d;
    });
  };
  const weekDates = getWeekDates();
  const calendarDays = ["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"];

  const handleEditVehicle = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setVehicleDialogOpen(true);
  };

  const handleAddVehicle = () => {
    setSelectedVehicle(null);
    setVehicleDialogOpen(true);
  };

  const handlePricingChange = (field: string, value: number) => {
    if (!pricing) return;
    updatePricing.mutate({ id: pricing.id, [field]: value });
  };

  const statusColors: Record<string, string> = {
    available: "bg-green-100 text-green-700 border-green-200",
    in_use: "bg-blue-100 text-blue-700 border-blue-200",
    maintenance: "bg-yellow-100 text-yellow-700 border-yellow-200",
    offline: "bg-gray-100 text-gray-600 border-gray-200",
    online: "bg-green-100 text-green-700 border-green-200",
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="pt-20 pb-8">
        <div className="container mx-auto px-4">
          {/* Page Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold text-foreground">Admin Dashboard</h1>
              <p className="text-muted-foreground">Beheer uw vloot, chauffeurs en ritten</p>
            </div>
          </div>

          {/* KPI Stats Grid */}
          <KPIGrid />

          {/* Main Content Tabs */}
          <Tabs defaultValue="calendar" className="w-full">
            <TabsList className="mb-6 bg-secondary flex-wrap h-auto gap-1 p-1">
              <TabsTrigger value="calendar" className="gap-2">
                <Calendar className="w-4 h-4" />
                Kalender
              </TabsTrigger>
              <TabsTrigger value="rides" className="gap-2">
                <Car className="w-4 h-4" />
                Ritten
              </TabsTrigger>
              <TabsTrigger value="vehicles" className="gap-2">
                <Car className="w-4 h-4" />
                Wagens
              </TabsTrigger>
              <TabsTrigger value="drivers" className="gap-2">
                <Users className="w-4 h-4" />
                Chauffeurs
              </TabsTrigger>
              <TabsTrigger value="customers" className="gap-2">
                <UserCheck className="w-4 h-4" />
                Klanten
              </TabsTrigger>
              <TabsTrigger value="revenue" className="gap-2">
                <Euro className="w-4 h-4" />
                Omzet
              </TabsTrigger>
              <TabsTrigger value="pricing" className="gap-2">
                <Euro className="w-4 h-4" />
                Prijzen
              </TabsTrigger>
            </TabsList>

            {/* Calendar Tab */}
            <TabsContent value="calendar">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Rittenplanning - {format(selectedDate, "MMMM yyyy", { locale: nl })}</CardTitle>
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="icon" onClick={() => setSelectedDate(d => { const n = new Date(d); n.setDate(n.getDate() - 7); return n; })}>
                        <ChevronLeft className="w-4 h-4" />
                      </Button>
                      <span className="text-sm text-muted-foreground">Week {format(selectedDate, "w")}</span>
                      <Button variant="ghost" size="icon" onClick={() => setSelectedDate(d => { const n = new Date(d); n.setDate(n.getDate() + 7); return n; })}>
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-7 gap-2 mb-4">
                    {calendarDays.map((day, i) => (
                      <button
                        key={day}
                        onClick={() => setSelectedDate(weekDates[i])}
                        className={`p-3 rounded-lg text-center transition-all ${
                          format(selectedDate, "yyyy-MM-dd") === format(weekDates[i], "yyyy-MM-dd")
                            ? "bg-primary text-primary-foreground"
                            : "bg-secondary hover:bg-secondary/80"
                        }`}
                      >
                        <p className="text-xs opacity-70">{day}</p>
                        <p className="text-lg font-bold">{weekDates[i].getDate()}</p>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-3">
                    {todayRides?.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        Geen ritten gepland voor deze dag
                      </div>
                    ) : (
                      todayRides?.map((ride) => (
                        <div key={ride.id} className="flex items-center gap-4 p-4 bg-secondary rounded-lg">
                          <div className="w-16 text-center">
                            <p className="text-lg font-bold text-primary">
                              {format(new Date(ride.pickup_time), "HH:mm")}
                            </p>
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <Badge variant="outline">{ride.vehicle?.license_plate || "Geen wagen"}</Badge>
                              <span className="text-sm text-muted-foreground">
                                {ride.driver?.profile?.full_name || "Niet toegewezen"}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-sm">
                              <MapPin className="w-3 h-3 text-green-500" />
                              <span className="text-muted-foreground truncate">{ride.pickup_location}</span>
                              <span>→</span>
                              <MapPin className="w-3 h-3 text-primary" />
                              <span className="text-muted-foreground truncate">{ride.dropoff_location}</span>
                            </div>
                          </div>
                          <Button variant="ghost" size="icon">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Rides Tab */}
            <TabsContent value="rides">
              <RidesTable />
            </TabsContent>

            {/* Vehicles Tab */}
            <TabsContent value="vehicles">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Wagenpark</CardTitle>
                    <Button variant="taxi" size="sm" onClick={handleAddVehicle}>
                      <Plus className="w-4 h-4" />
                      Wagen Toevoegen
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {vehiclesLoading ? (
                    <div className="space-y-3">
                      {[1,2,3].map(i => <Skeleton key={i} className="h-20 w-full" />)}
                    </div>
                  ) : vehicles?.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      Geen voertuigen. Voeg er een toe om te beginnen.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {vehicles?.map(vehicle => (
                        <div key={vehicle.id} className="flex items-center gap-4 p-4 bg-secondary rounded-lg">
                          <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Car className="w-6 h-6 text-primary" />
                          </div>
                          <div className="flex-1">
                            <p className="font-medium">{vehicle.brand} {vehicle.model}</p>
                            <p className="text-sm text-muted-foreground">{vehicle.license_plate}</p>
                          </div>
                          <div className="text-right">
                            <Badge className={statusColors[vehicle.status]}>
                              {vehicle.status === "available" ? "Beschikbaar" : vehicle.status === "in_use" ? "In gebruik" : vehicle.status === "maintenance" ? "Onderhoud" : "Offline"}
                            </Badge>
                            <p className="text-xs text-muted-foreground mt-1">
                              {vehicle.driver?.profile?.full_name || "Geen chauffeur"}
                            </p>
                          </div>
                          <Button variant="ghost" size="icon" onClick={() => handleEditVehicle(vehicle)}>
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Drivers Tab */}
            <TabsContent value="drivers">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Chauffeurs</CardTitle>
                    <Button variant="taxi" size="sm" onClick={() => setDriverDialogOpen(true)}>
                      <Plus className="w-4 h-4" />
                      Chauffeur Toevoegen
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  {driversLoading ? (
                    <div className="space-y-3">
                      {[1,2,3].map(i => <Skeleton key={i} className="h-20 w-full" />)}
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
                            {driver.status === "online" ? "Online" : driver.status === "on_ride" ? "Onderweg" : driver.status === "break" ? "Pauze" : "Offline"}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Customers Tab */}
            <TabsContent value="customers">
              <CustomerTable />
            </TabsContent>

            {/* Revenue Tab */}
            <TabsContent value="revenue">
              <RevenueDiary />
            </TabsContent>

            {/* Pricing Tab */}
            <TabsContent value="pricing">
              <Card>
                <CardHeader>
                  <CardTitle>Prijsconfiguratie</CardTitle>
                </CardHeader>
                <CardContent>
                  {pricingLoading ? (
                    <Skeleton className="h-64 w-full" />
                  ) : pricing ? (
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <h3 className="font-medium">Basistarieven</h3>
                        <div className="space-y-3">
                          <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                            <span className="text-muted-foreground">Startprijs</span>
                            <div className="flex items-center gap-2">
                              <Input type="number" step="0.01" value={pricing.base_price} onChange={(e) => handlePricingChange("base_price", parseFloat(e.target.value))} className="w-24 text-right" />
                              <span className="text-muted-foreground">€</span>
                            </div>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                            <span className="text-muted-foreground">Prijs per km</span>
                            <div className="flex items-center gap-2">
                              <Input type="number" step="0.01" value={pricing.price_per_km} onChange={(e) => handlePricingChange("price_per_km", parseFloat(e.target.value))} className="w-24 text-right" />
                              <span className="text-muted-foreground">€</span>
                            </div>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                            <span className="text-muted-foreground">Prijs per minuut</span>
                            <div className="flex items-center gap-2">
                              <Input type="number" step="0.01" value={pricing.price_per_minute} onChange={(e) => handlePricingChange("price_per_minute", parseFloat(e.target.value))} className="w-24 text-right" />
                              <span className="text-muted-foreground">€</span>
                            </div>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                            <span className="text-muted-foreground">Uurtarief</span>
                            <div className="flex items-center gap-2">
                              <Input type="number" step="0.01" value={pricing.hourly_rate || 45} onChange={(e) => handlePricingChange("hourly_rate", parseFloat(e.target.value))} className="w-24 text-right" />
                              <span className="text-muted-foreground">€</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      
                      <div className="space-y-4">
                        <h3 className="font-medium">Toeslagen</h3>
                        <div className="space-y-3">
                          <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                            <span className="text-muted-foreground">Nachttarief (22:00-06:00)</span>
                            <div className="flex items-center gap-2">
                              <Input type="number" value={pricing.night_surcharge_percent || 25} onChange={(e) => handlePricingChange("night_surcharge_percent", parseInt(e.target.value))} className="w-24 text-right" />
                              <span className="text-muted-foreground">%</span>
                            </div>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                            <span className="text-muted-foreground">Weekend toeslag</span>
                            <div className="flex items-center gap-2">
                              <Input type="number" value={pricing.weekend_surcharge_percent || 15} onChange={(e) => handlePricingChange("weekend_surcharge_percent", parseInt(e.target.value))} className="w-24 text-right" />
                              <span className="text-muted-foreground">%</span>
                            </div>
                          </div>
                          <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
                            <span className="text-muted-foreground">Luchthaven toeslag</span>
                            <div className="flex items-center gap-2">
                              <Input type="number" step="0.01" value={pricing.airport_surcharge || 10} onChange={(e) => handlePricingChange("airport_surcharge", parseFloat(e.target.value))} className="w-24 text-right" />
                              <span className="text-muted-foreground">€</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      Geen prijsconfiguratie gevonden
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <VehicleDialog 
        open={vehicleDialogOpen} 
        onOpenChange={setVehicleDialogOpen}
        vehicle={selectedVehicle}
      />
      <DriverDialog 
        open={driverDialogOpen} 
        onOpenChange={setDriverDialogOpen}
      />
    </div>
  );
};

export default Admin;
