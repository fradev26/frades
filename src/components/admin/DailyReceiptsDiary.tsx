import { useState } from "react";
import { format, addMonths, subMonths, eachDayOfInterval, startOfMonth, endOfMonth, isFuture, isToday } from "date-fns";
import { nl } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Euro, Users, Calendar, Plus, Pencil, Clock, Car, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useDailyReceiptsSummary, getMaxDriversForDate, DailyReceipt } from "@/hooks/useDailyReceipts";
import { useDeleteDailyReceipt } from "@/hooks/useDriverDailyReceipt";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminReceiptDialog } from "./AdminReceiptDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function DailyReceiptsDiary() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const { data: summary, receipts, isLoading } = useDailyReceiptsSummary(currentMonth);
  // Dynamic max is now per-date, no longer using useTotalDrivers

  const deleteMutation = useDeleteDailyReceipt();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogDate, setDialogDate] = useState("");
  const [dialogReceipt, setDialogReceipt] = useState<DailyReceipt | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DailyReceipt | null>(null);

  const monthTotal = receipts?.reduce((sum, r) => sum + r.amount, 0) || 0;
  const uniqueDriversSubmitted = new Set(receipts?.map((r) => r.driver_id)).size;

  const goToPreviousMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const goToNextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));

  const openAddDialog = (date: string) => {
    setDialogDate(date);
    setDialogReceipt(null);
    setDialogOpen(true);
  };

  const openEditDialog = (receipt: DailyReceipt) => {
    setDialogDate(receipt.date);
    setDialogReceipt(receipt);
    setDialogOpen(true);
  };

  // Build list of past/today dates in the month that have no entries yet
  const allDaysInMonth = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  });
  const datesWithEntries = new Set(summary.map((s) => s.date));
  const emptyPastDates = allDaysInMonth
    .filter((d) => !isFuture(d))
    .map((d) => format(d, "yyyy-MM-dd"))
    .filter((d) => !datesWithEntries.has(d))
    .reverse();

  return (
    <div className="space-y-6">
      {/* Header with month navigation */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dagontvangsten Uber</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={goToPreviousMonth}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="font-medium min-w-[140px] text-center">
            {format(currentMonth, "MMMM yyyy", { locale: nl })}
          </span>
          <Button variant="outline" size="icon" onClick={goToNextMonth}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Totaal Omzet
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Euro className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold">
                €{monthTotal.toLocaleString("nl-NL", { minimumFractionDigits: 2 })}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Ingediend
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold">{uniqueDriversSubmitted}</span>
              <span className="text-muted-foreground">chauffeurs</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Inzendingen
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold">{receipts?.length || 0}</span>
              <span className="text-muted-foreground">ontvangsten</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Daily entries */}
      <Card>
        <CardHeader>
          <CardTitle>Dagelijks Overzicht</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : summary.length === 0 && emptyPastDates.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Euro className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>Geen dagontvangsten voor deze maand</p>
            </div>
          ) : (
            <>
              {/* Days with entries */}
              {summary.map((day) => (
                <Collapsible key={day.date}>
                  <CollapsibleTrigger asChild>
                    <Button
                      variant="ghost"
                      className="w-full justify-between h-auto py-3 px-4 hover:bg-secondary"
                    >
                      <div className="flex items-center gap-4">
                        <span className="font-medium min-w-[100px] text-left">
                          {format(new Date(day.date), "EEE d MMM", { locale: nl })}
                        </span>
                        <span className="text-primary font-semibold">
                          €{day.totalAmount.toLocaleString("nl-NL", { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                      <span className="text-muted-foreground text-sm">
                        {day.submittedCount}/{getMaxDriversForDate(day.date)} chauffeurs
                      </span>
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="pl-4 border-l-2 border-border ml-4 space-y-2 py-2">
                      {day.receipts.map((receipt) => (
                        <div
                          key={receipt.id}
                          className="flex items-center justify-between py-2 px-3 bg-secondary/50 rounded-md"
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-medium">
                              {receipt.driver?.profile?.full_name ||
                                receipt.driver?.profile?.email ||
                                "Onbekend"}
                            </span>
                            <span className="text-primary">
                              €{receipt.amount.toLocaleString("nl-NL", { minimumFractionDigits: 2 })}
                            </span>
                            {receipt.hours_worked != null && receipt.hours_worked > 0 && (
                              <span className="text-muted-foreground text-sm flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {Math.floor(receipt.hours_worked)}u{Math.round((receipt.hours_worked - Math.floor(receipt.hours_worked)) * 60) > 0 ? ` ${Math.round((receipt.hours_worked - Math.floor(receipt.hours_worked)) * 60)}min` : ""}
                              </span>
                            )}
                            {receipt.km_driven != null && (
                              <span className="text-muted-foreground text-sm">
                                {new Intl.NumberFormat("nl-BE").format(Number(receipt.km_driven))} km
                              </span>
                            )}
                            {receipt.ride_count != null && receipt.ride_count > 0 && (
                              <span className="text-muted-foreground text-sm flex items-center gap-1">
                                <Car className="h-3 w-3" />
                                {receipt.ride_count} ritten
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2"
                              onClick={(e) => {
                                e.stopPropagation();
                                openEditDialog(receipt);
                              }}
                            >
                              <Pencil className="h-3 w-3 mr-1" />
                              Wijzigen
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-destructive hover:text-destructive"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeleteTarget(receipt);
                              }}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      ))}
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full mt-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          openAddDialog(day.date);
                        }}
                      >
                        <Plus className="h-4 w-4 mr-1" />
                        Chauffeur toevoegen
                      </Button>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              ))}

              {/* Empty past dates */}
              {emptyPastDates.map((date) => (
                <div
                  key={date}
                  className="flex items-center justify-between py-3 px-4 rounded-md hover:bg-secondary/50"
                >
                  <div className="flex items-center gap-4">
                    <span className="font-medium min-w-[100px] text-muted-foreground">
                      {format(new Date(date), "EEE d MMM", { locale: nl })}
                    </span>
                    <span className="text-muted-foreground text-sm">Geen inzendingen</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openAddDialog(date)}
                  >
                    <Plus className="h-4 w-4 mr-1" />
                    Toevoegen
                  </Button>
                </div>
              ))}
            </>
          )}
        </CardContent>
      </Card>

      <AdminReceiptDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        date={dialogDate}
        existingReceipt={dialogReceipt}
      />

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Dagontvangst verwijderen?</AlertDialogTitle>
            <AlertDialogDescription>
              Weet je zeker dat je de inzending van{" "}
              <strong>{deleteTarget?.driver?.profile?.full_name || "deze chauffeur"}</strong>{" "}
              (€{deleteTarget?.amount.toLocaleString("nl-NL", { minimumFractionDigits: 2 })}) wilt verwijderen? Dit kan niet ongedaan worden gemaakt.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuleren</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (deleteTarget) {
                  deleteMutation.mutate(deleteTarget.id);
                  setDeleteTarget(null);
                }
              }}
            >
              Verwijderen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
