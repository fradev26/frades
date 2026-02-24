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
      <div className="space-y-6 md:space-y-8">
        {/* Title + CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">{t('dashboard.title')}</h1>
            <p className="text-muted-foreground mt-1 text-sm md:text-base">{t('dashboard.tagline')}</p>
          </div>
          <Button asChild size="lg" className="text-base px-6 w-full sm:w-auto">
            <Link to="/business/book">
              <Plus className="h-5 w-5 mr-2" />
              {t('dashboard.newRide')}
            </Link>
          </Button>
        </div>

        {/* KPI Cards - horizontal scroll on mobile */}
        <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-2 md:pb-0 md:grid md:grid-cols-3 md:overflow-visible -mx-4 px-4 md:mx-0 md:px-0">
          <Card className="min-w-[200px] snap-start shrink-0 md:min-w-0 md:shrink">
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
              <Card className="min-w-[200px] snap-start shrink-0 md:min-w-0 md:shrink">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">{t('dashboard.currentMonth')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">€{currentMonth.total.toFixed(0)}</p>
                  <p className="text-xs text-muted-foreground mt-1">{currentMonth.count} {t('dashboard.rides')}</p>
                </CardContent>
              </Card>
              <Card className="min-w-[200px] snap-start shrink-0 md:min-w-0 md:shrink">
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

        {/* Quick links - 2 cols mobile, 3 cols desktop */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
          <Card className="hover:border-primary/30 transition-colors cursor-pointer">
            <Link to="/business/bookings">
              <CardContent className="flex items-center gap-3 p-4 md:p-6">
                <CalendarCheck className="h-6 w-6 md:h-8 md:w-8 text-primary shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold text-sm md:text-base">{t('dashboard.myBookings')}</p>
                  <p className="text-xs md:text-sm text-muted-foreground hidden sm:block">{t('dashboard.viewManageRides')}</p>
                </div>
              </CardContent>
            </Link>
          </Card>
          {!isBusinessRider && (
            <>
              <Card className="hover:border-primary/30 transition-colors cursor-pointer">
                <Link to="/business/invoices">
                  <CardContent className="flex items-center gap-3 p-4 md:p-6">
                    <FileText className="h-6 w-6 md:h-8 md:w-8 text-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold text-sm md:text-base">{t('dashboard.invoicing')}</p>
                      <p className="text-xs md:text-sm text-muted-foreground hidden sm:block">{t('dashboard.overviewDownloads')}</p>
                    </div>
                  </CardContent>
                </Link>
              </Card>
              <Card className="hover:border-primary/30 transition-colors cursor-pointer">
                <Link to="/business/team">
                  <CardContent className="flex items-center gap-3 p-4 md:p-6">
                    <Users className="h-6 w-6 md:h-8 md:w-8 text-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold text-sm md:text-base">{t('team.title')}</p>
                      <p className="text-xs md:text-sm text-muted-foreground hidden sm:block">{t('team.subtitle')}</p>
                    </div>
                  </CardContent>
                </Link>
              </Card>
            </>
          )}
          <Card className="hover:border-primary/30 transition-colors cursor-pointer">
            <Link to="/business/support">
              <CardContent className="flex items-center gap-3 p-4 md:p-6">
                <Headphones className="h-6 w-6 md:h-8 md:w-8 text-primary shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold text-sm md:text-base">{t('dashboard.support247')}</p>
                  <p className="text-xs md:text-sm text-muted-foreground hidden sm:block">{t('dashboard.personalSupport')}</p>
                </div>
              </CardContent>
            </Link>
          </Card>
        </div>

        {/* Recent rides - stacked on mobile */}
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
                    <div key={ride.id} className="px-4 py-3 md:px-5 md:py-4">
                      {/* Desktop layout */}
                      <div className="hidden md:flex items-center justify-between gap-4">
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
                      {/* Mobile stacked layout */}
                      <div className="md:hidden space-y-1.5">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {format(new Date(ride.pickup_time), "d MMM HH:mm", { locale })}
                        </div>
                        <div className="flex items-center gap-1.5 text-sm min-w-0">
                          <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          <span className="truncate">{ride.pickup_location}</span>
                          {ride.dropoff_location && (
                            <>
                              <span className="text-muted-foreground shrink-0">→</span>
                              <span className="truncate">{ride.dropoff_location}</span>
                            </>
                          )}
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">{t(`rideTypes.${ride.ride_type}`, ride.ride_type)}</Badge>
                            <span className="text-xs font-medium text-muted-foreground">{t(`status.${ride.status}`, ride.status)}</span>
                          </div>
                          {ride.price && <span className="text-sm font-semibold">€{ride.price}</span>}
                        </div>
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
