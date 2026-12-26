import { ResponsiveContainer, ComposedChart, BarChart, Bar, Line, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { eur } from "@/components/admin/profitability/MonthlyCostsCard";
import { ActivityResultsCard } from "./ActivityResultsCard";
import type { activityResults } from "@/lib/activities";
import { APEX_BRANDS, type OverviewMonth } from "@/lib/companyOverview";
import { cn } from "@/lib/utils";
import { APEX, MONTHS, NEG, POS, TAXI, shortLabel, tooltipStyle, type Selection } from "./shared";

/** The company's totals: where the revenue comes from, and revenue, costs and result per month. */
export function OverviewTab({ sel, activities, trend, label }: { sel: Selection; activities: ReturnType<typeof activityResults>; trend: OverviewMonth[]; label: string }) {
  const sources: [string, number, string][] = [
    ["Taxi · eigen ritten", sel.fradesRevenue, TAXI],
    ["Taxi · Uber", sel.uberRevenue, TAXI],
    ...APEX_BRANDS.map((b) => [`APEX · ${b}`, sel.apexByBrand[b] ?? 0, APEX] as [string, number, string]),
    ...Object.entries(sel.apexByBrand).filter(([b]) => !(APEX_BRANDS as readonly string[]).includes(b)).map(([b, v]) => [`APEX · ${b}`, v, APEX] as [string, number, string]),
    ["APEX · externe omzet chauffeurs (Apex Tracker)", sel.apexExternal, APEX],
  ];
  const max = Math.max(1, ...sources.map((s) => s[1]));
  const chart = trend.map((t) => ({ name: shortLabel(t.key), Taxi: Math.round(t.taxiRevenue), APEX: Math.round(t.apexRevenue), Kosten: Math.round(t.cost), Resultaat: Math.round(t.result), hasCosts: t.hasCosts }));

  return (<>
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-base">Waar komt de omzet vandaan · <span className="capitalize">{label}</span></CardTitle></CardHeader>
      <CardContent className="space-y-2">
        {sources.map(([name, v, color]) => (
          <div key={name}>
            <div className="flex justify-between text-sm"><span>{name}</span><span className="tabular-nums font-medium">{eur(v)}</span></div>
            <div className="h-2 rounded bg-muted overflow-hidden"><div className="h-full rounded" style={{ width: `${(v / max) * 100}%`, backgroundColor: color }} /></div>
          </div>
        ))}
      </CardContent>
    </Card>

    <ActivityResultsCard data={activities} label={label} />

    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Omzet en kosten per maand</CardTitle></CardHeader>
        <CardContent><div className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chart}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} tickFormatter={(v) => `€${v}`} />
              <Tooltip formatter={(v: number) => eur(v)} contentStyle={tooltipStyle} />
              <Legend />
              <Bar dataKey="Taxi" stackId="o" fill={TAXI} stroke="hsl(var(--card))" strokeWidth={2} />
              <Bar dataKey="APEX" stackId="o" fill={APEX} stroke="hsl(var(--card))" strokeWidth={2} radius={[4, 4, 0, 0]} />
              <Line dataKey="Kosten" stroke="hsl(var(--foreground))" strokeWidth={2} dot={{ r: 4 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div></CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Resultaat per maand</CardTitle></CardHeader>
        <CardContent><div className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chart}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 11 }} tickFormatter={(v) => `€${v}`} />
              <Tooltip formatter={(v: number) => eur(v)} contentStyle={tooltipStyle}
                labelFormatter={(l: string) => chart.find((c) => c.name === l)?.hasCosts === false ? `${l} · geen kosten ingevuld` : l} />
              <ReferenceLine y={0} className="stroke-border" />
              <Bar dataKey="Resultaat" radius={[4, 4, 4, 4]}>
                {chart.map((c) => <Cell key={c.name} fill={c.Resultaat >= 0 ? "hsl(142, 71%, 40%)" : "hsl(var(--destructive))"} fillOpacity={c.hasCosts ? 1 : 0.35} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="text-xs text-muted-foreground mt-2">Lichte balken: maand zonder ingevulde kosten.</p>
        </CardContent>
      </Card>
    </div>

    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-base">Per maand</CardTitle></CardHeader>
      <CardContent>
        <Table>
          <TableHeader><TableRow><TableHead>Maand</TableHead><TableHead className="text-right">Taxi</TableHead><TableHead className="text-right">APEX</TableHead><TableHead className="text-right">Kosten</TableHead><TableHead className="text-right">Resultaat</TableHead></TableRow></TableHeader>
          <TableBody>
            {[...trend].reverse().map((t) => (
              <TableRow key={t.key}>
                <TableCell><span className="capitalize">{MONTHS[+t.key.slice(5) - 1]}</span> {t.key.slice(0, 4)}{!t.hasCosts && <span className="text-xs text-muted-foreground"> · geen kosten</span>}</TableCell>
                <TableCell className="text-right tabular-nums">{eur(t.taxiRevenue)}</TableCell>
                <TableCell className="text-right tabular-nums">{eur(t.apexRevenue)}</TableCell>
                <TableCell className="text-right tabular-nums">{eur(t.cost)}</TableCell>
                <TableCell className={cn("text-right tabular-nums font-medium", t.result >= 0 ? POS : NEG)}>{eur(t.result)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  </>);
}
