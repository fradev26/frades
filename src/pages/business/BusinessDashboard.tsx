import { BusinessLayout } from "@/components/business/BusinessLayout";
import { useBusinessRides } from "@/hooks/useBusinessRides";
import { useBusinessInvoices } from "@/hooks/useBusinessInvoices";
import { useAuth } from "@/hooks/useAuth";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, CalendarCheck, FileText, Headphones, MapPin, Clock, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { enUS, nl, fr, de } from "date-fns/locale";
import type { Locale } from "date-fns";

const dateFnsLocales: Record<string, Locale> = { en: enUS, nl, fr, de };

export default function BusinessDashboard() {
  const { upcoming, inProgress, rides } = useBusinessRides();
  const { isBusinessRider } = useAuth();
  const { currentPeriod: currentMonth } = useBusinessInvoices();
  const { t, i18n } = useTranslation('business');
  const locale = dateFnsLocales[i18n.language] || enUS;

  const recentRides = rides.slice(0, 5);

  return (
    <BusinessLayout>
      <div className="space-y-8">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{t('dashboard.title')}</h1>
            <p className="text-muted-foreground mt-1">{t('dashboard.tagline')}</p>
          </div>
          <Button asChild size="lg" className="text-base px-6">
            <Link to="/business/book">
              <Plus className="h-5 w-5 mr-2" />
              {t('dashboard.newRide')}
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{t('dashboard.upcomingRides')}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{upcoming.length + inProgress.length}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {inProgress.length > 0 ? t('dashboard.onTheWay', { count: inProgress.length }) : t('dashboard.noActiveRides')}
              </p>
            </CardContent>
          </Card>
          {!isBusinessRider && (
            <>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">{t('dashboard.currentMonth')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">€{currentMonth.total.toFixed(0)}</p>
                  <p className="text-xs text-muted-foreground mt-1">{currentMonth.count} {t('dashboard.rides')}</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">{t('dashboard.invoiceStatus')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">{t('dashboard.invoicedEndOfMonth')}</p>
                  <p className="text-xs text-primary mt-1">{t('dashboard.monthlyBusinessInvoicing')}</p>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="hover:border-primary/30 transition-colors cursor-pointer">
            <Link to="/business/bookings">
              <CardContent className="flex items-center gap-4 p-6">
                <CalendarCheck className="h-8 w-8 text-primary" />
                <div>
                  <p className="font-semibold">{t('dashboard.myBookings')}</p>
                  <p className="text-sm text-muted-foreground">{t('dashboard.viewManageRides')}</p>
                </div>
              </CardContent>
            </Link>
          </Card>
          {!isBusinessRider && (
            <>
              <Card className="hover:border-primary/30 transition-colors cursor-pointer">
                <Link to="/business/invoices">
                  <CardContent className="flex items-center gap-4 p-6">
                    <FileText className="h-8 w-8 text-primary" />
                    <div>
                      <p className="font-semibold">{t('dashboard.invoicing')}</p>
                      <p className="text-sm text-muted-foreground">{t('dashboard.overviewDownloads')}</p>
                    </div>
                  </CardContent>
                </Link>
              </Card>
              <Card className="hover:border-primary/30 transition-colors cursor-pointer">
                <Link to="/business/team">
                  <CardContent className="flex items-center gap-4 p-6">
                    <Users className="h-8 w-8 text-primary" />
                    <div>
                      <p className="font-semibold">{t('team.title')}</p>
                      <p className="text-sm text-muted-foreground">{t('team.subtitle')}</p>
                    </div>
                  </CardContent>
                </Link>
              </Card>
            </>
          )}
          <Card className="hover:border-primary/30 transition-colors cursor-pointer">
            <Link to="/business/support">
              <CardContent className="flex items-center gap-4 p-6">
                <Headphones className="h-8 w-8 text-primary" />
                <div>
                  <p className="font-semibold">{t('dashboard.support247')}</p>
                  <p className="text-sm text-muted-foreground">{t('dashboard.personalSupport')}</p>
                </div>
              </CardContent>
            </Link>
          </Card>
        </div>

        {recentRides.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">{t('dashboard.recentRides')}</h2>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/business/bookings">{t('dashboard.allBookings')}</Link>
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
                          {format(new Date(ride.pickup_time), "d MMM HH:mm", { locale })}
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
                        <Badge variant="outline" className="text-xs">{t(`rideTypes.${ride.ride_type}`, ride.ride_type)}</Badge>
                        <span className="text-sm font-medium">{t(`status.${ride.status}`, ride.status)}</span>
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
