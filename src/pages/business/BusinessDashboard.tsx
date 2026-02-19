import { BusinessLayout } from "@/components/business/BusinessLayout";
import { useBusinessRides } from "@/hooks/useBusinessRides";
import { useCorporatePremium } from "@/hooks/useCorporatePremium";
import { useBusinessInvoices } from "@/hooks/useBusinessInvoices";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Plus, CalendarCheck, FileText, Crown, Headphones, MapPin, Clock } from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { nl } from "date-fns/locale";

const rideTypeLabels: Record<string, string> = {
  standard: "Stadsrit",
  airport: "Luchthaven",
  executive_half: "Executive Halve Dag",
  executive_full: "Executive Volledige Dag",
};

const statusLabels: Record<string, string> = {
  pending: "In afwachting",
  accepted: "Bevestigd",
  in_progress: "Onderweg",
  completed: "Afgerond",
  cancelled: "Geannuleerd",
};

export default function BusinessDashboard() {
  const { upcoming, inProgress, rides } = useBusinessRides();
  const { isPremium, monthlyRideCount } = useCorporatePremium();
  const { currentMonth } = useBusinessInvoices();

  const recentRides = rides.slice(0, 5);
  const premiumProgress = Math.min((monthlyRideCount / 8) * 100, 100);

  return (
    <BusinessLayout>
      <div className="space-y-8">
        {/* Welcome */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Welkom terug</h1>
            <p className="text-muted-foreground mt-1">
              {isPremium ? (
                <span className="flex items-center gap-2">
                  <Crown className="h-4 w-4 text-primary" />
                  U geniet van Corporate Premium voordelen.
                </span>
              ) : (
                "Gegarandeerde beschikbaarheid • Geen surge pricing • 24/7 bereikbaar"
              )}
            </p>
          </div>
          <Button asChild size="lg" className="text-base px-6">
            <Link to="/business/book">
              <Plus className="h-5 w-5 mr-2" />
              Nieuwe Rit
            </Link>
          </Button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Aankomende ritten</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{upcoming.length + inProgress.length}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {inProgress.length > 0 ? `${inProgress.length} onderweg` : "Geen actieve ritten"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Lopende maand</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">€{currentMonth.total.toFixed(0)}</p>
              <p className="text-xs text-muted-foreground mt-1">{currentMonth.count} ritten</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Facturatiestatus</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">Gefactureerd eind maand</p>
              <p className="text-xs text-primary mt-1">Maandelijkse zakelijke facturatie</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
                <Crown className="h-3.5 w-3.5" />
                Corporate Premium
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-1">
                <p className="text-3xl font-bold">{monthlyRideCount}</p>
                <p className="text-sm text-muted-foreground">/ 8 ritten</p>
              </div>
              <Progress value={premiumProgress} className="h-2 mt-2" />
              <p className="text-xs mt-1.5">
                {isPremium ? (
                  <span className="text-primary">Premium actief – -5% luchthaven</span>
                ) : (
                  <span className="text-muted-foreground">Nog {8 - monthlyRideCount} ritten voor Premium</span>
                )}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="hover:border-primary/30 transition-colors cursor-pointer">
            <Link to="/business/bookings">
              <CardContent className="flex items-center gap-4 p-6">
                <CalendarCheck className="h-8 w-8 text-primary" />
                <div>
                  <p className="font-semibold">Mijn Boekingen</p>
                  <p className="text-sm text-muted-foreground">Bekijk en beheer uw ritten</p>
                </div>
              </CardContent>
            </Link>
          </Card>
          <Card className="hover:border-primary/30 transition-colors cursor-pointer">
            <Link to="/business/invoices">
              <CardContent className="flex items-center gap-4 p-6">
                <FileText className="h-8 w-8 text-primary" />
                <div>
                  <p className="font-semibold">Facturatie</p>
                  <p className="text-sm text-muted-foreground">Overzicht en PDF downloads</p>
                </div>
              </CardContent>
            </Link>
          </Card>
          <Card className="hover:border-primary/30 transition-colors cursor-pointer">
            <Link to="/business/support">
              <CardContent className="flex items-center gap-4 p-6">
                <Headphones className="h-8 w-8 text-primary" />
                <div>
                  <p className="font-semibold">24/7 Support</p>
                  <p className="text-sm text-muted-foreground">Persoonlijke ondersteuning</p>
                </div>
              </CardContent>
            </Link>
          </Card>
        </div>

        {/* Recent Rides */}
        {recentRides.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Recente ritten</h2>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/business/bookings">Alle boekingen →</Link>
              </Button>
            </div>
            <Card>
              <CardContent className="p-0">
                <div className="divide-y divide-border">
                  {recentRides.map(ride => (
                    <div key={ride.id} className="flex items-center justify-between px-5 py-4 gap-4">
                      <div className="flex items-center gap-4 min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground shrink-0">
                          <Clock className="h-3.5 w-3.5" />
                          {format(new Date(ride.pickup_time), "d MMM HH:mm", { locale: nl })}
                        </div>
                        <div className="flex items-center gap-2 text-sm min-w-0">
                          <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          <span className="truncate">{ride.pickup_location}</span>
                          {ride.dropoff_location && (
                            <>
                              <span className="text-muted-foreground shrink-0">→</span>
                              <span className="truncate">{ride.dropoff_location}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <Badge variant="outline" className="text-xs">{rideTypeLabels[ride.ride_type] || ride.ride_type}</Badge>
                        <span className="text-sm font-medium">{statusLabels[ride.status] || ride.status}</span>
                        {ride.price && <span className="text-sm font-semibold">€{ride.price}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </BusinessLayout>
  );
}
