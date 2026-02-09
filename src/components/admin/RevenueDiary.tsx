import { useState } from "react";
import { ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Download } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useMonthlyRevenueDiary, DailyRevenue } from "@/hooks/useRevenueDiary";
import RevenueSourceChart from "@/components/admin/charts/RevenueSourceChart";
import { format, subMonths, addMonths } from "date-fns";
import { nl } from "date-fns/locale";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("nl-BE", { style: "currency", currency: "EUR" }).format(value);
};

const RevenueDiary = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const { data, isLoading } = useMonthlyRevenueDiary(year, month);

  const goToPreviousMonth = () => setCurrentDate(subMonths(currentDate, 1));
  const goToNextMonth = () => setCurrentDate(addMonths(currentDate, 1));

  const exportToPDF = () => {
    if (!data) return;

    const doc = new jsPDF();
    const monthName = format(currentDate, "MMMM yyyy", { locale: nl });

    // Header
    doc.setFontSize(20);
    doc.text("FRADES", 105, 20, { align: "center" });
    doc.setFontSize(14);
    doc.text(`Omzetdagboek - ${monthName}`, 105, 30, { align: "center" });
    doc.setFontSize(10);
    doc.text(`Gegenereerd op: ${format(new Date(), "d MMMM yyyy HH:mm", { locale: nl })}`, 105, 38, { align: "center" });

    // Summary
    doc.setFontSize(12);
    doc.text("Maandoverzicht", 14, 50);
    
    const summaryData = [
      ["Totale omzet", formatCurrency(data.summary.totalRevenue)],
      ["Frades omzet", formatCurrency(data.summary.fradesRevenue)],
      ["UBER omzet", formatCurrency(data.summary.uberRevenue)],
      ["Aantal ritten", data.summary.totalRides.toString()],
      ["Gemiddelde per dag", formatCurrency(data.summary.averagePerDay)],
      ["Beste dag", data.summary.bestDay 
        ? `${format(new Date(data.summary.bestDay.date), "EEEE d MMMM", { locale: nl })} (${formatCurrency(data.summary.bestDay.revenue)})`
        : "-"
      ],
    ];

    autoTable(doc, {
      startY: 55,
      head: [],
      body: summaryData,
      theme: "plain",
      styles: { fontSize: 10 },
      columnStyles: { 0: { fontStyle: "bold" } },
    });

    // Per chauffeur
    doc.text("Per chauffeur", 14, (doc as any).lastAutoTable.finalY + 15);
    
    const driverData = Object.entries(data.summary.driverTotals).map(([_, d]) => [
      d.driverName,
      d.count.toString(),
      formatCurrency(d.revenue),
      d.count > 0 ? formatCurrency(d.revenue / d.count) : "-",
    ]);

    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 20,
      head: [["Chauffeur", "Ritten", "Omzet", "Gem."]],
      body: driverData,
      theme: "striped",
      styles: { fontSize: 9 },
    });

    // Daily breakdown
    doc.addPage();
    doc.text("Dagelijks overzicht", 14, 20);

    const dailyData = data.daily
      .filter(d => d.rideCount > 0)
      .map(d => [
        format(new Date(d.date), "EEE d MMM", { locale: nl }),
        formatCurrency(d.totalRevenue),
        d.rideCount.toString(),
        formatCurrency(d.averagePrice),
      ]);

    autoTable(doc, {
      startY: 25,
      head: [["Datum", "Omzet", "Ritten", "Gem."]],
      body: dailyData,
      theme: "striped",
      styles: { fontSize: 9 },
    });

    doc.save(`omzetdagboek-${format(currentDate, "yyyy-MM")}.pdf`);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Omzetdagboek</CardTitle>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={goToPreviousMonth}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm font-medium min-w-[120px] text-center">
              {format(currentDate, "MMMM yyyy", { locale: nl })}
            </span>
            <Button variant="ghost" size="icon" onClick={goToNextMonth}>
              <ChevronRight className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={exportToPDF} disabled={!data}>
              <Download className="w-4 h-4 mr-2" />
              PDF
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-48 w-full" />
          </div>
        ) : data ? (
          <>
            {/* Stacked bar chart */}
            <RevenueSourceChart data={data.daily} />

            {/* Summary */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 p-4 bg-muted/50 rounded-lg mb-6">
              <div>
                <p className="text-sm text-muted-foreground">Totale omzet</p>
                <p className="text-xl font-bold text-primary">
                  {formatCurrency(data.summary.totalRevenue)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Frades</p>
                <p className="text-xl font-bold">
                  {formatCurrency(data.summary.fradesRevenue)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">UBER</p>
                <p className="text-xl font-bold">
                  {formatCurrency(data.summary.uberRevenue)}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Aantal ritten</p>
                <p className="text-xl font-bold">{data.summary.totalRides}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Beste dag</p>
                <p className="text-xl font-bold">
                  {data.summary.bestDay 
                    ? formatCurrency(data.summary.bestDay.revenue)
                    : "-"}
                </p>
                {data.summary.bestDay && (
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(data.summary.bestDay.date), "EEEE d", { locale: nl })}
                  </p>
                )}
              </div>
            </div>

            {/* Daily breakdown */}
            <div className="space-y-2">
              {data.daily.map((day) => (
                <DailyRow key={day.date} day={day} />
              ))}
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
};

interface DailyRowProps {
  day: DailyRevenue;
}

const DailyRow = ({ day }: DailyRowProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const hasData = day.rideCount > 0 || day.uberRevenue > 0;

  if (!hasData) {
    return (
      <div className="flex items-center gap-4 p-3 bg-secondary/50 rounded-lg opacity-50">
        <div className="w-24">
          <p className="text-sm font-medium">
            {format(new Date(day.date), "EEE d MMM", { locale: nl })}
          </p>
        </div>
        <div className="flex-1 text-center text-sm text-muted-foreground">
          Geen ritten
        </div>
      </div>
    );
  }

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <CollapsibleTrigger asChild>
        <button className="w-full flex items-center gap-4 p-3 bg-secondary rounded-lg hover:bg-secondary/80 transition-colors">
          <div className="w-24 text-left">
            <p className="text-sm font-medium">
              {format(new Date(day.date), "EEE d MMM", { locale: nl })}
            </p>
          </div>
          <div className="flex-1 grid grid-cols-4 gap-4 text-center">
            <div>
              <p className="text-lg font-bold text-primary">
                {formatCurrency(day.totalRevenue)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Frades</p>
              <p className="text-sm font-medium">{formatCurrency(day.fradesRevenue)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">UBER</p>
              <p className="text-sm font-medium">{formatCurrency(day.uberRevenue)}</p>
            </div>
            <div>
              <p className="text-sm">{day.rideCount} ritten</p>
            </div>
          </div>
          {isOpen ? (
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          )}
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="ml-28 mt-2 p-3 bg-muted/30 rounded-lg">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-muted-foreground">
                <th className="text-left font-medium pb-2">Chauffeur</th>
                <th className="text-center font-medium pb-2">Ritten</th>
                <th className="text-right font-medium pb-2">Omzet</th>
                <th className="text-right font-medium pb-2">Gem.</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(day.driverBreakdown).map(([driverId, data]) => (
                <tr key={driverId}>
                  <td className="py-1">{data.driverName || "Onbekend"}</td>
                  <td className="text-center">{data.count}</td>
                  <td className="text-right">{formatCurrency(data.revenue)}</td>
                  <td className="text-right text-muted-foreground">
                    {data.count > 0 ? formatCurrency(data.revenue / data.count) : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
};

export default RevenueDiary;
