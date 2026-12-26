import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import RevenueTrendChart from "@/components/admin/charts/RevenueTrendChart";
import { Tile, Warning } from "@/components/admin/finance/shared";
import { eur } from "@/components/admin/profitability/MonthlyCostsCard";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useDashboardRevenue } from "@/hooks/useDashboardRevenue";
import { useTaxiToday } from "@/hooks/useTaxiToday";
import { ACTIVITIES, activityPath, activityRevenue } from "@/lib/activities";

const Heading = ({ title, sub }: { title: string; sub: string }) => (
  <div>
    <h2 className="text-lg font-semibold text-foreground">{title}</h2>
    <p className="text-sm text-muted-foreground">{sub}</p>
  </div>
);

/** Start page of the admin: every activity side by side, then what is going on in the taxi today. */
export function ActivityDashboard() {
  const { data: revenue, isLoading, isError } = useDashboardRevenue();
  const { data: taxi, isLoading: taxiLoading, isError: taxiError } = useTaxiToday();
  const skeletons = (n: number) => Array.from({ length: n }).map((_, i) => <Skeleton key={i} className="h-28" />);

  return (
    <div className="space-y-6">
      <Heading title="Activiteiten deze maand" sub="Omzet excl. BTW, zoals in het financieel overzicht" />
      {isError && !revenue ? <Warning>De omzetcijfers konden niet geladen worden. Vernieuw de pagina.</Warning> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoading || !revenue ? skeletons(6) : (<>
            {ACTIVITIES.map((a) => (
              <Link key={a.id} to={activityPath(a)} className="group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Card className="h-full transition-colors group-hover:border-primary"><CardContent className="p-4">
                  <p className="flex items-center justify-between text-sm font-medium">{a.label}<ArrowRight className="h-4 w-4 text-muted-foreground" /></p>
                  <p className="text-2xl font-bold tabular-nums mt-1">{eur(activityRevenue(revenue.month, a.id))}</p>
                  <p className="text-xs text-muted-foreground mt-1">Vorige maand {eur(activityRevenue(revenue.lastMonth, a.id))}</p>
                </CardContent></Card>
              </Link>
            ))}
            <Link to="/dashboard" className="group rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Card className="h-full bg-muted/50 transition-colors group-hover:border-primary"><CardContent className="p-4">
                <p className="flex items-center justify-between text-sm font-medium">Alles samen<ArrowRight className="h-4 w-4 text-muted-foreground" /></p>
                <p className="text-2xl font-bold tabular-nums mt-1">{eur(revenue.month.totalRevenue)}</p>
                <p className="text-xs text-muted-foreground mt-1">Vorige maand {eur(revenue.lastMonth.totalRevenue)}</p>
              </CardContent></Card>
            </Link>
          </>)}
        </div>
      )}

      <Heading title="Taxi vandaag" sub="Ritten en omzet excl. BTW, met Uber" />
      {taxiError && !taxi && <Warning>De ritcijfers konden niet geladen worden. Vernieuw de pagina.</Warning>}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {taxiLoading || isLoading ? skeletons(4) : (<>
          <Tile label="Ritten vandaag" value={taxi ? String(taxi.ridesToday) : "–"} sub={taxi ? `${taxi.activeRides} nu onderweg` : undefined} />
          <Tile label="Omzet vandaag" value={revenue ? eur(revenue.today) : "–"} sub={revenue ? `Deze week ${eur(revenue.week)}` : undefined} />
          <Tile label="Voltooide ritten deze maand" value={taxi ? String(taxi.ridesThisMonth) : "–"} />
          <Tile label="Openstaande facturen" value={taxi ? String(taxi.openInvoices) : "–"} sub={taxi && taxi.openInvoices > 0 ? eur(taxi.openInvoicesAmount) : undefined} />
        </>)}
      </div>
      {revenue && <RevenueTrendChart data={revenue.trend} />}
    </div>
  );
}
