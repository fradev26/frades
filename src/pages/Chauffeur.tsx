import { useState } from "react";
import { Car, User, LogOut, Clock, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import RideCard, { Ride } from "@/components/rides/RideCard";

const mockRides: Ride[] = [
  {
    id: "1",
    customer: "Jan de Vries",
    pickup: "Amsterdam Centraal",
    dropoff: "Schiphol Airport",
    pickupTime: "14:30",
    status: "pending",
    price: 45.00,
    silentRide: true,
    customerPreferences: {
      driverCommunication: "quiet",
      musicGenres: ["Jazz", "Classical"],
      silentRide: true,
    },
  },
  {
    id: "2",
    customer: "Maria Jansen",
    pickup: "Rotterdam Blaak",
    dropoff: "Erasmus MC",
    pickupTime: "15:00",
    status: "accepted",
    price: 18.50,
    customerPreferences: {
      driverCommunication: "talkative",
      musicGenres: ["Pop", "Hip Hop"],
      silentRide: false,
    },
  },
  {
    id: "3",
    customer: "Peter Bakker",
    pickup: "Utrecht CS",
    dropoff: "Jaarbeurs",
    pickupTime: "15:30",
    status: "in_progress",
    price: 12.00,
    customerPreferences: {
      driverCommunication: null,
      musicGenres: ["Rock"],
      silentRide: false,
    },
  },
  {
    id: "4",
    customer: "Emma de Wit",
    pickup: "Den Haag HS",
    dropoff: "Vredespaleis",
    pickupTime: "12:00",
    status: "completed",
    price: 22.00,
  },
];

const Chauffeur = () => {
  const [rides, setRides] = useState(mockRides);

  const handleAccept = (id: string) => {
    setRides(rides.map(r => r.id === id ? { ...r, status: "accepted" as const } : r));
  };

  const handleStart = (id: string) => {
    setRides(rides.map(r => r.id === id ? { ...r, status: "in_progress" as const } : r));
  };

  const handleComplete = (id: string) => {
    setRides(rides.map(r => r.id === id ? { ...r, status: "completed" as const } : r));
  };

  const handleNavigate = (address: string) => {
    window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`, "_blank");
  };

  const pendingRides = rides.filter(r => r.status === "pending" || r.status === "accepted");
  const activeRide = rides.find(r => r.status === "in_progress");
  const completedRides = rides.filter(r => r.status === "completed");
  const todayEarnings = completedRides.reduce((sum, r) => sum + r.price, 0);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-background border-b border-border sticky top-0 z-50">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
                <Car className="w-5 h-5 text-primary-foreground" />
              </div>
              <div>
                <p className="font-bold text-foreground">TaxiFlow</p>
                <p className="text-xs text-muted-foreground">Chauffeur</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-medium text-foreground">Ahmed Hassan</p>
                <p className="text-xs text-muted-foreground">Wagen: TX-123-AB</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
                <User className="w-5 h-5 text-muted-foreground" />
              </div>
              <Button variant="ghost" size="icon">
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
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
              <p className="text-2xl font-bold text-success">Online</p>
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
                ride={activeRide}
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
            {pendingRides.length === 0 ? (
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
                  ride={ride}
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
                <RideCard key={ride.id} ride={ride} showActions={false} />
              ))
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Chauffeur;
