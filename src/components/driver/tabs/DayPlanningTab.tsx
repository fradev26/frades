import { useEffect, useRef, useState } from "react";
import { Clock, CheckCircle, Car, CalendarDays, ChevronRight, AlertTriangle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WeekPreviewChart } from "@/components/driver/WeekPreviewChart";
import RideCard from "@/components/rides/RideCard";
import { DriverStatusToggle } from "@/components/driver/DriverStatusToggle";
import { DriverLocationTracker } from "@/components/driver/DriverLocationTracker";

import { DriverChatDialog } from "@/components/driver/DriverChatDialog";
import { QuickBookRideSheet } from "@/components/driver/QuickBookRideSheet";
import { RideCompletionSheet } from "@/components/driver/RideCompletionSheet";
import { useDriverRides, useUpdateRideStatus, DriverRide } from "@/hooks/useDriverRides";
import { CurrentDriverData } from "@/hooks/useCurrentDriver";
import { useDriverLocation } from "@/hooks/useDriverLocation";
import { useNextDriverShift } from "@/hooks/useNextDriverShift";
import { openNavigationApp } from "@/lib/utils";

interface DayPlanningTabProps {
  driver: CurrentDriverData;
  onNavigateToWeek?: () => void;
}

export const DayPlanningTab = ({ driver, onNavigateToWeek }: DayPlanningTabProps) => {
  const { t } = useTranslation("driver");
  const {
    pendingRides,
    activeRide,
    completedRides,
    overdueOpenRides,
    todayEarnings,
    rides,
  } = useDriverRides();
  const updateRideStatus = useUpdateRideStatus();
  const [completingRide, setCompletingRide] = useState<DriverRide | null>(null);
  const [payingRide, setPayingRide] = useState<DriverRide | null>(null);

  const hasVehicle = !!driver.vehicle_id && !!driver.vehicle;
  const nextShift = useNextDriverShift(driver.id, driver.vehicle_id || null);

  // Auto-track location when driver is online or on_ride
  const { isTracking, startTracking, stopTracking } = useDriverLocation({ driverId: driver.id });
  const isOnline = driver.status === "online" || driver.status === "on_ride";
  const prevIsOnline = useRef(isOnline);

  useEffect(() => {
    if (isOnline && !isTracking) {
      startTracking();
    } else if (!isOnline && isTracking && prevIsOnline.current) {
      stopTracking();
    }
    prevIsOnline.current = isOnline;
  }, [isOnline, isTracking, startTracking, stopTracking]);

  const handleAccept = (id: string) => {
    updateRideStatus.mutate({ rideId: id, status: "accepted" });
  };

  const handleStart = (id: string) => {
    updateRideStatus.mutate({ rideId: id, status: "in_progress" });
  };

  const handleComplete = (id: string) => {
    const ride = rides.find(r => r.id === id);
    if (ride) {
      setCompletingRide(ride);
    }
  };

  const handlePay = (id: string) => {
    const ride = rides.find(r => r.id === id);
    if (ride) {
      setPayingRide(ride);
    }
  };

  const handleNavigate = (address: string) => {
    openNavigationApp(address, false);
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
    actualWaitingMinutes: ride.actual_waiting_minutes || 0,
    waitingStartedAt: ride.waiting_started_at,
    waitingCost: ride.waiting_cost || 0,
    rideType: ride.ride_type,
    paymentStatus: ride.payment_status,
  });

  return (
    <div className="space-y-4">
      {/* Status Toggle - Full Width */}
      <DriverStatusToggle
        currentStatus={driver.status}
        disabled={!hasVehicle}
      />

      {/* No vehicle warning */}
      {!hasVehicle && (
        <Alert className="border-warning/50 bg-warning/10">
          <Car className="h-4 w-4 text-warning" />
          <AlertDescription className="text-warning">
            {t("dashboard.vehicleRequired")}
          </AlertDescription>
        </Alert>
      )}

      {/* Street Ride Meter */}
      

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

      {/* Next Shift + Week Preview */}
      <Card
        className="cursor-pointer hover:bg-muted/30 transition-colors"
        onClick={onNavigateToWeek}
      >
        <CardContent className="p-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2 text-sm">
              <CalendarDays className="h-4 w-4 text-muted-foreground shrink-0" />
              {nextShift ? (
                <span>
                  <span className="font-medium">
                    {nextShift.isCurrent ? t("shift.currentShift") : t("shift.nextShift")}:
                  </span>{" "}
                  {!nextShift.isCurrent && <span>{nextShift.dayLabel} </span>}
                  {t("shift.shiftTime", {
                    start: `${nextShift.startHour.toString().padStart(2, "0")}:00`,
                    end: `${nextShift.endHour.toString().padStart(2, "0")}:00`,
                  })}
                  {!nextShift.isCurrent && (
                    <span className="text-muted-foreground ml-1">
                      ({t("shift.hoursUntil", { hours: nextShift.hoursUntil })})
                    </span>
                  )}
                </span>
              ) : (
                <span className="text-muted-foreground">
                  {t("shift.noShiftPlanned")}
                </span>
              )}
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
          </div>
          <WeekPreviewChart driverId={driver.id} vehicleId={driver.vehicle_id || null} />
        </CardContent>
      </Card>

      {/* Active Ride Banner */}
      {activeRide && (
        <Card className="border-primary bg-primary/5">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-primary animate-pulse" />
                {t("dashboard.activeRide")}
              </div>
              <DriverChatDialog
                rideId={activeRide.id}
                customerName={activeRide.customer_name || activeRide.customer_email || "Klant"}
                isActive={activeRide.status === "accepted" || activeRide.status === "in_progress"}
              />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <RideCard
              ride={transformRide(activeRide)}
              onComplete={handleComplete}
              onPay={handlePay}
              onNavigate={handleNavigate}
            />
          </CardContent>
        </Card>
      )}

      {/* Historical rides that still need to be closed */}
      {overdueOpenRides.length > 0 && (
        <section className="space-y-3" aria-labelledby="overdue-rides-title">
          <div className="flex items-center gap-2 text-warning">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <div>
              <h2 id="overdue-rides-title" className="font-semibold">
                {t("dashboard.overdueOpenRides")}
              </h2>
              <p className="text-xs text-muted-foreground">
                {t("dashboard.overdueOpenRidesDescription")}
              </p>
            </div>
          </div>

          {overdueOpenRides.map((ride) => (
            <div key={ride.id} className="space-y-1">
              <p className="px-1 text-xs font-medium text-muted-foreground">
                {format(new Date(ride.pickup_time), "dd/MM/yyyy 'om' HH:mm")}
              </p>
              <RideCard
                ride={transformRide(ride)}
                onComplete={handleComplete}
                allowComplete
                onNavigate={handleNavigate}
              />
            </div>
          ))}
        </section>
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
                onPay={handlePay}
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

      {/* Quick Book FAB */}
      {hasVehicle && <QuickBookRideSheet driver={driver} />}

      {/* Ride Completion Sheet */}
      <RideCompletionSheet
        ride={completingRide}
        open={!!completingRide}
        onOpenChange={(open) => { if (!open) setCompletingRide(null); }}
      />

      {/* Prepay Sheet - allow taking payment before finishing the ride */}
      <RideCompletionSheet
        ride={payingRide}
        open={!!payingRide}
        onOpenChange={(open) => { if (!open) setPayingRide(null); }}
        mode="prepay"
      />
    </div>
  );
};
