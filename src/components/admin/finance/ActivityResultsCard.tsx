import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { eur } from "@/components/admin/profitability/MonthlyCostsCard";
import { activityPath, type activityResults } from "@/lib/activities";
import { cn } from "@/lib/utils";
import { NEG, POS } from "./shared";

const Amount = ({ v, tone }: { v: number; tone?: boolean }) => (
  <TableCell className={cn("text-right tabular-nums", tone && "font-medium", tone && (v >= 0 ? POS : NEG))}>{eur(v)}</TableCell>
);

/** Revenue, own costs and result per activity. Costs without an activity stay on their own line, so the total equals the tiles. */
export function ActivityResultsCard({ data, label }: { data: ReturnType<typeof activityResults>; label: string }) {
  const revenue = data.rows.reduce((s, r) => s + r.revenue, 0);
  const cost = data.rows.reduce((s, r) => s + r.cost, 0) + data.generalCost;
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Resultaat per activiteit · <span className="capitalize">{label}</span></CardTitle>
        <p className="text-sm text-muted-foreground">Enkel met de kosten die aan een activiteit toegewezen zijn. Toewijzen doe je op het tabblad Kosten.</p>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader><TableRow><TableHead>Activiteit</TableHead><TableHead className="text-right">Omzet</TableHead><TableHead className="text-right">Kosten</TableHead><TableHead className="text-right">Resultaat</TableHead></TableRow></TableHeader>
          <TableBody>
            {data.rows.map((r) => (
              <TableRow key={r.activity.id}>
                <TableCell><Link to={activityPath(r.activity)} className="underline-offset-4 hover:underline">{r.activity.label}</Link></TableCell>
                <Amount v={r.revenue} /><Amount v={r.cost} /><Amount v={r.result} tone />
              </TableRow>
            ))}
            <TableRow>
              <TableCell className="text-muted-foreground">Algemene kosten, niet toegewezen</TableCell>
              <TableCell /><Amount v={data.generalCost} /><Amount v={-data.generalCost} tone />
            </TableRow>
          </TableBody>
          <TableFooter><TableRow><TableCell>Totaal</TableCell><Amount v={revenue} /><Amount v={cost} /><Amount v={revenue - cost} tone /></TableRow></TableFooter>
        </Table>
      </CardContent>
    </Card>
  );
}
