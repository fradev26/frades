import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Trophy, ArrowUpDown, Calendar } from "lucide-react";
import { format } from "date-fns";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useDriverLeaderboard, type Period, type SortBy } from "@/hooks/useDriverLeaderboard";
import { cn } from "@/lib/utils";

interface DriverLeaderboardSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentDriverId: string;
  initialPeriod?: Period;
}

const rankEmoji = (rank: number) => {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return `#${rank}`;
};

const statusColor: Record<string, string> = {
  online: "bg-green-500",
  offline: "bg-muted-foreground",
  on_ride: "bg-blue-500",
  break: "bg-yellow-500",
};

export const DriverLeaderboardSheet = ({
  open,
  onOpenChange,
  currentDriverId,
  initialPeriod = "month",
}: DriverLeaderboardSheetProps) => {
  const { t } = useTranslation("driver");
  const [period, setPeriod] = useState<Period>(initialPeriod);
  const [sortBy, setSortBy] = useState<SortBy>("revenue");
  const [customStart, setCustomStart] = useState<Date>();
  const [customEnd, setCustomEnd] = useState<Date>();

  const { data: leaderboard } = useDriverLeaderboard(
    sortBy,
    period,
    customStart,
    customEnd,
  );

  const fmt = (n: number) => `€${n.toFixed(2)}`;

  const periodTabs: { value: Period; label: string }[] = [
    { value: "today", label: t("earnings.today") },
    { value: "week", label: t("earnings.thisWeek") },
    { value: "month", label: t("earnings.thisMonth") },
    { value: "lastMonth", label: t("earnings.lastMonth") },
    { value: "all", label: t("earnings.allTime") },
    { value: "custom", label: t("earnings.customRange") },
  ];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[92vh] flex flex-col p-0">
        <SheetHeader className="px-4 pt-4 pb-2">
          <SheetTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-500" />
            {t("earnings.leaderboard")}
          </SheetTitle>
          <p className="text-xs text-muted-foreground">{t("earnings.exclVat")}</p>
        </SheetHeader>

        <div className="px-4 space-y-3 overflow-hidden">
          {/* Period selector */}
          <div className="flex flex-wrap gap-1.5">
            {periodTabs.map((tab) => (
              <Button
                key={tab.value}
                size="sm"
                variant={period === tab.value ? "default" : "outline"}
                className="text-xs h-7 px-2.5"
                onClick={() => setPeriod(tab.value)}
              >
                {tab.label}
              </Button>
            ))}
          </div>

          {/* Custom date range */}
          {period === "custom" && (
            <div className="flex gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="flex-1 text-xs justify-start">
                    <Calendar className="w-3 h-3 mr-1" />
                    {customStart ? format(customStart, "dd/MM/yyyy") : t("earnings.from")}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarComponent
                    mode="single"
                    selected={customStart}
                    onSelect={setCustomStart}
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="flex-1 text-xs justify-start">
                    <Calendar className="w-3 h-3 mr-1" />
                    {customEnd ? format(customEnd, "dd/MM/yyyy") : t("earnings.to")}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarComponent
                    mode="single"
                    selected={customEnd}
                    onSelect={setCustomEnd}
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>
          )}

          {/* Sort selector */}
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortBy)}>
            <SelectTrigger className="h-8 text-xs w-44">
              <ArrowUpDown className="w-3 h-3 mr-1" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="revenue">{t("earnings.total")}</SelectItem>
              <SelectItem value="rides">{t("earnings.ridesCount")}</SelectItem>
              <SelectItem value="rating">{t("profile.rating")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Leaderboard list */}
        <div className="flex-1 overflow-y-auto px-4 pb-4 mt-2 space-y-1">
          {leaderboard?.map((entry, idx) => {
            const isMe = entry.id === currentDriverId;
            return (
              <div
                key={entry.id}
                className={cn(
                  "flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm",
                  isMe && "bg-primary/10 ring-1 ring-primary/20"
                )}
              >
                <span className="w-8 text-center font-bold text-xs shrink-0">
                  {rankEmoji(idx + 1)}
                </span>
                <div className="relative shrink-0">
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-bold text-muted-foreground">
                    {entry.name.charAt(0).toUpperCase()}
                  </div>
                  <div
                    className={cn(
                      "absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-background",
                      statusColor[entry.status] || "bg-muted-foreground"
                    )}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={cn("text-xs truncate", isMe && "font-semibold")}>
                    {entry.name}
                    {isMe && ` (${t("earnings.you")})`}
                  </p>
                  <div className="flex flex-wrap gap-x-2 text-[10px] text-muted-foreground">
                    <span>Frades: {fmt(entry.fradesRevenue)}</span>
                    <span>Uber: {fmt(entry.uberRevenue)}</span>
                    {entry.externalRevenue !== 0 && <span>{t("earnings.external")}: {fmt(entry.externalRevenue)}</span>}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-semibold text-primary">{fmt(entry.totalRevenue)}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {entry.totalRides} {t("schedule.rides")}
                    {entry.hoursWorked > 0 && ` · ${fmt(entry.revenuePerHour)}/h`}
                  </p>
                </div>
              </div>
            );
          })}

          {(!leaderboard || leaderboard.length === 0) && (
            <p className="text-sm text-muted-foreground text-center py-8">
              {t("earnings.noEarnings")}
            </p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};
