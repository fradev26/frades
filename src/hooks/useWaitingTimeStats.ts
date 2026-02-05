import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { startOfMonth, endOfMonth, subMonths, format } from "date-fns";

export interface WaitingTimeStats {
  totalWaitingMinutes: number;
  totalWaitingCost: number;
  avgWaitingMinutes: number;
  ridesWithWaiting: number;
  totalRides: number;
  waitingPercentage: number;
}

export interface DriverWaitingStats extends WaitingTimeStats {
  driverId: string;
  driverName: string;
}

export interface DailyWaitingStats {
  date: string;
  totalMinutes: number;
  totalCost: number;
  rideCount: number;
}

interface UseWaitingTimeStatsParams {
  startDate?: Date;
  endDate?: Date;
  driverId?: string;
}

/**
 * Hook to fetch waiting time statistics for admin dashboard
 */
export const useWaitingTimeStats = ({
  startDate = startOfMonth(new Date()),
  endDate = endOfMonth(new Date()),
  driverId,
}: UseWaitingTimeStatsParams = {}) => {
  return useQuery({
    queryKey: ["waiting-time-stats", startDate.toISOString(), endDate.toISOString(), driverId],
    queryFn: async () => {
      let query = supabase
        .from("rides")
        .select(`
          id,
          actual_waiting_minutes,
          waiting_cost,
          completed_at,
          driver_id,
          driver:drivers!rides_driver_id_fkey(
            id,
            profile:profiles!drivers_profile_id_fkey(full_name)
          )
        `)
        .eq("status", "completed")
        .gte("completed_at", startDate.toISOString())
        .lte("completed_at", endDate.toISOString());
      
      if (driverId) {
        query = query.eq("driver_id", driverId);
      }
      
      const { data: rides, error } = await query;
      
      if (error) throw error;
      
      // Calculate overall stats
      const totalRides = rides.length;
      const ridesWithWaiting = rides.filter(r => (r.actual_waiting_minutes || 0) > 0).length;
      const totalWaitingMinutes = rides.reduce((sum, r) => sum + (r.actual_waiting_minutes || 0), 0);
      const totalWaitingCost = rides.reduce((sum, r) => sum + Number(r.waiting_cost || 0), 0);
      
      const overallStats: WaitingTimeStats = {
        totalWaitingMinutes,
        totalWaitingCost,
        avgWaitingMinutes: ridesWithWaiting > 0 ? totalWaitingMinutes / ridesWithWaiting : 0,
        ridesWithWaiting,
        totalRides,
        waitingPercentage: totalRides > 0 ? (ridesWithWaiting / totalRides) * 100 : 0,
      };
      
      // Calculate per-driver stats
      const driverStatsMap = new Map<string, DriverWaitingStats>();
      
      for (const ride of rides) {
        if (!ride.driver_id) continue;
        
        const existing = driverStatsMap.get(ride.driver_id);
        const waitingMinutes = ride.actual_waiting_minutes || 0;
        const waitingCost = Number(ride.waiting_cost || 0);
        const hasWaiting = waitingMinutes > 0;
        
        if (existing) {
          existing.totalWaitingMinutes += waitingMinutes;
          existing.totalWaitingCost += waitingCost;
          existing.totalRides += 1;
          if (hasWaiting) existing.ridesWithWaiting += 1;
        } else {
          driverStatsMap.set(ride.driver_id, {
            driverId: ride.driver_id,
            driverName: ride.driver?.profile?.full_name || "Onbekend",
            totalWaitingMinutes: waitingMinutes,
            totalWaitingCost: waitingCost,
            avgWaitingMinutes: 0,
            ridesWithWaiting: hasWaiting ? 1 : 0,
            totalRides: 1,
            waitingPercentage: 0,
          });
        }
      }
      
      // Calculate averages and percentages
      const driverStats = Array.from(driverStatsMap.values()).map(stats => ({
        ...stats,
        avgWaitingMinutes: stats.ridesWithWaiting > 0 ? stats.totalWaitingMinutes / stats.ridesWithWaiting : 0,
        waitingPercentage: stats.totalRides > 0 ? (stats.ridesWithWaiting / stats.totalRides) * 100 : 0,
      })).sort((a, b) => b.totalWaitingCost - a.totalWaitingCost);
      
      // Calculate daily stats
      const dailyStatsMap = new Map<string, DailyWaitingStats>();
      
      for (const ride of rides) {
        if (!ride.completed_at) continue;
        
        const date = format(new Date(ride.completed_at), "yyyy-MM-dd");
        const existing = dailyStatsMap.get(date);
        const waitingMinutes = ride.actual_waiting_minutes || 0;
        const waitingCost = Number(ride.waiting_cost || 0);
        
        if (existing) {
          existing.totalMinutes += waitingMinutes;
          existing.totalCost += waitingCost;
          existing.rideCount += 1;
        } else {
          dailyStatsMap.set(date, {
            date,
            totalMinutes: waitingMinutes,
            totalCost: waitingCost,
            rideCount: 1,
          });
        }
      }
      
      const dailyStats = Array.from(dailyStatsMap.values()).sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
      );
      
      return {
        overall: overallStats,
        byDriver: driverStats,
        byDay: dailyStats,
      };
    },
  });
};

/**
 * Hook to get waiting time trend (comparison with previous period)
 */
export const useWaitingTimeTrend = () => {
  const currentMonth = {
    startDate: startOfMonth(new Date()),
    endDate: endOfMonth(new Date()),
  };
  
  const previousMonth = {
    startDate: startOfMonth(subMonths(new Date(), 1)),
    endDate: endOfMonth(subMonths(new Date(), 1)),
  };
  
  const { data: currentStats } = useWaitingTimeStats(currentMonth);
  const { data: previousStats } = useWaitingTimeStats(previousMonth);
  
  if (!currentStats || !previousStats) {
    return { trend: null, isLoading: true };
  }
  
  const costChange = previousStats.overall.totalWaitingCost > 0
    ? ((currentStats.overall.totalWaitingCost - previousStats.overall.totalWaitingCost) / previousStats.overall.totalWaitingCost) * 100
    : 0;
  
  const minutesChange = previousStats.overall.totalWaitingMinutes > 0
    ? ((currentStats.overall.totalWaitingMinutes - previousStats.overall.totalWaitingMinutes) / previousStats.overall.totalWaitingMinutes) * 100
    : 0;
  
  return {
    trend: {
      costChange,
      minutesChange,
      currentCost: currentStats.overall.totalWaitingCost,
      previousCost: previousStats.overall.totalWaitingCost,
      currentMinutes: currentStats.overall.totalWaitingMinutes,
      previousMinutes: previousStats.overall.totalWaitingMinutes,
    },
    isLoading: false,
  };
};
