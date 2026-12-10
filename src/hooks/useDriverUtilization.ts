import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface DriverUtilizationEntry {
  driver_id: string;
  driver_name: string;
  date: string;
  shift_hours: number;
  active_ride_hours: number;
  total_revenue: number;
  ride_count: number;
  utilization_percent: number;
  revenue_per_shift_hour: number;
  revenue_per_active_hour: number;
}

export interface DriverUtilizationSummary {
  totalShiftHours: number;
  totalActiveHours: number;
  totalRevenue: number;
  totalRides: number;
  avgUtilization: number;
  avgRevenuePerShiftHour: number;
  avgRevenuePerActiveHour: number;
}

interface UseDriverUtilizationParams {
  startDate?: Date;
  endDate?: Date;
  driverId?: string;
}

export function useDriverUtilization(params: UseDriverUtilizationParams = {}) {
  const startDate = params.startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const endDate = params.endDate || new Date();
  // Key on the day strings the RPC receives, not on full timestamps: callers
  // pass `new Date()` on every render, and a millisecond-precise key made
  // React Query refetch endlessly.
  const pStartDate = startDate.toISOString().split("T")[0];
  const pEndDate = endDate.toISOString().split("T")[0];

  return useQuery({
    queryKey: ["driver-utilization", pStartDate, pEndDate, params.driverId],
    queryFn: async (): Promise<DriverUtilizationEntry[]> => {
      const { data, error } = await supabase.rpc("get_driver_utilization", {
        p_start_date: pStartDate,
        p_end_date: pEndDate,
      });

      if (error) {
        console.error("Error fetching driver utilization:", error);
        throw error;
      }

      let entries = (data || []) as DriverUtilizationEntry[];

      // Filter by driver if specified
      if (params.driverId) {
        entries = entries.filter((e) => e.driver_id === params.driverId);
      }

      return entries;
    },
  });
}

export function calculateUtilizationSummary(entries: DriverUtilizationEntry[]): DriverUtilizationSummary {
  if (!entries.length) {
    return {
      totalShiftHours: 0,
      totalActiveHours: 0,
      totalRevenue: 0,
      totalRides: 0,
      avgUtilization: 0,
      avgRevenuePerShiftHour: 0,
      avgRevenuePerActiveHour: 0,
    };
  }

  const totalShiftHours = entries.reduce((sum, e) => sum + Number(e.shift_hours), 0);
  const totalActiveHours = entries.reduce((sum, e) => sum + Number(e.active_ride_hours), 0);
  const totalRevenue = entries.reduce((sum, e) => sum + Number(e.total_revenue), 0);
  const totalRides = entries.reduce((sum, e) => sum + Number(e.ride_count), 0);

  return {
    totalShiftHours,
    totalActiveHours,
    totalRevenue,
    totalRides,
    avgUtilization: totalShiftHours > 0 ? (totalActiveHours / totalShiftHours) * 100 : 0,
    avgRevenuePerShiftHour: totalShiftHours > 0 ? totalRevenue / totalShiftHours : 0,
    avgRevenuePerActiveHour: totalActiveHours > 0 ? totalRevenue / totalActiveHours : 0,
  };
}

// Group entries by driver for per-driver analysis
export function groupByDriver(entries: DriverUtilizationEntry[]): Map<string, DriverUtilizationEntry[]> {
  const grouped = new Map<string, DriverUtilizationEntry[]>();

  for (const entry of entries) {
    const existing = grouped.get(entry.driver_id) || [];
    existing.push(entry);
    grouped.set(entry.driver_id, existing);
  }

  return grouped;
}

// Get summary per driver
export function getDriverSummaries(entries: DriverUtilizationEntry[]): Array<{
  driverId: string;
  driverName: string;
  summary: DriverUtilizationSummary;
}> {
  const grouped = groupByDriver(entries);
  const summaries: Array<{ driverId: string; driverName: string; summary: DriverUtilizationSummary }> = [];

  grouped.forEach((driverEntries, driverId) => {
    summaries.push({
      driverId,
      driverName: driverEntries[0]?.driver_name || "Onbekend",
      summary: calculateUtilizationSummary(driverEntries),
    });
  });

  // Sort by total revenue descending
  return summaries.sort((a, b) => b.summary.totalRevenue - a.summary.totalRevenue);
}
