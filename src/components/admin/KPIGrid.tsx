import { 
  Euro, Car, Users, TrendingUp, Wallet, FileText, 
  Star, XCircle, UserPlus, Activity
} from "lucide-react";
import StatsCard from "./StatsCard";
import { useAdminStats } from "@/hooks/useAdminStats";
import { Skeleton } from "@/components/ui/skeleton";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("nl-BE", {
    style: "currency",
    currency: "EUR",
  }).format(value);
};

const formatPercentChange = (current: number, previous: number): { text: string; type: "positive" | "negative" | "neutral" } => {
  if (previous === 0) return { text: "", type: "neutral" };
  const change = ((current - previous) / previous) * 100;
  const prefix = change >= 0 ? "+" : "";
  return {
    text: `${prefix}${change.toFixed(1)}% vs vorige periode`,
    type: change >= 0 ? "positive" : "negative",
  };
};

const KPIGrid = () => {
  const { data: stats, isLoading } = useAdminStats();

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {Array.from({ length: 12 }).map((_, i) => (
          <Skeleton key={i} className="h-32 w-full" />
        ))}
      </div>
    );
  }

  if (!stats) return null;

  const revenueChange = formatPercentChange(stats.revenueToday, stats.revenueYesterday);
  const ridesMonthChange = formatPercentChange(stats.ridesThisMonth, stats.ridesLastMonth);
  const avgPriceChange = formatPercentChange(stats.averageRidePrice, stats.averageRidePriceLastMonth);
  const newCustomersChange = formatPercentChange(stats.newCustomersThisMonth, stats.newCustomersLastMonth);
  
  const occupancyRate = stats.totalDrivers > 0 
    ? Math.round((stats.onlineDrivers / stats.totalDrivers) * 100) 
    : 0;
  
  const cancellationRate = stats.totalRides > 0 
    ? ((stats.cancelledRides / stats.totalRides) * 100).toFixed(1) 
    : "0.0";
  const lastCancellationRate = stats.totalRidesLastMonth > 0 
    ? ((stats.cancelledRidesLastMonth / stats.totalRidesLastMonth) * 100) 
    : 0;
  const currentCancellationRate = stats.totalRides > 0 
    ? (stats.cancelledRides / stats.totalRides) * 100 
    : 0;
  const cancellationChange = formatPercentChange(currentCancellationRate, lastCancellationRate);

  return (
    <div className="space-y-6 mb-8">
      {/* Revenue Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard 
          icon={Euro} 
          label="Omzet Vandaag" 
          value={formatCurrency(stats.revenueToday)}
          change={revenueChange.text}
          changeType={revenueChange.type}
        />
        <StatsCard 
          icon={Euro} 
          label="Omzet Deze Week" 
          value={formatCurrency(stats.revenueThisWeek)}
        />
        <StatsCard 
          icon={Euro} 
          label="Omzet Deze Maand" 
          value={formatCurrency(stats.revenueThisMonth)}
        />
        <StatsCard 
          icon={Euro} 
          label="Omzet Vorige Maand" 
          value={formatCurrency(stats.revenueLastMonth)}
        />
      </div>

      {/* Rides Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard 
          icon={Car} 
          label="Actieve Ritten" 
          value={stats.activeRides}
        />
        <StatsCard 
          icon={Car} 
          label="Ritten Vandaag" 
          value={`${stats.ridesToday} (${stats.completedRidesToday} voltooid)`}
        />
        <StatsCard 
          icon={Car} 
          label="Ritten Deze Maand" 
          value={stats.ridesThisMonth}
          change={ridesMonthChange.text}
          changeType={ridesMonthChange.type}
        />
        <StatsCard 
          icon={TrendingUp} 
          label="Gem. Ritprijs" 
          value={formatCurrency(stats.averageRidePrice)}
          change={avgPriceChange.text}
          changeType={avgPriceChange.type}
        />
      </div>

      {/* Drivers & Customers Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard 
          icon={Users} 
          label="Online Chauffeurs" 
          value={`${stats.onlineDrivers}/${stats.totalDrivers}`}
        />
        <StatsCard 
          icon={Activity} 
          label="Bezettingsgraad" 
          value={`${occupancyRate}%`}
        />
        <StatsCard 
          icon={Users} 
          label="Actieve Klanten" 
          value={stats.activeCustomers}
        />
        <StatsCard 
          icon={UserPlus} 
          label="Nieuwe Klanten" 
          value={`${stats.newCustomersThisMonth} deze maand`}
          change={newCustomersChange.text}
          changeType={newCustomersChange.type}
        />
      </div>

      {/* Financial & Quality Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard 
          icon={Wallet} 
          label="Wallet Saldi" 
          value={formatCurrency(stats.totalWalletBalance)}
          change={`${stats.walletCustomerCount} klanten`}
          changeType="neutral"
        />
        <StatsCard 
          icon={FileText} 
          label="Open Facturen" 
          value={formatCurrency(stats.openInvoicesAmount)}
          change={`${stats.openInvoicesCount} facturen`}
          changeType="neutral"
        />
        <StatsCard 
          icon={Star} 
          label="Gem. Rating" 
          value={stats.averageRating > 0 ? `${stats.averageRating.toFixed(2)} / 5` : "Geen data"}
          change={stats.totalRatedRides > 0 ? `Uit ${stats.totalRatedRides} ritten` : ""}
          changeType="neutral"
        />
        <StatsCard 
          icon={XCircle} 
          label="Annuleringsratio" 
          value={`${cancellationRate}%`}
          change={cancellationChange.text}
          changeType={currentCancellationRate <= lastCancellationRate ? "positive" : "negative"}
        />
      </div>
    </div>
  );
};

export default KPIGrid;
