import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { nl } from "date-fns/locale";
import { Car, Plane, Briefcase, Building2, TrendingUp, Users } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" }).format(value);

interface RideTypeStats {
  count: number;
  revenue: number;
  avgPrice: number;
}

const rideTypeConfig: Record<string, { label: string; icon: typeof Car; color: string }> = {
  standard: { label: "Stadsrit", icon: Car, color: "text-blue-500" },
  airport: { label: "Luchthaven", icon: Plane, color: "text-emerald-500" },
  executive_half: { label: "Executive Halve Dag", icon: Briefcase, color: "text-amber-500" },
  executive_full: { label: "Executive Volledige Dag", icon: Briefcase, color: "text-purple-500" },
};

export default function BusinessRevenueBreakdown() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const monthStart = startOfMonth(new Date(year, month, 1));
  const monthEnd = endOfMonth(monthStart);

  const { data, isLoading } = useQuery({
    queryKey: ["business-revenue-breakdown", year, month],
    queryFn: async () => {
      // Get all completed rides this month
      const { data: rides, error } = await supabase
        .from("rides")
        .select("ride_type, price, payment_method, corporate_discount_applied, customer_id")
        .eq("status", "completed")
        .gte("completed_at", monthStart.toISOString())
        .lte("completed_at", monthEnd.toISOString());

      if (error) throw error;

      const byType: Record<string, RideTypeStats> = {};
      let corporateCount = 0;
      let nonCorporateCount = 0;
      let totalRevenue = 0;
      let totalDiscount = 0;
      const corporateCustomers = new Set<string>();

      (rides || []).forEach((r) => {
        const type = r.ride_type || "standard";
        if (!byType[type]) byType[type] = { count: 0, revenue: 0, avgPrice: 0 };
        byType[type].count++;
        byType[type].revenue += r.price || 0;
        totalRevenue += r.price || 0;

        if (r.payment_method === "invoice") {
          corporateCount++;
          if (r.customer_id) corporateCustomers.add(r.customer_id);
          totalDiscount += r.corporate_discount_applied || 0;
        } else {
          nonCorporateCount++;
        }
      });

      // Calculate averages
      Object.values(byType).forEach((s) => {
        s.avgPrice = s.count > 0 ? s.revenue / s.count : 0;
      });

      return {
        byType,
        corporateCount,
        nonCorporateCount,
        totalRevenue,
        totalDiscount,
        uniqueCorporateCustomers: corporateCustomers.size,
        totalRides: (rides || []).length,
      };
    },
  });

  const corporateRatio =
    data && data.totalRides > 0
      ? Math.round((data.corporateCount / data.totalRides) * 100)
      : 0;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Omzet per Rittype
          </CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => setCurrentDate(new Date(year, month - 1, 1))}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm font-medium min-w-[120px] text-center">
              {format(currentDate, "MMMM yyyy", { locale: nl })}
            </span>
            <Button variant="ghost" size="icon" onClick={() => setCurrentDate(new Date(year, month + 1, 1))}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : data ? (
          <>
            {/* Summary row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-muted/50 rounded-lg">
                <p className="text-sm text-muted-foreground">Totale omzet</p>
                <p className="text-2xl font-bold text-primary">{formatCurrency(data.totalRevenue)}</p>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">Corporate ratio</p>
                </div>
                <p className="text-2xl font-bold">{corporateRatio}%</p>
                <p className="text-xs text-muted-foreground">
                  {data.corporateCount} corporate / {data.nonCorporateCount} particulier
                </p>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg">
                <p className="text-sm text-muted-foreground">Zakelijke klanten</p>
                <p className="text-2xl font-bold">{data.uniqueCorporateCustomers}</p>
              </div>
              <div className="p-4 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">Premium korting</p>
                </div>
                <p className="text-2xl font-bold text-amber-500">{formatCurrency(data.totalDiscount)}</p>
              </div>
            </div>

            {/* Per ride type */}
            <div className="space-y-3">
              {Object.entries(rideTypeConfig).map(([type, cfg]) => {
                const stats = data.byType[type];
                if (!stats || stats.count === 0) return null;
                const Icon = cfg.icon;
                const revenuePercent =
                  data.totalRevenue > 0 ? (stats.revenue / data.totalRevenue) * 100 : 0;

                return (
                  <div
                    key={type}
                    className="flex items-center gap-4 p-4 bg-secondary rounded-lg"
                  >
                    <Icon className={`h-6 w-6 ${cfg.color} shrink-0`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{cfg.label}</p>
                        <Badge variant="secondary" className="text-xs">
                          {stats.count} ritten
                        </Badge>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2 mt-2">
                        <div
                          className="bg-primary h-2 rounded-full transition-all"
                          style={{ width: `${revenuePercent}%` }}
                        />
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold">{formatCurrency(stats.revenue)}</p>
                      <p className="text-xs text-muted-foreground">
                        gem. {formatCurrency(stats.avgPrice)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}
