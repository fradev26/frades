import { BusinessLayout } from "@/components/business/BusinessLayout";
import { useBusinessRides } from "@/hooks/useBusinessRides";
import { useCorporatePremium } from "@/hooks/useCorporatePremium";
import { useBusinessInvoices } from "@/hooks/useBusinessInvoices";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, CalendarCheck, FileText, Crown } from "lucide-react";
import { Link } from "react-router-dom";

export default function BusinessDashboard() {
  const { upcoming, inProgress } = useBusinessRides();
  const { isPremium } = useCorporatePremium();
  const { currentMonth } = useBusinessInvoices();

  return (
    <BusinessLayout>
      <div className="space-y-8 max-w-5xl">
        {/* Welcome */}
        <div className="flex items-center justify-between">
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Aankomende ritten</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{upcoming.length + inProgress.length}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Lopende maand</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">€{currentMonth.total.toFixed(0)}</p>
              <p className="text-xs text-muted-foreground">{currentMonth.count} ritten</p>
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
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
        </div>
      </div>
    </BusinessLayout>
  );
}
