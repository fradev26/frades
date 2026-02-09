import { useAdminStats } from "@/hooks/useAdminStats";
import { useExtendedStats } from "@/hooks/useExtendedStats";
import { useRevenueTrend } from "@/hooks/useRevenueTrend";
import { Skeleton } from "@/components/ui/skeleton";
import RevenueBarChart from "./charts/RevenueBarChart";
import RevenueTrendChart from "./charts/RevenueTrendChart";
import RevenueDistributionChart from "./charts/RevenueDistributionChart";
import RidesStatusPieChart from "./charts/RidesStatusPieChart";
import RidesVolumeChart from "./charts/RidesVolumeChart";
import OccupancyGauge from "./charts/OccupancyGauge";
import DriverAvailabilityPieChart from "./charts/DriverAvailabilityPieChart";
import CustomerGrowthChart from "./charts/CustomerGrowthChart";
import InvoiceStatusChart from "./charts/InvoiceStatusChart";
import WalletDistributionChart from "./charts/WalletDistributionChart";
import RatingDonutChart from "./charts/RatingDonutChart";
import CancellationGauge from "./charts/CancellationGauge";
import DriverLeaderboard from "./charts/DriverLeaderboard";
import StatsCard from "./StatsCard";
import { Euro, Car, Users, Activity, Gauge, Star, UsersRound } from "lucide-react";

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" }).format(value);

const calcTrend = (current: number, previous: number): { change: string; changeType: "positive" | "negative" | "neutral" } => {
  if (previous === 0) return { change: "", changeType: "neutral" };
  const pct = ((current - previous) / previous) * 100;
  if (pct === 0) return { change: "0%", changeType: "neutral" };
  return {
    change: `${pct > 0 ? "+" : ""}${pct.toFixed(0)}%`,
    changeType: pct > 0 ? "positive" : "negative",
  };
};

const SectionHeader = ({ title, subtitle }: { title: string; subtitle?: string }) => (
  <div className="pt-2">
    <h2 className="text-lg font-semibold text-foreground">{title}</h2>
    {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
  </div>
);

const KPIDashboard = () => {
  const { data: stats, isLoading: statsLoading } = useAdminStats();
  const { data: extendedStats, isLoading: extendedLoading } = useExtendedStats();
  const { data: revenueTrend, isLoading: trendLoading } = useRevenueTrend(30);

  const isLoading = statsLoading || extendedLoading;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        {Array.from({ length: 3 }).map((_, row) => (
          <div key={row} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-[280px]" />
            ))}
          </div>
        ))}
      </div>
    );
  }

  if (!stats) return null;

  const occupancyRate = stats.totalDrivers > 0
    ? Math.round((stats.onlineDrivers / stats.totalDrivers) * 100)
    : 0;

  const cancellationRate = stats.totalRides > 0
    ? (stats.cancelledRides / stats.totalRides) * 100
    : 0;

  const uberRevenue = extendedStats?.uberRevenueThisMonth || 0;
  const totalRevenue = stats.revenueThisMonth + uberRevenue;

  const revenueTrends = calcTrend(stats.revenueToday, stats.revenueYesterday);
  const occupancyColor: "green" | "orange" | "red" = occupancyRate >= 70 ? "green" : occupancyRate >= 40 ? "orange" : "red";

  // Section 5 conditional data
  const hasInvoiceData = stats.openInvoicesCount > 0 || (extendedStats?.paidInvoicesCount ?? 0) > 0 || (extendedStats?.overdueInvoicesCount ?? 0) > 0;
  const hasWalletData = stats.walletCustomerCount > 0;

  return (
    <div className="space-y-6">
      {/* ── Sectie 1: Vandaag / Live Status ── */}
      <SectionHeader title="Vandaag / Live Status" subtitle="Real-time operationeel overzicht" />
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatsCard
          icon={Car}
          label="Ritten Vandaag"
          value={stats.ridesToday}
          statusColor={stats.ridesToday > 0 ? "green" : "orange"}
        />
        <StatsCard
          icon={Euro}
          label="Omzet Vandaag"
          value={formatCurrency(stats.revenueToday)}
          change={revenueTrends.change}
          changeType={revenueTrends.changeType}
          statusColor={stats.revenueToday > 0 ? "green" : "orange"}
        />
        <StatsCard
          icon={Users}
          label="Chauffeurs Online"
          value={`${stats.onlineDrivers} / ${stats.totalDrivers}`}
          statusColor={stats.onlineDrivers > 0 ? "green" : "red"}
        />
        <StatsCard
          icon={Gauge}
          label="Bezettingsgraad"
          value={`${occupancyRate}%`}
          statusColor={occupancyColor}
        />
        <StatsCard
          icon={Activity}
          label="Actieve Ritten"
          value={stats.activeRides}
          statusColor={stats.activeRides > 0 ? "green" : "orange"}
        />
      </div>

      {/* ── Sectie 2: Omzet & Groei ── */}
      <SectionHeader title="Omzet & Groei" subtitle="Financieel overzicht en trends" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <RevenueDistributionChart
          fradesRevenue={stats.revenueThisMonth}
          uberRevenue={uberRevenue}
        />
        <RevenueTrendChart data={revenueTrend || []} />
        <RevenueBarChart
          data={{
            revenueToday: stats.revenueToday,
            revenueThisWeek: stats.revenueThisWeek,
            revenueThisMonth: stats.revenueThisMonth,
            revenueLastMonth: stats.revenueLastMonth,
          }}
        />
      </div>

      {/* ── Sectie 3: Operaties & Vloot ── */}
      <SectionHeader title="Operaties & Vloot" subtitle="Chauffeurs, beschikbaarheid en ritten" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <DriverAvailabilityPieChart
          data={{
            online: extendedStats?.driversOnline || 0,
            offline: extendedStats?.driversOffline || 0,
            onRide: extendedStats?.driversOnRide || 0,
            onBreak: extendedStats?.driversOnBreak || 0,
          }}
        />
        <DriverLeaderboard />
        <RidesVolumeChart
          data={{
            ridesToday: stats.ridesToday,
            ridesThisWeek: extendedStats?.ridesThisWeek || 0,
            ridesThisMonth: stats.ridesThisMonth,
            ridesLastMonth: stats.ridesLastMonth,
          }}
        />
        <RidesStatusPieChart
          data={{
            completed: extendedStats?.ridesCompleted || 0,
            inProgress: extendedStats?.ridesInProgress || 0,
            cancelled: extendedStats?.ridesCancelled || 0,
            pending: extendedStats?.ridesPending || 0,
          }}
        />
      </div>

      {/* ── Sectie 4: Klanten & Kwaliteit ── */}
      <SectionHeader title="Klanten & Kwaliteit" subtitle="Groei, ratings en annuleringen" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <CustomerGrowthChart
          data={{
            newCustomersThisMonth: stats.newCustomersThisMonth,
            newCustomersLastMonth: stats.newCustomersLastMonth,
            activeCustomers: stats.activeCustomers,
          }}
        />
        <RatingDonutChart
          data={{
            averageRating: stats.averageRating,
            totalRatedRides: stats.totalRatedRides,
            ratingDistribution: extendedStats?.ratingDistribution,
          }}
        />
        <CancellationGauge
          percentage={cancellationRate}
          previousPercentage={extendedStats?.previousCancellationRate}
        />
      </div>

      {/* ── Sectie 5: Financieel & Admin ── */}
      {(hasInvoiceData || hasWalletData) && (
        <>
          <SectionHeader title="Financieel & Admin" subtitle="Facturatie en wallet overzicht" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {hasInvoiceData && (
              <InvoiceStatusChart
                data={{
                  openInvoicesAmount: stats.openInvoicesAmount,
                  openInvoicesCount: stats.openInvoicesCount,
                  paidInvoicesAmount: extendedStats?.paidInvoicesAmount,
                  paidInvoicesCount: extendedStats?.paidInvoicesCount,
                  overdueInvoicesAmount: extendedStats?.overdueInvoicesAmount,
                  overdueInvoicesCount: extendedStats?.overdueInvoicesCount,
                }}
              />
            )}
            {hasWalletData && (
              <WalletDistributionChart
                data={{
                  totalWalletBalance: stats.totalWalletBalance,
                  walletCustomerCount: stats.walletCustomerCount,
                }}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default KPIDashboard;
