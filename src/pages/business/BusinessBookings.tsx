import { BusinessLayout } from "@/components/business/BusinessLayout";
import { useBusinessRides } from "@/hooks/useBusinessRides";
import { useTranslation } from "react-i18next";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { enUS, nl, fr, de } from "date-fns/locale";
import type { Locale } from "date-fns";
import { RefreshCw, X, MapPin, Clock, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const dateFnsLocales: Record<string, Locale> = { en: enUS, nl, fr, de };

const statusColors: Record<string, string> = {
  pending: "bg-foreground text-background",
  accepted: "bg-foreground text-background",
  in_progress: "bg-foreground text-background",
  completed: "bg-foreground text-background",
  cancelled: "bg-foreground text-background",
};

export default function BusinessBookings() {
  const { upcoming, inProgress, completed, isLoading, refetch } = useBusinessRides();
  const { t, i18n } = useTranslation('business');
  const locale = dateFnsLocales[i18n.language] || enUS;

  const handleCancel = async (rideId: string, pickupTime: string) => {
    const hoursUntil = (new Date(pickupTime).getTime() - Date.now()) / (1000 * 60 * 60);
    let fee = "";
    if (hoursUntil < 4) fee = t('bookings.cancelFee100');
    else if (hoursUntil < 12) fee = t('bookings.cancelFee50');

    if (!confirm(`${t('bookings.cancelConfirm')}${fee}`)) return;

    const { error } = await supabase
      .from("rides")
      .update({ status: "cancelled" as const })
      .eq("id", rideId);

    if (error) {
      toast.error(t('bookings.cancelError'));
    } else {
      toast.success(t('bookings.cancelSuccess'));
      refetch();
    }
  };

  const RideCard = ({ ride }: { ride: any }) => (
    <Card className="hover:border-primary/20 transition-colors">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="outline" className="text-xs">{String(t(`rideTypes.${ride.ride_type}`, ride.ride_type))}</Badge>
              <Badge className={`text-xs ${statusColors[ride.status] || ""}`}>{String(t(`status.${ride.status}`, ride.status))}</Badge>
              {ride.price && <span className="text-sm font-semibold">€{ride.price}</span>}
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              {format(new Date(ride.pickup_time), "EEEE d MMM, HH:mm", { locale })}
            </div>
            <div className="flex items-center gap-2 text-sm">
              <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
              <span className="truncate">{ride.pickup_location}</span>
              {ride.dropoff_location && (
                <>
                  <span className="text-muted-foreground">→</span>
                  <span className="truncate">{ride.dropoff_location}</span>
                </>
              )}
            </div>
          </div>
          <div className="flex gap-2 shrink-0">
            {["pending", "accepted"].includes(ride.status) && (
              <Button variant="ghost" size="sm" onClick={() => handleCancel(ride.id, ride.pickup_time)}>
                <X className="h-4 w-4" />
              </Button>
            )}
            {ride.status === "completed" && (
              <Button variant="outline" size="sm" asChild>
                <Link to={`/business/book?type=${ride.ride_type}`}>
                  <RefreshCw className="h-4 w-4 mr-1" />
                  {t('bookings.rebook')}
                </Link>
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const EmptyState = ({ message }: { message: string }) => (
    <div className="text-center py-16 space-y-4">
      <p className="text-muted-foreground">{message}</p>
      <Button asChild variant="outline">
        <Link to="/business/book">
          <Plus className="h-4 w-4 mr-2" />
          {t('bookings.bookFirst')}
        </Link>
      </Button>
    </div>
  );

  return (
    <BusinessLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <h1 className="text-3xl font-bold tracking-tight">{t('bookings.title')}</h1>
          <Button asChild>
            <Link to="/business/book">
              <Plus className="h-4 w-4 mr-2" />
              {t('bookings.newRide')}
            </Link>
          </Button>
        </div>

        <Tabs defaultValue="upcoming">
          <TabsList className="bg-secondary">
            <TabsTrigger value="upcoming">{t('bookings.upcoming')} ({upcoming.length})</TabsTrigger>
            <TabsTrigger value="active">{t('bookings.active')} ({inProgress.length})</TabsTrigger>
            <TabsTrigger value="done">{t('bookings.done')} ({completed.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="upcoming" className="space-y-3 mt-4">
            {upcoming.length === 0 ? (
              <EmptyState message={t('bookings.noUpcoming')} />
            ) : upcoming.map(r => <RideCard key={r.id} ride={r} />)}
          </TabsContent>

          <TabsContent value="active" className="space-y-3 mt-4">
            {inProgress.length === 0 ? (
              <EmptyState message={t('bookings.noActive')} />
            ) : inProgress.map(r => <RideCard key={r.id} ride={r} />)}
          </TabsContent>

          <TabsContent value="done" className="space-y-3 mt-4">
            {completed.length === 0 ? (
              <EmptyState message={t('bookings.noDone')} />
            ) : completed.map(r => <RideCard key={r.id} ride={r} />)}
          </TabsContent>
        </Tabs>
      </div>
    </BusinessLayout>
  );
}
