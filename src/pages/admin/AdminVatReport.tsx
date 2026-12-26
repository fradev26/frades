import { useMemo, useState } from "react";
import { toApexLines, useApexRevenue } from "@/hooks/useApexRevenue";
import { useExternalRevenue } from "@/hooks/useProfitability";
import { fetchAllPages } from "@/lib/fetchAllPages";
import { vatRows, vatTotal } from "@/lib/vatOverview";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Tile, Warning } from "@/components/admin/finance/shared";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Download, FileSpreadsheet, FileText, Loader2 } from "lucide-react";
import { fromZonedTime } from "date-fns-tz";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const ratePct = (r: number) => `${Math.round(r * 100)}%`;
const TZ = "Europe/Brussels";
const VAT_RATE = 0.06;

function quarterRange(year: number, quarter: number) {
  const startMonth = (quarter - 1) * 3; // 0,3,6,9
  const endMonth = startMonth + 3;
  const start = fromZonedTime(
    `${year}-${String(startMonth + 1).padStart(2, "0")}-01T00:00:00.000`,
    TZ,
  );
  const endYear = endMonth === 12 ? year + 1 : year;
  const endMonthNorm = endMonth === 12 ? 1 : endMonth + 1;
  const end = fromZonedTime(
    `${endYear}-${String(endMonthNorm).padStart(2, "0")}-01T00:00:00.000`,
    TZ,
  );
  return { start, end };
}

const eur = (n: number) =>
  new Intl.NumberFormat("nl-BE", {
    style: "currency",
    currency: "EUR",
  }).format(n);

const fmtDateTime = (iso: string) =>
  new Intl.DateTimeFormat("nl-BE", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: TZ,
  }).format(new Date(iso));

const paymentLabel = (m: string | null) => {
  if (!m) return "Onbekend";
  if (m === "cash") return "Cash";
  if (m === "invoice") return "Factuur";
  if (m === "wallet") return "Wallet";
  return "Kaart";
};

export default function AdminVatReport() {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentQuarter = Math.floor(now.getMonth() / 3) + 1;

  const [year, setYear] = useState<number>(currentYear);
  const [quarter, setQuarter] = useState<number>(currentQuarter);

  const { start, end } = useMemo(
    () => quarterRange(year, quarter),
    [year, quarter],
  );

  const monthKeys = useMemo(
    () => [1, 2, 3].map((i) => `${year}-${String((quarter - 1) * 3 + i).padStart(2, "0")}`),
    [year, quarter],
  );
  const apex = useApexRevenue();
  const external = useExternalRevenue();
  const uber = useQuery({
    queryKey: ["admin-vat-report-uber", year, quarter],
    queryFn: async () => {
      const last = new Date(Date.UTC(year, quarter * 3, 0)).toISOString().slice(0, 10);
      const receipts = await fetchAllPages((from, to) => supabase.from("driver_daily_receipts").select("id, amount")
        .gte("date", `${monthKeys[0]}-01`).lte("date", last).order("id").range(from, to));
      return receipts.reduce((s, x) => s + Number(x.amount || 0), 0);
    },
  });

  const ridesQuery = useQuery({
    queryKey: ["admin-vat-report", year, quarter],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("rides")
        .select(
          "id, completed_at, pickup_time, pickup_location, dropoff_location, customer_name, price, payment_method, status, ride_type, business_account_id",
        )
        .eq("status", "completed")
        .gte("completed_at", start.toISOString())
        .lt("completed_at", end.toISOString())
        .order("completed_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  const rides = ridesQuery.data;
  const parts = [ridesQuery, uber, apex, external];
  const isLoading = parts.some((p) => p.isLoading);
  const isError = parts.some((p) => p.isError && p.data === undefined);

  const rows = useMemo(() => {
    return (rides ?? []).map((r) => {
      const total = Number(r.price ?? 0);
      const excl = total / (1 + VAT_RATE);
      const vat = total - excl;
      return {
        id: r.id,
        completed_at: r.completed_at as string,
        payment: paymentLabel(r.payment_method as string | null),
        total,
        excl,
        vat,
      };
    });
  }, [rides]);

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => {
        acc.total += r.total;
        acc.excl += r.excl;
        acc.vat += r.vat;
        acc.count += 1;
        return acc;
      },
      { total: 0, excl: 0, vat: 0, count: 0 },
    );
  }, [rows]);

  const byPayment = useMemo(() => {
    const m = new Map<
      string,
      { count: number; total: number; excl: number; vat: number }
    >();
    rows.forEach((r) => {
      const cur = m.get(r.payment) ?? {
        count: 0,
        total: 0,
        excl: 0,
        vat: 0,
      };
      cur.count += 1;
      cur.total += r.total;
      cur.excl += r.excl;
      cur.vat += r.vat;
      m.set(r.payment, cur);
    });
    return Array.from(m.entries()).map(([k, v]) => ({ payment: k, ...v }));
  }, [rows]);

  const byActivity = vatRows({
    ridesIncl: totals.total,
    uberIncl: uber.data ?? 0,
    apex: toApexLines(apex.data ?? []),
    external: (external.data ?? []).map((e) => ({ driver_id: e.driver_id, startKey: e.start_month.slice(0, 7), endKey: e.end_month.slice(0, 7), amount: e.amount })),
    monthKeys,
  });
  const all = vatTotal(byActivity), low = vatTotal(byActivity, 0.06), high = vatTotal(byActivity, 0.21);
  // A missing part would give a total that is too low, so nothing is shown or exported then.
  const cannotExport = isLoading || isError || all.incl === 0;

  const filenameBase = `frades-btw-Q${quarter}-${year}`;

  const exportXlsx = () => {
    const wb = XLSX.utils.book_new();

    const detailRows = rows.map((r) => ({
      "Rit ID": r.id,
      Datum: fmtDateTime(r.completed_at),
      Betaling: r.payment,
      "Bedrag excl. BTW (€)": Number(r.excl.toFixed(2)),
      "BTW 6% (€)": Number(r.vat.toFixed(2)),
      "Totaal incl. BTW (€)": Number(r.total.toFixed(2)),
    }));
    const detail = XLSX.utils.json_to_sheet(detailRows);
    XLSX.utils.book_append_sheet(wb, detail, "Ritten");

    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(
      [...byActivity, { label: "Totaal", rate: null, ...all }].map((a) => ({
        Activiteit: a.label,
        "BTW-tarief": a.rate === null ? "" : ratePct(a.rate),
        "Bedrag excl. BTW (€)": Number(a.excl.toFixed(2)),
        "BTW (€)": Number(a.vat.toFixed(2)),
        "Totaal incl. BTW (€)": Number(a.incl.toFixed(2)),
      })),
    ), "Per activiteit");

    const summary = XLSX.utils.json_to_sheet([
      { Omschrijving: "Periode", Waarde: `Q${quarter} ${year}` },
      { Omschrijving: "Aantal ritten", Waarde: totals.count },
      {
        Omschrijving: "Totaal excl. BTW (€)",
        Waarde: Number(totals.excl.toFixed(2)),
      },
      { Omschrijving: "BTW 6% (€)", Waarde: Number(totals.vat.toFixed(2)) },
      {
        Omschrijving: "Totaal incl. BTW (€)",
        Waarde: Number(totals.total.toFixed(2)),
      },
      {},
      { Omschrijving: "Uitsplitsing per betaalmethode" },
      ...byPayment.map((p) => ({
        Omschrijving: p.payment,
        Waarde: `${p.count} ritten — ${eur(p.total)} (BTW ${eur(p.vat)})`,
      })),
    ]);
    XLSX.utils.book_append_sheet(wb, summary, "Eigen ritten");

    XLSX.writeFile(wb, `${filenameBase}.xlsx`);
  };

  const exportCsv = () => {
    const header = [
      "Rit ID",
      "Datum",
      "Betaling",
      "Bedrag excl. BTW",
      "BTW 6%",
      "Totaal incl. BTW",
    ];
    const esc = (s: string) => `"${String(s).replace(/"/g, '""')}"`;
    const lines = [header.map(esc).join(",")];
    rows.forEach((r) => {
      lines.push(
        [
          esc(r.id),
          esc(fmtDateTime(r.completed_at)),
          esc(r.payment),
          r.excl.toFixed(2),
          r.vat.toFixed(2),
          r.total.toFixed(2),
        ].join(","),
      );
    });
    lines.push("");
    lines.push(
      [
        esc("TOTAAL"),
        "",
        "",
        "",
        "",
        esc(`${totals.count} ritten`),
        totals.excl.toFixed(2),
        totals.vat.toFixed(2),
        totals.total.toFixed(2),
      ].join(","),
    );
    lines.push("", ["Activiteit", "BTW-tarief", "Bedrag excl. BTW", "BTW", "Totaal incl. BTW"].map(esc).join(","));
    [...byActivity, { label: "TOTAAL", rate: null, ...all }].forEach((a) =>
      lines.push([esc(a.label), esc(a.rate === null ? "" : ratePct(a.rate)), a.excl.toFixed(2), a.vat.toFixed(2), a.incl.toFixed(2)].join(",")));
    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filenameBase}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPdf = () => {
    const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
    const pageWidth = doc.internal.pageSize.getWidth();
    const marginX = 32;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text("Frades — BTW-overzicht", marginX, 40);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Periode: Q${quarter} ${year}`, marginX, 58);
    const lastDay = new Date(end.getTime() - 1);
    doc.text(
      `Datum: ${new Intl.DateTimeFormat("nl-BE", {
        dateStyle: "long",
        timeZone: TZ,
      }).format(lastDay)}`,
      marginX,
      72,
    );

    autoTable(doc, {
      startY: 90,
      head: [["Activiteit", "Tarief", "Excl. BTW", "BTW", "Incl. BTW"]],
      body: byActivity.map((a) => [a.label, ratePct(a.rate), eur(a.excl), eur(a.vat), eur(a.incl)]),
      foot: [["Totaal", "", eur(all.excl), eur(all.vat), eur(all.incl)]],
      theme: "grid",
      styles: { fontSize: 9 },
      headStyles: { fillColor: [30, 30, 30] },
      footStyles: { fillColor: [230, 230, 230], textColor: 20, fontStyle: "bold" },
      margin: { left: marginX, right: marginX },
    });

    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 20,
      head: [["Eigen ritten", "Waarde"]],
      body: [
        ["Aantal ritten", String(totals.count)],
        ["Totaal excl. BTW", eur(totals.excl)],
        ["BTW 6%", eur(totals.vat)],
        ["Totaal incl. BTW", eur(totals.total)],
      ],
      theme: "grid",
      styles: { fontSize: 9 },
      headStyles: { fillColor: [30, 30, 30] },
      margin: { left: marginX, right: marginX },
      tableWidth: 260,
    });

    let cursorY = (doc as any).lastAutoTable.finalY + 20;

    if (byPayment.length > 0) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("Uitsplitsing per betaalmethode", marginX, cursorY);
      autoTable(doc, {
        startY: cursorY + 8,
        head: [["Betaalmethode", "Aantal", "Excl. BTW", "BTW 6%", "Incl. BTW"]],
        body: byPayment.map((p) => [
          p.payment,
          String(p.count),
          eur(p.excl),
          eur(p.vat),
          eur(p.total),
        ]),
        theme: "grid",
        styles: { fontSize: 9 },
        headStyles: { fillColor: [30, 30, 30] },
        margin: { left: marginX, right: marginX },
      });
      cursorY = (doc as any).lastAutoTable.finalY + 20;
    }

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(`Ritten (${rows.length})`, marginX, cursorY);

    autoTable(doc, {
      startY: cursorY + 8,
      head: [["Datum", "Betaling", "Excl.", "BTW", "Incl."]],
      body: rows.map((r) => [
        fmtDateTime(r.completed_at),
        r.payment,
        eur(r.excl),
        eur(r.vat),
        eur(r.total),
      ]),
      foot: [
        [
          "TOTAAL",
          `${totals.count} ritten`,
          eur(totals.excl),
          eur(totals.vat),
          eur(totals.total),
        ],
      ],
      theme: "striped",
      styles: { fontSize: 8, cellPadding: 4, overflow: "linebreak" },
      headStyles: { fillColor: [30, 30, 30] },
      footStyles: { fillColor: [230, 230, 230], textColor: 20, fontStyle: "bold" },
      columnStyles: {
        0: { cellWidth: 110 },
        1: { cellWidth: 80 },
        2: { cellWidth: 90, halign: "right" },
        3: { cellWidth: 80, halign: "right" },
        4: { cellWidth: 90, halign: "right" },
      },
      margin: { left: marginX, right: marginX },
      didDrawPage: (data) => {
        const pageCount = doc.getNumberOfPages();
        doc.setFontSize(8);
        doc.setTextColor(120);
        doc.text(
          `Frades Chauffeurs Service — BTW-aangifte Q${quarter} ${year}`,
          marginX,
          doc.internal.pageSize.getHeight() - 16,
        );
        doc.text(
          `Pagina ${data.pageNumber} / ${pageCount}`,
          pageWidth - marginX,
          doc.internal.pageSize.getHeight() - 16,
          { align: "right" },
        );
        doc.setTextColor(0);
      },
    });

    doc.save(`${filenameBase}.pdf`);
  };

  const yearOptions = Array.from(
    { length: 6 },
    (_, i) => currentYear - 3 + i,
  );

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">
            BTW-overzicht per kwartaal
          </h1>
          <p className="text-muted-foreground">
            BTW op de omzet van alle activiteiten: taxi 6%, al de rest 21%.
            Aftrekbare BTW op kosten zit hier niet in.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Periode</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap items-end gap-4">
              <div className="space-y-1">
                <label className="text-sm text-muted-foreground">Jaar</label>
                <Select
                  value={String(year)}
                  onValueChange={(v) => setYear(Number(v))}
                >
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {yearOptions.map((y) => (
                      <SelectItem key={y} value={String(y)}>
                        {y}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <label className="text-sm text-muted-foreground">
                  Kwartaal
                </label>
                <Select
                  value={String(quarter)}
                  onValueChange={(v) => setQuarter(Number(v))}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Q1 (jan–mrt)</SelectItem>
                    <SelectItem value="2">Q2 (apr–jun)</SelectItem>
                    <SelectItem value="3">Q3 (jul–sep)</SelectItem>
                    <SelectItem value="4">Q4 (okt–dec)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="ml-auto flex gap-2">
                <Button
                  variant="outline"
                  onClick={exportCsv}
                  disabled={cannotExport}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  CSV
                </Button>
                <Button
                  variant="outline"
                  onClick={exportPdf}
                  disabled={cannotExport}
                >
                  <Download className="h-4 w-4 mr-2" />
                  PDF
                </Button>
                <Button
                  onClick={exportXlsx}
                  disabled={cannotExport}
                >
                  <FileSpreadsheet className="h-4 w-4 mr-2" />
                  Excel
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {isError ? (
          <Warning>De cijfers konden niet volledig geladen worden, dus het overzicht kan niet correct getoond worden. Vernieuw de pagina.</Warning>
        ) : isLoading ? (
          <div className="flex items-center gap-2 text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Laden…</div>
        ) : (<>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Tile label="Omzet excl. BTW" value={eur(all.excl)} />
          <Tile label="BTW 6% (taxi)" value={eur(low.vat)} />
          <Tile label="BTW 21% (andere activiteiten)" value={eur(high.vat)} />
          <Tile label="Totaal incl. BTW" value={eur(all.incl)} />
        </div>

        <Card>
          <CardHeader><CardTitle className="text-base">Per activiteit</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Activiteit</TableHead>
                  <TableHead className="text-right">Tarief</TableHead>
                  <TableHead className="text-right">Excl. BTW</TableHead>
                  <TableHead className="text-right">BTW</TableHead>
                  <TableHead className="text-right">Incl. BTW</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...byActivity, { label: "Totaal", rate: null, ...all }].map((a) => (
                  <TableRow key={a.label} className={a.rate === null ? "font-semibold" : undefined}>
                    <TableCell>{a.label}</TableCell>
                    <TableCell className="text-right">{a.rate === null ? "" : ratePct(a.rate)}</TableCell>
                    <TableCell className="text-right tabular-nums">{eur(a.excl)}</TableCell>
                    <TableCell className="text-right tabular-nums">{eur(a.vat)}</TableCell>
                    <TableCell className="text-right tabular-nums">{eur(a.incl)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Eigen ritten per betaalmethode
            </CardTitle>
          </CardHeader>
          <CardContent>
            {byPayment.length === 0 ? (
              <p className="text-sm text-muted-foreground">Geen data.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Betaalmethode</TableHead>
                    <TableHead className="text-right">Aantal</TableHead>
                    <TableHead className="text-right">Excl. BTW</TableHead>
                    <TableHead className="text-right">BTW 6%</TableHead>
                    <TableHead className="text-right">Incl. BTW</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {byPayment.map((p) => (
                    <TableRow key={p.payment}>
                      <TableCell>{p.payment}</TableCell>
                      <TableCell className="text-right">{p.count}</TableCell>
                      <TableCell className="text-right">
                        {eur(p.excl)}
                      </TableCell>
                      <TableCell className="text-right">
                        {eur(p.vat)}
                      </TableCell>
                      <TableCell className="text-right">
                        {eur(p.total)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Eigen ritten in Q{quarter} {year}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Laden…
              </div>
            ) : rows.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Geen voltooide ritten in deze periode.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Datum</TableHead>
                      <TableHead>Betaling</TableHead>
                      <TableHead className="text-right">Excl.</TableHead>
                      <TableHead className="text-right">BTW</TableHead>
                      <TableHead className="text-right">Incl.</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="whitespace-nowrap">
                          {fmtDateTime(r.completed_at)}
                        </TableCell>
                        <TableCell>{r.payment}</TableCell>
                        <TableCell className="text-right">
                          {eur(r.excl)}
                        </TableCell>
                        <TableCell className="text-right">
                          {eur(r.vat)}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {eur(r.total)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
        </>)}
      </div>
    </AdminLayout>
  );
}
