import { User, LogOut, Clock, CheckCircle, Car, AlertTriangle, Loader2, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import RideCard from "@/components/rides/RideCard";
import fradesLogo from "@/assets/frades-logo.png";
import { useCurrentDriver } from "@/hooks/useCurrentDriver";
import { useDriverRides, useUpdateRideStatus, DriverRide } from "@/hooks/useDriverRides";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate, Link } from "react-router-dom";
import { format } from "date-fns";

const Chauffeur = () => {
  const navigate = useNavigate();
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
    } : undefined,
  });

  const isLoading = isLoadingDriver || isLoadingRides;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Laden...</p>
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
            <AlertTriangle className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Geen chauffeur account</h2>
            <p className="text-muted-foreground mb-4">
              Je bent niet geregistreerd als chauffeur. Neem contact op met de administrator.
            </p>
            <Button onClick={handleSignOut}>Uitloggen</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Check if driver has a vehicle assigned
  const hasVehicle = !!currentDriver.vehicle_id && !!currentDriver.vehicle;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-background border-b border-border sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <img src={fradesLogo} alt="FRADES" className="h-10" />
              <div>
                <p className="text-xs text-muted-foreground">Chauffeur Portal</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-foreground">
                  {currentDriver.profile?.full_name || currentDriver.profile?.email}
                </p>
                {hasVehicle ? (
                  <p className="text-xs text-muted-foreground">
                    Wagen: {currentDriver.vehicle?.license_plate}
                  </p>
                ) : (
                  <p className="text-xs text-yellow-500">Geen wagen toegewezen</p>
                )}
              </div>
              <Link to="/chauffeur/availability">
                <Button variant="outline" size="icon" title="Mijn Beschikbaarheid">
                  <Calendar className="w-5 h-5" />
                </Button>
              </Link>
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                <User className="w-5 h-5 text-muted-foreground" />
              </div>
              <Button variant="ghost" size="icon" onClick={handleSignOut}>
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        {/* No vehicle warning */}
        {!hasVehicle && (
          <Alert className="mb-6 border-yellow-200 bg-yellow-50">
            <Car className="h-4 w-4 text-yellow-600" />
            <AlertDescription className="text-yellow-800">
              Je hebt nog geen wagen toegewezen gekregen. Neem contact op met de administrator om ritten te kunnen ontvangen.
            </AlertDescription>
          </Alert>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-primary">€{todayEarnings.toFixed(2)}</p>
              <p className="text-xs text-muted-foreground">Vandaag verdiend</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-foreground">{completedRides.length}</p>
              <p className="text-xs text-muted-foreground">Ritten voltooid</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-foreground">{pendingRides.length}</p>
              <p className="text-xs text-muted-foreground">Wachtend</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className={`text-2xl font-bold ${
                currentDriver.status === "online" ? "text-green-500" : 
                currentDriver.status === "on_ride" ? "text-blue-500" : "text-muted-foreground"
              }`}>
                {currentDriver.status === "online" ? "Online" : 
                 currentDriver.status === "on_ride" ? "Onderweg" : 
                 currentDriver.status === "break" ? "Pauze" : "Offline"}
              </p>
              <p className="text-xs text-muted-foreground">Status</p>
            </CardContent>
          </Card>
        </div>

        {/* Active Ride Banner */}
        {activeRide && (
          <Card className="mb-6 border-primary bg-primary/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-primary animate-pulse" />
                Actieve Rit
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
              Komende Ritten
            </TabsTrigger>
            <TabsTrigger value="completed" className="flex-1 gap-2">
              <CheckCircle className="w-4 h-4" />
              Voltooid
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming" className="space-y-4">
            {!hasVehicle ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <Car className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">
                    Geen wagen toegewezen. Je kunt pas ritten ontvangen wanneer een wagen aan je is gekoppeld.
                  </p>
                </CardContent>
              </Card>
            ) : pendingRides.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">Geen ritten gepland</p>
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

          <TabsContent value="completed" className="space-y-4">
            {completedRides.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <CheckCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">Nog geen ritten voltooid vandaag</p>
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
