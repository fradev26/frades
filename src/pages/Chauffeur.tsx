import { LogOut, Clock, CheckCircle, Car, AlertTriangle, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import RideCard from "@/components/rides/RideCard";
import { DriverStatusToggle } from "@/components/driver/DriverStatusToggle";
import { DriverLocationTracker } from "@/components/driver/DriverLocationTracker";
import { DailyReceiptUpload } from "@/components/driver/DailyReceiptUpload";
import fradesLogo from "@/assets/frades-logo.png";
import { useCurrentDriver } from "@/hooks/useCurrentDriver";
import { useDriverRides, useUpdateRideStatus, DriverRide } from "@/hooks/useDriverRides";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";

const Chauffeur = () => {
  const navigate = useNavigate();
  const { t } = useTranslation("driver");
  const { signOut } = useAuth();
  const { data: currentDriver, isLoading: isLoadingDriver } = useCurrentDriver();
  const { 
    pendingRides, 
    activeRide, 
    completedRides, 
    todayEarnings, 
    isLoading: isLoadingRides 
  } = useDriverRides();
  const updateRideStatus = useUpdateRideStatus();

  const handleAccept = (id: string) => {
    updateRideStatus.mutate({ rideId: id, status: "accepted" });
  };

  const handleStart = (id: string) => {
    updateRideStatus.mutate({ rideId: id, status: "in_progress" });
  };

  const handleComplete = (id: string) => {
    updateRideStatus.mutate({ rideId: id, status: "completed" });
  };

  const handleNavigate = (address: string) => {
    window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`, "_blank");
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/auth");
  };

  // Transform DriverRide to the format RideCard expects
  const transformRide = (ride: DriverRide) => ({
    id: ride.id,
    customer: ride.customer_name || ride.customer_email || "Klant",
    pickup: ride.pickup_location,
    dropoff: ride.dropoff_location,
    pickupTime: format(new Date(ride.pickup_time), "HH:mm"),
    status: ride.status,
    price: ride.price || 0,
    silentRide: ride.silent_ride || false,
    customerPreferences: ride.customer_preferences ? {
      driverCommunication: (ride.customer_preferences.driver_communication as "talkative" | "quiet" | null),
      musicGenres: ride.customer_preferences.music_genres || [],
      silentRide: ride.customer_preferences.silent_ride || false,
      playlistLinks: (ride.customer_preferences.playlist_links || []).map((p, i) => ({
        ...p,
        platform: p.platform as "spotify",
        id: `playlist-${i}`,
      })),
    } : undefined,
    // Waiting time tracking
    actualWaitingMinutes: ride.actual_waiting_minutes || 0,
    waitingStartedAt: ride.waiting_started_at,
    waitingCost: ride.waiting_cost || 0,
  });

  const isLoading = isLoadingDriver || isLoadingRides;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">{t("dashboard.loading")}</p>
        </div>
      </div>
    );
  }

  // Check if user is a driver
  if (!currentDriver) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-6 text-center">
            <AlertTriangle className="w-12 h-12 text-warning mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">{t("dashboard.noDriverAccount")}</h2>
            <p className="text-muted-foreground mb-4">
              {t("dashboard.contactAdmin")}
            </p>
            <Button onClick={handleSignOut}>{t("actions.signOut")}</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Check if driver has a vehicle assigned
  const hasVehicle = !!currentDriver.vehicle_id && !!currentDriver.vehicle;

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header - Simplified */}
      <header className="bg-background border-b border-border sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-3">
              <img src={fradesLogo} alt="FRADES" className="h-8" />
            </div>
            
            <div className="flex items-center gap-2">
              {hasVehicle && (
                <span className="text-xs text-muted-foreground hidden sm:block">
                  {currentDriver.vehicle?.license_plate}
                </span>
              )}
              <Button variant="ghost" size="icon" onClick={handleSignOut}>
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-4 space-y-4">
        {/* Status Toggle, GPS Tracker & Daily Receipt Upload */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <DriverStatusToggle 
            currentStatus={currentDriver.status} 
            disabled={!hasVehicle}
          />
          
          {hasVehicle && (
            <DriverLocationTracker driverId={currentDriver.id} />
          )}

          <DailyReceiptUpload driverId={currentDriver.id} />
        </div>

        {/* No vehicle warning */}
        {!hasVehicle && (
          <Alert className="border-warning/50 bg-warning/10">
            <Car className="h-4 w-4 text-warning" />
            <AlertDescription className="text-warning">
              {t("dashboard.vehicleRequired")}
            </AlertDescription>
          </Alert>
        )}

        {/* Stats - Compact Grid */}
        <div className="grid grid-cols-3 gap-2">
          <Card>
            <CardContent className="p-3 text-center">
              <p className="text-lg font-bold text-primary">€{todayEarnings.toFixed(0)}</p>
              <p className="text-[10px] text-muted-foreground">{t("dashboard.todayEarnings")}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 text-center">
              <p className="text-lg font-bold text-foreground">{completedRides.length}</p>
              <p className="text-[10px] text-muted-foreground">{t("dashboard.completedRides")}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 text-center">
              <p className="text-lg font-bold text-foreground">{pendingRides.length}</p>
              <p className="text-[10px] text-muted-foreground">{t("dashboard.pendingRides")}</p>
            </CardContent>
          </Card>
        </div>

        {/* Active Ride Banner */}
        {activeRide && (
          <Card className="border-primary bg-primary/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-primary animate-pulse" />
                {t("dashboard.activeRide")}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <RideCard
                ride={transformRide(activeRide)}
                onComplete={handleComplete}
                onNavigate={handleNavigate}
              />
            </CardContent>
          </Card>
        )}

        {/* Tabs */}
        <Tabs defaultValue="upcoming" className="w-full">
          <TabsList className="w-full mb-4 bg-secondary">
            <TabsTrigger value="upcoming" className="flex-1 gap-2">
              <Clock className="w-4 h-4" />
              <span className="hidden xs:inline">{t("dashboard.upcomingRides")}</span>
              <span className="xs:hidden">{pendingRides.length}</span>
            </TabsTrigger>
            <TabsTrigger value="completed" className="flex-1 gap-2">
              <CheckCircle className="w-4 h-4" />
              <span className="hidden xs:inline">{t("dashboard.completed")}</span>
              <span className="xs:hidden">{completedRides.length}</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming" className="space-y-3">
            {!hasVehicle ? (
              <Card>
                <CardContent className="p-6 text-center">
                  <Car className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">
                    {t("dashboard.noVehicleRides")}
                  </p>
                </CardContent>
              </Card>
            ) : pendingRides.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center">
                  <Clock className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">{t("dashboard.noRidesPlanned")}</p>
                </CardContent>
              </Card>
            ) : (
              pendingRides.map(ride => (
                <RideCard
                  key={ride.id}
                  ride={transformRide(ride)}
                  onAccept={handleAccept}
                  onStart={handleStart}
                  onNavigate={handleNavigate}
                />
              ))
            )}
          </TabsContent>

          <TabsContent value="completed" className="space-y-3">
            {completedRides.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center">
                  <CheckCircle className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">{t("dashboard.noRidesCompletedToday")}</p>
                </CardContent>
              </Card>
            ) : (
              completedRides.map(ride => (
                <RideCard key={ride.id} ride={transformRide(ride)} showActions={false} />
              ))
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Chauffeur;
