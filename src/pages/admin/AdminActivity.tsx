import { Link, Navigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { NEG, POS, Tile, Warning, shortLabel } from "@/components/admin/finance/shared";
import { eur } from "@/components/admin/profitability/MonthlyCostsCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toApexLines, useApexRevenue } from "@/hooks/useApexRevenue";
import { monthKeyOf, useExternalRevenue, useProfitability } from "@/hooks/useProfitability";
import { supabase } from "@/integrations/supabase/client";
import { ACTIVITIES, activityResults, type Activity } from "@/lib/activities";
import { overviewMonth } from "@/lib/companyOverview";
import { fetchAllPages } from "@/lib/fetchAllPages";
import { cn } from "@/lib/utils";

const MONTHS_SHOWN = 12;

interface Line { id: string; period: string; text: string; amount: number }
const Lines = ({ title, lines, empty }: { title: string; lines: Line[]; empty: string }) => (
  <Card>
    <CardHeader className="pb-2"><CardTitle className="text-base">{title}</CardTitle></CardHeader>
    <CardContent className="space-y-1">
      {lines.length === 0 && <p className="text-sm text-muted-foreground">{empty}</p>}
      {lines.map((l) => (
        <div key={l.id} className="flex items-center gap-3 py-1.5 border-b border-border last:border-0 text-sm">
          <span className="w-28 shrink-0 text-muted-foreground">{l.period}</span>
          <span className="flex-1 min-w-0 truncate">{l.text}</span>
          <span className="font-semibold tabular-nums">{eur(l.amount, 2)}</span>
        </div>
      ))}
    </CardContent>
  </Card>
);

function ActivityView({ activity }: { activity: Activity }) {
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth() - MONTHS_SHOWN + 1, 1);
  const fromKey = monthKeyOf(first.getFullYear(), first.getMonth()), toKey = monthKeyOf(now.getFullYear(), now.getMonth());
  const isTaxi = activity.id === "Taxi";
  const profit = useProfitability(first.getFullYear(), first.getMonth(), now.getFullYear(), now.getMonth());
  const apex = useApexRevenue();
  const external = useExternalRevenue();
  const costs = useQuery({
    // Under "monthly-costs", so that saving a cost refreshes this list too.
    queryKey: ["monthly-costs", "activity", activity.id, fromKey, toKey],
    queryFn: () => fetchAllPages((a, b) => supabase.from("monthly_costs").select("id, month, category, description, amount")
      .eq("activity", activity.id).gte("month", `${fromKey}-01`).lte("month", `${toKey}-01`).order("month", { ascending: false }).order("id").range(a, b)),
  });

  const parts = [profit, apex, external, costs];
  const failed = parts.some((p) => p.isError && !p.data);
  const ready = profit.data && apex.data && external.data && costs.data;
  const data = profit.data, lines = toApexLines(apex.data ?? []);
  const months = ready && data ? data.monthKeys.map((key) => ({
    key, ...activityResults(overviewMonth(key, data, lines), data.costs, [key]).rows.find((r) => r.activity.id === activity.id)!,
  })).reverse() : [];
  const total = (f: (m: (typeof months)[number]) => number) => months.reduce((s, m) => s + f(m), 0);

  const revenueLines: Line[] = [
    ...(apex.data ?? []).filter((r) => r.brand === activity.id && r.month.slice(0, 7) >= fromKey && r.month.slice(0, 7) <= toKey)
      .map((r) => ({ id: r.id, key: r.month, period: shortLabel(r.month.slice(0, 7)), text: r.description || activity.label, amount: r.amount })),
    ...(activity.id === "Tracker" ? external.data ?? [] : []).filter((r) => r.start_month.slice(0, 7) <= toKey && r.end_month.slice(0, 7) >= fromKey)
      .map((r) => {
        const a = shortLabel(r.start_month.slice(0, 7)), b = shortLabel(r.end_month.slice(0, 7));
        return { id: r.id, key: r.start_month, period: a === b ? a : `${a} – ${b}`, text: r.description || r.source, amount: r.amount };
      }),
  ].sort((a, b) => b.key.localeCompare(a.key));
  const costLines: Line[] = (costs.data ?? []).map((c) => ({
    id: c.id, period: shortLabel(c.month.slice(0, 7)), text: [c.category, c.description].filter(Boolean).join(" · "), amount: Number(c.amount),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">{activity.label}</h1>
          <p className="text-muted-foreground">Laatste {MONTHS_SHOWN} maanden · bedragen excl. BTW ({Math.round(activity.vatRate * 100)}%)</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isTaxi ? <Button asChild variant="outline"><Link to="/admin/rides">Ritten</Link></Button>
            : <Button asChild variant="outline"><Link to="/dashboard?tab=apex">{activity.id === "Tracker" ? "Omzet bekijken" : "Omzet invullen"}</Link></Button>}
          <Button asChild variant="outline"><Link to="/dashboard?tab=kosten">Kosten toewijzen</Link></Button>
        </div>
      </div>
      {failed ? <Warning>De cijfers konden niet volledig geladen worden. Vernieuw de pagina.</Warning> : !ready ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-24" />)}</div>
      ) : (<>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Tile label="Omzet" value={eur(total((m) => m.revenue))} sub={`Deze maand ${eur(months[0].revenue)} · vorige maand ${eur(months[1].revenue)}`} />
          <Tile label="Toegewezen kosten" value={eur(total((m) => m.cost))} sub="Zonder de algemene kosten" />
          <Tile label="Resultaat" value={eur(total((m) => m.result))} tone={total((m) => m.result) >= 0 ? "pos" : "neg"} />
        </div>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-base">Per maand</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader><TableRow><TableHead>Maand</TableHead><TableHead className="text-right">Omzet</TableHead><TableHead className="text-right">Kosten</TableHead><TableHead className="text-right">Resultaat</TableHead></TableRow></TableHeader>
              <TableBody>
                {months.map((m) => (
                  <TableRow key={m.key}>
                    <TableCell>{shortLabel(m.key)}</TableCell>
                    <TableCell className="text-right tabular-nums">{eur(m.revenue)}</TableCell>
                    <TableCell className="text-right tabular-nums">{eur(m.cost)}</TableCell>
                    <TableCell className={cn("text-right tabular-nums font-medium", m.result >= 0 ? POS : NEG)}>{eur(m.result)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        {!isTaxi && <Lines title="Omzetlijnen" lines={revenueLines} empty="Nog geen omzet in deze periode." />}
        <Lines title="Kostenlijnen" lines={costLines} empty="Nog geen kosten aan deze activiteit toegewezen." />
      </>)}
    </div>
  );
}

/** Read-only page of one activity; revenue and costs are entered on /dashboard only. */
export default function AdminActivity() {
  const { slug } = useParams();
  const activity = ACTIVITIES.find((a) => a.slug === slug);
  if (!activity) return <Navigate to="/admin" replace />;
  return <AdminLayout><ActivityView key={activity.id} activity={activity} /></AdminLayout>;
}
