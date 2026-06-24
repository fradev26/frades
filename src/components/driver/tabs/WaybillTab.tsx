import { Loader2 } from "lucide-react";
import { format } from "date-fns";
import { useTranslation } from "react-i18next";
import { useWaybillRide } from "@/hooks/useWaybillRide";
import { cn } from "@/lib/utils";

const PLACEHOLDER = "—";

interface RowProps {
  label: string;
  value?: string | number | null;
}

const Row = ({ label, value }: RowProps) => {
  const display =
    value === null || value === undefined || value === "" ? PLACEHOLDER : String(value);
  return (
    <div className="grid grid-cols-[40%_1fr] gap-3 py-3 border-b border-dashed border-border last:border-b-0">
      <div className="font-bold text-sm text-foreground">{label}</div>
      <div className="text-sm text-foreground break-words">{display}</div>
    </div>
  );
};

interface SectionProps {
  title: string;
  children: React.ReactNode;
}

const Section = ({ title, children }: SectionProps) => (
  <div className="border border-border rounded-md overflow-hidden bg-card">
    <div className="px-4 py-3 border-b border-border">
      <h3 className="font-bold text-base text-foreground">{title}</h3>
    </div>
    <div className="px-4">{children}</div>
  </div>
);

export const WaybillTab = () => {
  const { t } = useTranslation("driver");
  const { data: ride, isLoading } = useWaybillRide();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!ride) {
    return (
      <div className="py-16 text-center text-sm text-muted-foreground">
        {t("waybill.noRide", "Nog geen ritten beschikbaar")}
      </div>
    );
  }

  const isLive = ride.status === "in_progress";
  const timeSource = ride.completed_at || ride.started_at || ride.pickup_time;
  const formattedTime = timeSource
    ? format(new Date(timeSource), "MM/dd/yy HH:mm:ss")
    : null;

  const fare = ride.price != null ? ride.price.toFixed(2) : null;
  const distance = ride.estimated_distance_km != null ? `${ride.estimated_distance_km.toFixed(1)} km` : null;
  const duration = ride.estimated_duration_minutes != null ? `${ride.estimated_duration_minutes} min` : null;

  const vehicleLabel = ride.vehicle
    ? [ride.vehicle.brand, ride.vehicle.model].filter(Boolean).join(" ") || ride.vehicle.model
    : null;

  const formatPaymentMethod = (value: string | null): string | null => {
    if (!value) return null;
    switch (value) {
      case "cash":
        return t("completion.cash", "Cash");
      case "stripe":
      case "wallet":
      case "invoice":
        return t("completion.card", "Card");
      default:
        return null;
    }
  };

  const statusLabel = t(`completion.status${ride.status.charAt(0).toUpperCase() + ride.status.slice(1).replace("_", "")}`, ride.status);

  return (
    <div className="space-y-5 max-w-2xl mx-auto pb-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black tracking-tight">FRADES</h1>
        {isLive && (
          <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-foreground text-background">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-background opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-background" />
            </span>
            <span className="text-[10px] font-bold tracking-wider">{t("waybill.live", "LIVE")}</span>
          </div>
        )}
      </div>

      {/* Trip information */}
      <Section title={t("waybill.tripInformation", "TRIP INFORMATION")}>
        <Row label={t("waybill.fare", "Fare")} value={fare} />
      </Section>

      {/* Trip */}
      <Section title={t("waybill.trip", "Trip")}>
        <Row label={t("waybill.tripNumber", "Trip #")} value={ride.id} />
        <Row label={t("waybill.time", "Time")} value={formattedTime} />
        <Row label={t("waybill.passengerName", "Passenger Name")} value={ride.customer_name} />
        <Row label={t("waybill.from", "From")} value={ride.pickup_location} />
        <Row label={t("waybill.to", "To")} value={ride.dropoff_location} />
        <Row label={t("waybill.status", "Status")} value={statusLabel} />
        <Row label={t("waybill.distance", "Distance")} value={distance} />
        <Row label={t("waybill.duration", "Duration")} value={duration} />
        <Row label={t("waybill.paymentMethod", "Payment Method")} value={formatPaymentMethod(ride.payment_method)} />
        {ride.notes && <Row label={t("waybill.notes", "Notes")} value={ride.notes} />}
      </Section>

      {/* Driver */}
      <Section title={t("waybill.driver", "Driver")}>
        <Row label={t("waybill.name", "Name")} value={ride.driver?.profile?.full_name} />
        <Row label={t("waybill.licensePlate", "License Plate #")} value={ride.vehicle?.license_plate} />
        <Row label={t("waybill.vehicle", "Vehicle")} value={vehicleLabel} />
        <Row label={t("waybill.passengerCapacity", "Passenger Capacity")} value={ride.vehicle?.seats} />
      </Section>

      {/* Contact */}
      <div className="text-center text-xs text-muted-foreground pt-2">
        taxi@frades.be
      </div>
    </div>
  );
};

export default WaybillTab;
