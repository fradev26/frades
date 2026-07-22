import { useMemo, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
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

  const { data: rides, isLoading } = useQuery({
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

  const rows = useMemo(() => {
    return (rides ?? []).map((r) => {
      const total = Number(r.price ?? 0);
      const excl = total / (1 + VAT_RATE);
      const vat = total - excl;
      return {
        id: r.id,
        completed_at: r.completed_at as string,
        customer: r.customer_name ?? "",
        from: r.pickup_location ?? "",
        to: r.dropoff_location ?? "",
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

  const filenameBase = `frades-btw-Q${quarter}-${year}`;

  const exportXlsx = () => {
    const wb = XLSX.utils.book_new();

    const detailRows = rows.map((r) => ({
      "Rit ID": r.id,
      Datum: fmtDateTime(r.completed_at),
      Klant: r.customer,
      Van: r.from,
      Naar: r.to,
      Betaling: r.payment,
      "Bedrag excl. BTW (€)": Number(r.excl.toFixed(2)),
      "BTW 6% (€)": Number(r.vat.toFixed(2)),
      "Totaal incl. BTW (€)": Number(r.total.toFixed(2)),
    }));
    const detail = XLSX.utils.json_to_sheet(detailRows);
    XLSX.utils.book_append_sheet(wb, detail, "Ritten");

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
    XLSX.utils.book_append_sheet(wb, summary, "Overzicht");

    XLSX.writeFile(wb, `${filenameBase}.xlsx`);
  };

  const exportCsv = () => {
    const header = [
      "Rit ID",
      "Datum",
      "Klant",
      "Van",
      "Naar",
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
          esc(r.customer),
          esc(r.from),
          esc(r.to),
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
      head: [["Omschrijving", "Waarde"]],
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
      head: [["Datum", "Klant", "Van → Naar", "Betaling", "Excl.", "BTW", "Incl."]],
      body: rows.map((r) => [
        fmtDateTime(r.completed_at),
        r.customer || "—",
        `${r.from} → ${r.to}`,
        r.payment,
        eur(r.excl),
        eur(r.vat),
        eur(r.total),
      ]),
      foot: [
        [
          "TOTAAL",
          `${totals.count} ritten`,
          "",
          "",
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
        0: { cellWidth: 80 },
        1: { cellWidth: 90 },
        2: { cellWidth: "auto" },
        3: { cellWidth: 55 },
        4: { cellWidth: 60, halign: "right" },
        5: { cellWidth: 55, halign: "right" },
        6: { cellWidth: 65, halign: "right" },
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
            Frades-ritten voor boekhouding en BTW-aangifte (6% inbegrepen in
            prijs).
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
                  disabled={isLoading || rows.length === 0}
                >
                  <FileText className="h-4 w-4 mr-2" />
                  CSV
                </Button>
                <Button
                  variant="outline"
                  onClick={exportPdf}
                  disabled={isLoading || rows.length === 0}
                >
                  <Download className="h-4 w-4 mr-2" />
                  PDF
                </Button>
                <Button
                  onClick={exportXlsx}
                  disabled={isLoading || rows.length === 0}
                >
                  <FileSpreadsheet className="h-4 w-4 mr-2" />
                  Excel
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-sm text-muted-foreground">
                Aantal ritten
              </div>
              <div className="text-2xl font-bold mt-1">{totals.count}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-sm text-muted-foreground">
                Omzet excl. BTW
              </div>
              <div className="text-2xl font-bold mt-1">
                {eur(totals.excl)}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-sm text-muted-foreground">BTW 6%</div>
              <div className="text-2xl font-bold mt-1">{eur(totals.vat)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-sm text-muted-foreground">
                Totaal incl. BTW
              </div>
              <div className="text-2xl font-bold mt-1">
                {eur(totals.total)}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Uitsplitsing per betaalmethode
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
              Ritten in Q{quarter} {year}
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
                      <TableHead>Klant</TableHead>
                      <TableHead>Van → Naar</TableHead>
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
                        <TableCell>{r.customer || "—"}</TableCell>
                        <TableCell className="max-w-[320px] truncate">
                          {r.from} → {r.to}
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
      </div>
    </AdminLayout>
  );
}
