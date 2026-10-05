import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { useCostSplitPeriods } from "@/hooks/useProfitability";
import type { ProfDriver } from "@/lib/profitability";

const MONTHS = ["januari", "februari", "maart", "april", "mei", "juni", "juli", "augustus", "september", "oktober", "november", "december"];
const fmt = (d: string) => { const [y, m] = d.split("-").map(Number); return `${MONTHS[m - 1]} ${y}`; };

export function CostSplitCard({ drivers }: { drivers: ProfDriver[] }) {
  const qc = useQueryClient();
  const { data: periods = [] } = useCostSplitPeriods();
  const [newMonth, setNewMonth] = useState("");
  const [busy, setBusy] = useState(false);

  const refresh = () => { qc.invalidateQueries({ queryKey: ["cost-split-periods"] }); qc.invalidateQueries({ queryKey: ["profitability"] }); };

  const toggle = async (id: string, ids: string[], driverId: string, on: boolean) => {
    const next = on ? [...ids, driverId] : ids.filter((x) => x !== driverId);
    const { error } = await supabase.from("cost_split_periods").update({ driver_ids: next }).eq("id", id);
    if (error) toast.error("Opslaan mislukt", { description: error.message }); else refresh();
  };
  const add = async () => {
    if (!newMonth) return;
    setBusy(true);
    const { error } = await supabase.from("cost_split_periods").insert({ start_month: `${newMonth}-01`, driver_ids: drivers.map((d) => d.id) });
    setBusy(false);
    if (error) toast.error("Toevoegen mislukt", { description: error.code === "23505" ? "Voor die maand bestaat al een periode." : error.message });
    else { setNewMonth(""); refresh(); }
  };
  const remove = async (id: string) => {
    const { error } = await supabase.from("cost_split_periods").delete().eq("id", id);
    if (error) toast.error("Verwijderen mislukt", { description: error.message }); else refresh();
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Kostenverdeling per periode</CardTitle>
        <p className="text-sm text-muted-foreground">Vanaf de gekozen maand worden de kosten gelijk verdeeld over de aangevinkte chauffeurs (tot de volgende periode begint).</p>
      </CardHeader>
      <CardContent className="space-y-3">
        {periods.map((p, i) => {
          const end = periods[i + 1];
          return (
            <div key={p.id} className="rounded-lg border border-border p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium capitalize">
                  Vanaf {fmt(p.start_month)}{end ? ` t.e.m. ${fmt(new Date(Date.UTC(+end.start_month.slice(0, 4), +end.start_month.slice(5, 7) - 2, 1)).toISOString().slice(0, 10))}` : ""}
                  <span className="text-muted-foreground font-normal normal-case"> · gedeeld door {p.driver_ids.filter((id) => drivers.some((d) => d.id === id)).length}</span>
                </p>
                <Button size="icon" variant="ghost" onClick={() => remove(p.id)} aria-label="Periode verwijderen"><Trash2 className="h-4 w-4" /></Button>
              </div>
              <div className="flex flex-wrap gap-4">
                {drivers.map((d) => (
                  <label key={d.id} className="flex items-center gap-2 text-sm">
                    <Checkbox checked={p.driver_ids.includes(d.id)} onCheckedChange={(v) => toggle(p.id, p.driver_ids, d.id, v === true)} />
                    {d.name}
                  </label>
                ))}
              </div>
            </div>
          );
        })}
        {periods.length === 0 && <p className="text-sm text-muted-foreground">Geen periodes: kosten worden over alle chauffeurs verdeeld.</p>}
        <div className="flex gap-2 items-center">
          <Input type="month" value={newMonth} onChange={(e) => setNewMonth(e.target.value)} className="w-[180px]" />
          <Button size="sm" onClick={add} disabled={!newMonth || busy}><Plus className="h-4 w-4 mr-1" />Periode toevoegen</Button>
        </div>
      </CardContent>
    </Card>
  );
}
