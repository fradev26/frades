import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { parseCostCsv, importPreview, type CsvParseResult, type ImportPreviewMonth } from "@/lib/costCsv";
import { useUpdateBlocker } from "@/lib/updateBlockers";
import { eur } from "./MonthlyCostsCard";
import type { ProfDriver } from "@/lib/profitability";
import { staleStart } from "@/lib/driverBalance";
import { staleMessage } from "@/lib/staleStartMessage";
import { normalize } from "@/hooks/useDriverBalance";

export function CostImportDialog({ drivers }: { drivers: ProfDriver[] }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [parsed, setParsed] = useState<CsvParseResult | null>(null);
  const [preview, setPreview] = useState<ImportPreviewMonth[]>([]);
  const [busy, setBusy] = useState(false);
  useUpdateBlocker("cost-import", open);

  const onFile = async (f: File) => {
    const r = parseCostCsv(await f.text(), drivers);
    setParsed(r);
    const months = [...new Set(r.rows.map((x) => `${x.month}-01`))];
    if (!months.length) { setPreview([]); return; }
    const { data, error } = await supabase.from("monthly_costs").select("month, amount").in("month", months);
    if (error) { toast.error(error.message); return; }
    setPreview(importPreview(r.rows, (data ?? []).map((d) => ({ month: d.month, amount: Number(d.amount) }))));
  };
  const doImport = async () => {
    if (!parsed?.rows.length) return;
    setBusy(true);
    const { error } = await supabase.rpc("replace_monthly_costs", {
      p_rows: parsed.rows.map((r) => ({ month: `${r.month}-01`, category: r.category, description: r.description, amount: r.amount, driver_id: r.driver_id ?? "", allocation: r.allocation, activity: r.activity ?? "" })),
    });
    setBusy(false);
    if (error) { toast.error(`Import mislukt: ${error.message}`); return; }
    toast.success(`${parsed.rows.length} kostenlijnen geïmporteerd voor ${preview.length} maand(en)`);
    qc.invalidateQueries({ queryKey: ["monthly-costs"] }); qc.invalidateQueries({ queryKey: ["profitability"] }); qc.invalidateQueries({ queryKey: ["driver-balance"] }); qc.invalidateQueries({ queryKey: ["my-balance"] });
    const imported = preview.map((p) => p.month);
    setOpen(false); setParsed(null); setPreview([]);
    // Startsaldi op of na een vervangen maand kunnen verouderd zijn.
    const { data: starts } = await supabase.from("driver_balance_entries").select("driver_id, month").eq("type", "startsaldo").is("revoked_at", null);
    for (const st of starts ?? []) {
      if (!imported.some((m) => m <= st.month.slice(0, 7))) continue;
      const { data: raw } = await supabase.rpc("get_driver_balance", { p_driver_id: st.driver_id });
      if (!raw) continue;
      const bd = normalize(raw);
      const stale = staleStart(bd);
      if (stale) toast.warning(`${bd.name}: ${staleMessage(stale)}`, { duration: 15000 });
    }
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}><Upload className="h-4 w-4 mr-1" />CSV importeren</Button>
      <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) { setParsed(null); setPreview([]); } }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Kosten importeren (CSV)</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Kolommen: maand (yyyy-mm), categorie, omschrijving, bedrag excl. BTW, chauffeur (naam of leeg = gedeeld), optioneel verdeling (gelijk, km, uren of wagen; standaard uren voor Brandstof/laden en Onderhoud, en wagen voor leasing en autoverzekering), optioneel activiteit (leeg = algemeen). Enkel de maanden in het bestand worden vervangen.</p>
          <input type="file" accept=".csv,text/csv" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} className="text-sm" />
          {parsed && parsed.errors.length > 0 && (
            <div className="rounded-md border border-destructive/40 p-3 text-sm space-y-1">
              {parsed.errors.map((er) => <p key={er}>{er}</p>)}
            </div>
          )}
          {preview.length > 0 && (
            <div className="rounded-md border border-border divide-y divide-border text-sm">
              <div className="grid grid-cols-5 gap-2 p-2 font-medium"><span>Maand</span><span>Lijnen</span><span className="text-right">Oud</span><span className="text-right">Nieuw</span><span className="text-right">Verschil</span></div>
              {preview.map((p) => (
                <div key={p.month} className="grid grid-cols-5 gap-2 p-2 tabular-nums"><span>{p.month}</span><span>{p.lines}</span><span className="text-right">{eur(p.oldTotal, 2)}</span><span className="text-right">{eur(p.newTotal, 2)}</span><span className="text-right">{eur(p.diff, 2)}</span></div>
              ))}
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Annuleren</Button>
            <Button onClick={doImport} disabled={busy || !parsed?.rows.length || (parsed?.errors.length ?? 0) > 0}>Importeren</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
