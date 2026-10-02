import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { isOldAppRide } from "@/lib/oldApp";
import { Download, MapPin, Car, MoreHorizontal, XCircle, Trash2, Pencil } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useRidesAdmin, RidesFilter, useCancelRide, useDeleteRide, useUpdateRide, RideWithDetails } from "@/hooks/useRidesAdmin";
import { useDrivers } from "@/hooks/useDrivers";
import { useVehicles } from "@/hooks/useVehicles";
import { RideEditDialog } from "./RideEditDialog";
import { format, startOfMonth, endOfMonth, subMonths } from "date-fns";
import { nl } from "date-fns/locale";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" }).format(value);
};

const statusLabels: Record<string, { label: string; className: string }> = {
  pending: { label: "Wachtend", className: "bg-yellow-100 text-yellow-700 border-yellow-200" },
  accepted: { label: "Geaccepteerd", className: "bg-blue-100 text-blue-700 border-blue-200" },
  in_progress: { label: "Onderweg", className: "bg-purple-100 text-purple-700 border-purple-200" },
  completed: { label: "Voltooid", className: "bg-green-100 text-green-700 border-green-200" },
  cancelled: { label: "Geannuleerd", className: "bg-red-100 text-red-700 border-red-200" },
};

const RidesTable = () => {
  const [filters, setFilters] = useState<RidesFilter>({
    startDate: startOfMonth(new Date()).toISOString(),
    endDate: endOfMonth(new Date()).toISOString(),
  });
  const [periodFilter, setPeriodFilter] = useState("this_month");
  const [selectedRide, setSelectedRide] = useState<RideWithDetails | null>(null);
  const [dialogAction, setDialogAction] = useState<"cancel" | "delete" | null>(null);
  const [editingRide, setEditingRide] = useState<RideWithDetails | null>(null);

  const { data: rides, isLoading } = useRidesAdmin(filters);
  const { data: drivers } = useDrivers();
  const { data: vehicles } = useVehicles();
  const cancelRide = useCancelRide();
  const deleteRide = useDeleteRide();
  const updateRide = useUpdateRide();

  // Deeplink ?edit_ride=<id> (Chiron-statuspaneel, alarmmail) opent het bewerkscherm
  const [searchParams, setSearchParams] = useSearchParams();
  const editRideParam = searchParams.get("edit_ride");
  useEffect(() => {
    if (!editRideParam) return;
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("rides")
        .select(`*, driver:drivers!rides_driver_id_fkey(id, profile:profiles!drivers_profile_id_fkey(full_name)), vehicle:vehicles!rides_vehicle_id_fkey(id, license_plate, model)`)
        .eq("id", editRideParam)
        .maybeSingle();
      if (!cancelled && data) setEditingRide(data as unknown as RideWithDetails);
      const next = new URLSearchParams(searchParams);
      next.delete("edit_ride");
      setSearchParams(next, { replace: true });
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editRideParam]);

  const handleDriverChange = (rideId: string, newDriverId: string) => {
    updateRide.mutate({ id: rideId, driver_id: newDriverId === "unassigned" ? null : newDriverId });
  };

  const handleAction = (ride: RideWithDetails, action: "cancel" | "delete") => {
    setSelectedRide(ride);
    setDialogAction(action);
  };

  const confirmAction = () => {
    if (!selectedRide || !dialogAction) return;
    
    if (dialogAction === "cancel") {
      cancelRide.mutate(selectedRide.id);
    } else {
      deleteRide.mutate(selectedRide.id);
    }
    
    setSelectedRide(null);
    setDialogAction(null);
  };

  const handlePeriodChange = (period: string) => {
    setPeriodFilter(period);
    const now = new Date();
    
    switch (period) {
      case "all":
        setFilters(f => ({ ...f, startDate: undefined, endDate: undefined }));
        break;
      case "today":
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        setFilters(f => ({ 
          ...f, 
          startDate: today.toISOString(), 
          endDate: new Date().toISOString() 
        }));
        break;
      case "this_week":
        const weekStart = new Date();
        weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1);
        weekStart.setHours(0, 0, 0, 0);
        setFilters(f => ({ ...f, startDate: weekStart.toISOString(), endDate: now.toISOString() }));
        break;
      case "this_month":
        setFilters(f => ({ 
          ...f, 
          startDate: startOfMonth(now).toISOString(), 
          endDate: endOfMonth(now).toISOString() 
        }));
        break;
      case "last_month":
        const lastMonth = subMonths(now, 1);
        setFilters(f => ({ 
          ...f, 
          startDate: startOfMonth(lastMonth).toISOString(), 
          endDate: endOfMonth(lastMonth).toISOString() 
        }));
        break;
    }

  };

  const stats = rides ? {
    total: rides.length,
    completed: rides.filter(r => r.status === "completed").length,
    totalRevenue: rides.filter(r => r.status === "completed").reduce((sum, r) => sum + (r.price || 0), 0),
    avgPrice: rides.filter(r => r.status === "completed" && r.price).length > 0
      ? rides.filter(r => r.status === "completed").reduce((sum, r) => sum + (r.price || 0), 0) / 
        rides.filter(r => r.status === "completed" && r.price).length
      : 0,
  } : { total: 0, completed: 0, totalRevenue: 0, avgPrice: 0 };

  const exportToPDF = () => {
    if (!rides) return;

    const doc = new jsPDF();

    // Header
    doc.setFontSize(20);
    doc.text("FRADES", 105, 20, { align: "center" });
    doc.setFontSize(14);
    doc.text("Rittenrapport", 105, 30, { align: "center" });
    doc.setFontSize(10);
    doc.text(`Gegenereerd op: ${format(new Date(), "d MMMM yyyy HH:mm", { locale: nl })}`, 105, 38, { align: "center" });

    // Summary
    doc.setFontSize(12);
    doc.text("Samenvatting", 14, 50);
    
    const summaryData = [
      ["Totaal ritten", stats.total.toString()],
      ["Voltooide ritten", stats.completed.toString()],
      ["Totale omzet", formatCurrency(stats.totalRevenue)],
      ["Gemiddelde ritprijs", formatCurrency(stats.avgPrice)],
    ];

    autoTable(doc, {
      startY: 55,
      head: [],
      body: summaryData,
      theme: "plain",
      styles: { fontSize: 10 },
      columnStyles: { 0: { fontStyle: "bold" } },
    });

    // Rides table
    const ridesData = rides.map(ride => [
      format(new Date(ride.pickup_time), "d/M HH:mm"),
      ride.customer_name || (ride.customer_email?.startsWith("walk-in-") ? "Quick Booking" : ride.customer_email) || "-",
      `${ride.pickup_location.slice(0, 15)}... → ${ride.dropoff_location.slice(0, 15)}...`,
      ride.driver?.profile?.full_name || "-",
      formatCurrency(ride.price || 0),
      statusLabels[ride.status]?.label || ride.status,
    ]);

    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 15,
      head: [["Datum", "Klant", "Route", "Chauffeur", "Prijs", "Status"]],
      body: ridesData,
      theme: "striped",
      styles: { fontSize: 8 },
    });

    doc.save(`ritten-${format(new Date(), "yyyy-MM-dd")}.pdf`);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <CardTitle>Ritten</CardTitle>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={exportToPDF} disabled={!rides?.length}>
              <Download className="w-4 h-4 mr-2" />
              PDF
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {/* Filters */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
          <Select value={periodFilter} onValueChange={handlePeriodChange}>
            <SelectTrigger>
              <SelectValue placeholder="Periode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Alle ritten</SelectItem>
              <SelectItem value="today">Vandaag</SelectItem>

              <SelectItem value="this_week">Deze week</SelectItem>
              <SelectItem value="this_month">Deze maand</SelectItem>
              <SelectItem value="last_month">Vorige maand</SelectItem>
            </SelectContent>
          </Select>

          <Select 
            value={filters.vehicleId || "all"} 
            onValueChange={(v) => setFilters(f => ({ ...f, vehicleId: v === "all" ? undefined : v }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Wagen" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Alle wagens</SelectItem>
              {vehicles?.map((vehicle) => (
                <SelectItem key={vehicle.id} value={vehicle.id}>
                  <span className="flex items-center gap-2">
                    <Car className="w-3 h-3" />
                    {vehicle.license_plate} - {vehicle.brand} {vehicle.model}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select 
            value={filters.driverId || "all"} 
            onValueChange={(v) => setFilters(f => ({ ...f, driverId: v === "all" ? undefined : v }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Chauffeur" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Alle chauffeurs</SelectItem>
              {drivers?.map((driver) => (
                <SelectItem key={driver.id} value={driver.id}>
                  {driver.profile?.full_name || driver.profile?.email}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select 
            value={filters.status || "all"} 
            onValueChange={(v) => setFilters(f => ({ ...f, status: v === "all" ? undefined : v }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Alle statussen</SelectItem>
              <SelectItem value="pending">Wachtend</SelectItem>
              <SelectItem value="accepted">Geaccepteerd</SelectItem>
              <SelectItem value="in_progress">Onderweg</SelectItem>
              <SelectItem value="completed">Voltooid</SelectItem>
              <SelectItem value="cancelled">Geannuleerd</SelectItem>
            </SelectContent>
          </Select>

          <Select 
            value={filters.paymentMethod || "all"} 
            onValueChange={(v) => setFilters(f => ({ ...f, paymentMethod: v === "all" ? undefined : v }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Betaalmethode" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Alle methodes</SelectItem>
              <SelectItem value="stripe">Kaart</SelectItem>
              <SelectItem value="wallet">Wallet</SelectItem>
              <SelectItem value="cash">Cash</SelectItem>
              <SelectItem value="invoice">Factuur</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-muted/50 rounded-lg mb-6">
          <div>
            <p className="text-sm text-muted-foreground">Totaal ritten</p>
            <p className="text-xl font-bold">{stats.total}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Voltooid</p>
            <p className="text-xl font-bold">{stats.completed}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Totale omzet</p>
            <p className="text-xl font-bold text-primary">{formatCurrency(stats.totalRevenue)}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Gem. prijs</p>
            <p className="text-xl font-bold">{formatCurrency(stats.avgPrice)}</p>
          </div>
        </div>

        {/* Rides List */}
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
        ) : !rides?.length ? (
          <div className="text-center py-8 text-muted-foreground">
            Geen ritten gevonden
          </div>
        ) : (
          <div className="space-y-3">
            {rides.map((ride) => (
              <div
                key={ride.id}
                className="flex flex-col md:flex-row md:items-center gap-4 p-4 bg-secondary rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <div className="text-center min-w-[60px]">
                    <p className="text-lg font-bold text-primary">
                      {format(new Date(ride.pickup_time), "HH:mm")}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(ride.pickup_time), "d MMM")}
                    </p>
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">
                    {ride.customer_name || (ride.customer_email?.startsWith("walk-in-") ? "Quick Booking" : ride.customer_email) || "Gast"}
                  </p>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin className="w-3 h-3 text-green-500" />
                    <span className="truncate">{ride.pickup_location}</span>
                    <span>→</span>
                    <MapPin className="w-3 h-3 text-primary" />
                    <span className="truncate">{ride.dropoff_location}</span>
                  </div>
                </div>

                <div className="hidden lg:block min-w-[180px]">
                  <Select
                    value={ride.driver_id || "unassigned"}
                    onValueChange={(v) => handleDriverChange(ride.id, v)}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue placeholder="Chauffeur..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unassigned">Niet toegewezen</SelectItem>
                      {drivers?.map((d) => (
                        <SelectItem key={d.id} value={d.id}>
                          {d.profile?.full_name || d.profile?.email}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-3">
                  {isOldAppRide(ride) && (
                    <Badge variant="outline" className="border-destructive text-destructive" title={`Chauffeur: ${ride.driver?.profile?.full_name ?? "onbekend"}`}>
                      Oude app{ride.driver?.profile?.full_name ? ` · ${ride.driver.profile.full_name}` : ""}
                    </Badge>
                  )}
                  <Badge className={statusLabels[ride.status]?.className}>
                    {statusLabels[ride.status]?.label || ride.status}
                  </Badge>
                  <p className="font-bold min-w-[80px] text-right">
                    {formatCurrency(ride.price || 0)}
                  </p>
                  
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setEditingRide(ride)}>
                        <Pencil className="w-4 h-4 mr-2" />
                        Bewerken
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      {ride.status !== "cancelled" && ride.status !== "completed" && (
                        <DropdownMenuItem onClick={() => handleAction(ride, "cancel")}>
                          <XCircle className="w-4 h-4 mr-2" />
                          Annuleren
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem 
                        onClick={() => handleAction(ride, "delete")}
                        className="text-destructive focus:text-destructive"
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Verwijderen
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            ))}
          </div>
        )}

        <AlertDialog open={!!dialogAction} onOpenChange={() => { setDialogAction(null); setSelectedRide(null); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {dialogAction === "cancel" ? "Rit annuleren" : "Rit verwijderen"}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {dialogAction === "cancel" 
                  ? "Weet je zeker dat je deze rit wilt annuleren? De klant wordt hiervan op de hoogte gesteld."
                  : "Weet je zeker dat je deze rit permanent wilt verwijderen? Dit kan niet ongedaan worden gemaakt."
                }
                {selectedRide && (
                  <span className="block mt-2 font-medium text-foreground">
                    {format(new Date(selectedRide.pickup_time), "d MMMM yyyy 'om' HH:mm", { locale: nl })} - {selectedRide.customer_name || (selectedRide.customer_email?.startsWith("walk-in-") ? "Quick Booking" : selectedRide.customer_email) || "Gast"}
                  </span>
                )}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Terug</AlertDialogCancel>
              <AlertDialogAction 
                onClick={confirmAction}
                className={dialogAction === "delete" ? "bg-destructive hover:bg-destructive/90" : ""}
              >
                {dialogAction === "cancel" ? "Annuleren" : "Verwijderen"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <RideEditDialog
          ride={editingRide}
          open={!!editingRide}
          onOpenChange={(open) => !open && setEditingRide(null)}
        />
      </CardContent>
    </Card>
  );
};

export default RidesTable;
