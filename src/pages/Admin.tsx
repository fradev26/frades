import { useState } from "react";
import { 
  Car, Users, Calendar, Settings, TrendingUp, 
  Plus, Search, MoreVertical, ChevronLeft, ChevronRight,
  Euro, MapPin, Clock
} from "lucide-react";
import Header from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import StatsCard from "@/components/admin/StatsCard";

// Mock data
const mockVehicles = [
  { id: "1", plate: "TX-123-AB", name: "Mercedes E-Klasse", status: "active", driver: "Ahmed Hassan" },
  { id: "2", plate: "TX-456-CD", name: "BMW 5 Serie", status: "active", driver: "Pieter Smit" },
  { id: "3", plate: "TX-789-EF", name: "Audi A6", status: "maintenance", driver: null },
];

const mockDrivers = [
  { id: "1", name: "Ahmed Hassan", status: "online", rides: 156, rating: 4.9 },
  { id: "2", name: "Pieter Smit", status: "online", rides: 203, rating: 4.8 },
  { id: "3", name: "Jan de Boer", status: "offline", rides: 89, rating: 4.7 },
];

const calendarDays = ["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"];
const currentWeekDates = [3, 4, 5, 6, 7, 8, 9];

const mockCalendarRides = [
  { time: "09:00", vehicle: "TX-123-AB", pickup: "Amsterdam CS", dropoff: "Schiphol" },
  { time: "10:30", vehicle: "TX-456-CD", pickup: "Rotterdam", dropoff: "Den Haag" },
  { time: "14:00", vehicle: "TX-123-AB", pickup: "Schiphol", dropoff: "Utrecht" },
  { time: "16:00", vehicle: "TX-789-EF", pickup: "Amersfoort", dropoff: "Amsterdam" },
];

const Admin = () => {
  const [selectedDate, setSelectedDate] = useState(5);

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
            <div className="flex gap-3">
              <Button variant="taxi-outline">
                <Settings className="w-4 h-4" />
                Instellingen
              </Button>
              <Button variant="taxi">
                <Plus className="w-4 h-4" />
                Nieuwe Rit
              </Button>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatsCard 
              icon={Euro} 
              label="Omzet Vandaag" 
              value="€1,234" 
              change="+12% vs gisteren"
              changeType="positive"
            />
            <StatsCard 
              icon={Car} 
              label="Actieve Ritten" 
              value="8"
            />
            <StatsCard 
              icon={Users} 
              label="Online Chauffeurs" 
              value="5/6"
            />
            <StatsCard 
              icon={TrendingUp} 
              label="Bezettingsgraad" 
              value="87%"
              change="+5% deze week"
              changeType="positive"
            />
          </div>

          {/* Main Content Tabs */}
          <Tabs defaultValue="calendar" className="w-full">
            <TabsList className="mb-6 bg-secondary/50">
              <TabsTrigger value="calendar" className="gap-2">
                <Calendar className="w-4 h-4" />
                Kalender
              </TabsTrigger>
              <TabsTrigger value="vehicles" className="gap-2">
                <Car className="w-4 h-4" />
                Wagens
              </TabsTrigger>
              <TabsTrigger value="drivers" className="gap-2">
                <Users className="w-4 h-4" />
                Chauffeurs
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
                    <CardTitle>Rittenplanning - Februari 2024</CardTitle>
                    <div className="flex items-center gap-2">
                      <Button variant="ghost" size="icon">
                        <ChevronLeft className="w-4 h-4" />
                      </Button>
                      <span className="text-sm text-muted-foreground">Week 6</span>
                      <Button variant="ghost" size="icon">
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {/* Week Days */}
                  <div className="grid grid-cols-7 gap-2 mb-4">
                    {calendarDays.map((day, i) => (
                      <button
                        key={day}
                        onClick={() => setSelectedDate(currentWeekDates[i])}
                        className={`p-3 rounded-lg text-center transition-all ${
                          selectedDate === currentWeekDates[i]
                            ? "bg-primary text-primary-foreground shadow-[0_0_20px_hsl(var(--primary)/0.4)]"
                            : "bg-secondary/50 hover:bg-secondary"
                        }`}
                      >
                        <p className="text-xs text-inherit opacity-70">{day}</p>
                        <p className="text-lg font-bold">{currentWeekDates[i]}</p>
                      </button>
                    ))}
                  </div>

                  {/* Rides List */}
                  <div className="space-y-3">
                    {mockCalendarRides.map((ride, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-4 p-4 bg-secondary/30 rounded-lg hover:bg-secondary/50 transition-colors"
                      >
                        <div className="w-16 text-center">
                          <p className="text-lg font-bold text-primary">{ride.time}</p>
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="outline">{ride.vehicle}</Badge>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <MapPin className="w-3 h-3 text-success" />
                            <span className="text-muted-foreground">{ride.pickup}</span>
                            <span className="text-muted-foreground">→</span>
                            <MapPin className="w-3 h-3 text-primary" />
                            <span className="text-muted-foreground">{ride.dropoff}</span>
                          </div>
                        </div>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Vehicles Tab */}
            <TabsContent value="vehicles">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Wagenpark</CardTitle>
                    <Button variant="taxi" size="sm">
                      <Plus className="w-4 h-4" />
                      Wagen Toevoegen
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="mb-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input placeholder="Zoek op kenteken of model..." className="pl-10" />
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    {mockVehicles.map(vehicle => (
                      <div
                        key={vehicle.id}
                        className="flex items-center gap-4 p-4 bg-secondary/30 rounded-lg"
                      >
                        <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                          <Car className="w-6 h-6 text-primary" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-foreground">{vehicle.name}</p>
                          <p className="text-sm text-muted-foreground">{vehicle.plate}</p>
                        </div>
                        <div className="text-right">
                          <Badge className={
                            vehicle.status === "active" 
                              ? "bg-success/20 text-success border-success/30" 
                              : "bg-yellow-500/20 text-yellow-400 border-yellow-500/30"
                          }>
                            {vehicle.status === "active" ? "Actief" : "Onderhoud"}
                          </Badge>
                          <p className="text-xs text-muted-foreground mt-1">
                            {vehicle.driver || "Geen chauffeur"}
                          </p>
                        </div>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Drivers Tab */}
            <TabsContent value="drivers">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Chauffeurs</CardTitle>
                    <Button variant="taxi" size="sm">
                      <Plus className="w-4 h-4" />
                      Chauffeur Toevoegen
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {mockDrivers.map(driver => (
                      <div
                        key={driver.id}
                        className="flex items-center gap-4 p-4 bg-secondary/30 rounded-lg"
                      >
                        <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center">
                          <Users className="w-6 h-6 text-muted-foreground" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-foreground">{driver.name}</p>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <span>{driver.rides} ritten</span>
                            <span>•</span>
                            <span>★ {driver.rating}</span>
                          </div>
                        </div>
                        <Badge className={
                          driver.status === "online"
                            ? "bg-success/20 text-success border-success/30"
                            : "bg-muted text-muted-foreground border-muted"
                        }>
                          {driver.status === "online" ? "Online" : "Offline"}
                        </Badge>
                        <Button variant="ghost" size="icon">
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Pricing Tab */}
            <TabsContent value="pricing">
              <Card>
                <CardHeader>
                  <CardTitle>Prijsconfiguratie</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h3 className="font-medium text-foreground">Basistarieven</h3>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg">
                          <span className="text-muted-foreground">Startprijs</span>
                          <div className="flex items-center gap-2">
                            <Input type="number" defaultValue="3.50" className="w-24 text-right" />
                            <span className="text-muted-foreground">€</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg">
                          <span className="text-muted-foreground">Prijs per km</span>
                          <div className="flex items-center gap-2">
                            <Input type="number" defaultValue="2.20" className="w-24 text-right" />
                            <span className="text-muted-foreground">€</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg">
                          <span className="text-muted-foreground">Prijs per minuut</span>
                          <div className="flex items-center gap-2">
                            <Input type="number" defaultValue="0.40" className="w-24 text-right" />
                            <span className="text-muted-foreground">€</span>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <h3 className="font-medium text-foreground">Toeslagen</h3>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg">
                          <span className="text-muted-foreground">Nachttarief (22:00-06:00)</span>
                          <div className="flex items-center gap-2">
                            <Input type="number" defaultValue="25" className="w-24 text-right" />
                            <span className="text-muted-foreground">%</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg">
                          <span className="text-muted-foreground">Weekend toeslag</span>
                          <div className="flex items-center gap-2">
                            <Input type="number" defaultValue="15" className="w-24 text-right" />
                            <span className="text-muted-foreground">%</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg">
                          <span className="text-muted-foreground">Luchthaven toeslag</span>
                          <div className="flex items-center gap-2">
                            <Input type="number" defaultValue="5.00" className="w-24 text-right" />
                            <span className="text-muted-foreground">€</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex justify-end gap-3 mt-6 pt-6 border-t border-border/50">
                    <Button variant="outline">Annuleren</Button>
                    <Button variant="taxi">Opslaan</Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
};

export default Admin;
