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
import { Euro, Car, Users, TrendingUp, Wallet, FileText, Star, XCircle, UserPlus, Activity, UsersRound } from "lucide-react";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("nl-BE", {
    style: "currency",
    currency: "EUR",
  }).format(value);
};

const KPIDashboard = () => {
  const { data: stats, isLoading: statsLoading } = useAdminStats();
  const { data: extendedStats, isLoading: extendedLoading } = useExtendedStats();
  const { data: revenueTrend, isLoading: trendLoading } = useRevenueTrend(30);

  const isLoading = statsLoading || extendedLoading;

  if (isLoading) {
    return (
      <div className="space-y-6">
        {/* KPI Summary Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        {/* Chart Rows */}
        {Array.from({ length: 4 }).map((_, row) => (
          <div key={row} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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

  return (
    <div className="space-y-6">
      {/* Quick KPI Summary - Top Row */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <StatsCard 
          icon={Euro} 
          label="Totale Omzet" 
          value={formatCurrency(totalRevenue)}
        />
        <StatsCard 
          icon={Euro} 
          label="Frades Omzet" 
          value={formatCurrency(stats.revenueThisMonth)}
        />
        <StatsCard 
          icon={Euro} 
          label="UBER Omzet" 
          value={formatCurrency(uberRevenue)}
        />
        <StatsCard 
          icon={Car} 
          label="Ritten Deze Maand" 
          value={stats.ridesThisMonth}
        />
        <StatsCard 
          icon={UsersRound} 
          label="Totaal Klanten" 
          value={stats.totalCustomers}
        />
        <StatsCard 
          icon={Star} 
          label="Gem. Rating" 
          value={stats.averageRating > 0 ? `${stats.averageRating.toFixed(1)} / 5` : "Geen data"}
        />
      </div>

      {/* Row 1 - Financial Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <RevenueBarChart 
          data={{
            revenueToday: stats.revenueToday,
            revenueThisWeek: stats.revenueThisWeek,
            revenueThisMonth: stats.revenueThisMonth,
            revenueLastMonth: stats.revenueLastMonth,
          }}
        />
        <RevenueTrendChart 
          data={revenueTrend || []}
        />
        <RevenueDistributionChart
          fradesRevenue={stats.revenueThisMonth}
          uberRevenue={uberRevenue}
        />
      </div>

      {/* Row 2 - Operational Performance */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <RidesStatusPieChart 
          data={{
            completed: extendedStats?.ridesCompleted || 0,
            inProgress: extendedStats?.ridesInProgress || 0,
            cancelled: extendedStats?.ridesCancelled || 0,
            pending: extendedStats?.ridesPending || 0,
          }}
        />
        <RidesVolumeChart 
          data={{
            ridesToday: stats.ridesToday,
            ridesThisWeek: extendedStats?.ridesThisWeek || 0,
            ridesThisMonth: stats.ridesThisMonth,
            ridesLastMonth: stats.ridesLastMonth,
          }}
        />
        <OccupancyGauge 
          percentage={occupancyRate}
        />
      </div>

      {/* Row 3 - Drivers & Customers */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <DriverAvailabilityPieChart 
          data={{
            online: extendedStats?.driversOnline || 0,
            offline: extendedStats?.driversOffline || 0,
            onRide: extendedStats?.driversOnRide || 0,
            onBreak: extendedStats?.driversOnBreak || 0,
          }}
        />
        <DriverLeaderboard />
        <CustomerGrowthChart 
          data={{
            newCustomersThisMonth: stats.newCustomersThisMonth,
            newCustomersLastMonth: stats.newCustomersLastMonth,
            activeCustomers: stats.activeCustomers,
          }}
        />
      </div>

      {/* Row 4 - Wallet */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <WalletDistributionChart 
          data={{
            totalWalletBalance: stats.totalWalletBalance,
            walletCustomerCount: stats.walletCustomerCount,
          }}
        />
      </div>

      {/* Row 4 - Financial Details & Quality */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
    </div>
  );
};

export default KPIDashboard;
