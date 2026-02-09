import { useState } from "react";
import { format, addMonths, subMonths } from "date-fns";
import { nl } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Euro, Users, Image, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { useDailyReceiptsSummary, useTotalDrivers } from "@/hooks/useDailyReceipts";
import { Skeleton } from "@/components/ui/skeleton";

export function DailyReceiptsDiary() {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const { data: summary, receipts, isLoading } = useDailyReceiptsSummary(currentMonth);
  const { data: totalDrivers } = useTotalDrivers();

  const monthTotal = receipts?.reduce((sum, r) => sum + r.amount, 0) || 0;
  const uniqueDriversSubmitted = new Set(receipts?.map((r) => r.driver_id)).size;

  const goToPreviousMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const goToNextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));

  return (
    <div className="space-y-6">
      {/* Header with month navigation */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dagontvangsten UBER</h1>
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
              <span className="text-muted-foreground">screenshots</span>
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
          ) : summary.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Euro className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>Geen dagontvangsten voor deze maand</p>
            </div>
          ) : (
            summary.map((day) => (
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
                      {day.submittedCount}/{totalDrivers || "?"} chauffeurs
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
                        </div>
                        {receipt.screenshot_url && (
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="ghost" size="sm">
                                <Image className="h-4 w-4 mr-1" />
                                Screenshot
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-3xl">
                              <img
                                src={receipt.screenshot_url}
                                alt="Receipt screenshot"
                                className="w-full rounded-lg"
                              />
                            </DialogContent>
                          </Dialog>
                        )}
                      </div>
                    ))}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
