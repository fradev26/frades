import { useState } from "react";
import { Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Trophy, ChevronDown, Star } from "lucide-react";
import { useDriverLeaderboard, SortBy, Period } from "@/hooks/useDriverLeaderboard";

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("nl-BE", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

const getInitials = (name: string) => {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
};

const getRankDisplay = (rank: number) => {
  switch (rank) {
    case 1:
      return "🥇";
    case 2:
      return "🥈";
    case 3:
      return "🥉";
    default:
      return rank.toString();
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case "online":
      return "bg-emerald-500";
    case "on_ride":
      return "bg-blue-500";
    case "break":
      return "bg-amber-500";
    default:
      return "bg-gray-400";
  }
};

const sortOptions: { value: SortBy; label: string }[] = [
  { value: "revenue", label: "Omzet" },
  { value: "rides", label: "Ritten" },
  { value: "rating", label: "Rating" },
];

const periodOptions: { value: Period; label: string }[] = [
  { value: "week", label: "Deze week" },
  { value: "month", label: "Deze maand" },
  { value: "lastMonth", label: "Vorige maand" },
  { value: "all", label: "Alle tijd" },
];

const DriverLeaderboard = () => {
  const [sortBy, setSortBy] = useState<SortBy>("revenue");
  const [period, setPeriod] = useState<Period>("month");

  const { data: leaderboard, isLoading } = useDriverLeaderboard(sortBy, period);

  const currentSortLabel = sortOptions.find((o) => o.value === sortBy)?.label;
  const currentPeriodLabel = periodOptions.find((o) => o.value === period)?.label;

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <CardTitle className="flex items-center gap-2 text-base">
            <Trophy className="h-5 w-5 text-amber-500" />
            Chauffeur Leaderboard
          </CardTitle>
          <div className="flex gap-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-7 text-xs">
                  {currentSortLabel}
                  <ChevronDown className="ml-1 h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {sortOptions.map((option) => (
                  <DropdownMenuItem
                    key={option.value}
                    onClick={() => setSortBy(option.value)}
                  >
                    {option.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="h-7 text-xs">
                  {currentPeriodLabel}
                  <ChevronDown className="ml-1 h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {periodOptions.map((option) => (
                  <DropdownMenuItem
                    key={option.value}
                    onClick={() => setPeriod(option.value)}
                  >
                    {option.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">Bedragen excl. 6% btw</p>
      </CardHeader>
      <CardContent className="pt-2">
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : !leaderboard?.length ? (
          <div className="text-center text-muted-foreground py-8 text-sm">
            Geen chauffeurs gevonden
          </div>
        ) : (
          <div className="space-y-1">
            {leaderboard.map((driver, index) => (
              <div
                key={driver.id}
                className="flex items-center gap-2 p-2 rounded-lg hover:bg-muted/50 transition-colors"
              >
                <div className="w-6 text-center font-semibold text-sm">
                  {getRankDisplay(index + 1)}
                </div>
                <div className="relative">
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="text-xs bg-primary/10 text-primary">
                      {getInitials(driver.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-background ${getStatusColor(driver.status)}`}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm truncate">{driver.name}</div>
                </div>
                <div className="text-right text-sm">
                  <div className="font-semibold">{formatCurrency(driver.totalRevenue)}</div>
                  <div className="text-xs text-muted-foreground">
                    F {formatCurrency(driver.fradesRevenue)} · U {formatCurrency(driver.uberRevenue)} · Extern {formatCurrency(driver.externalRevenue)}
                  </div>
                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                    {driver.totalRides} ritten
                    {driver.hoursWorked > 0 && (
                      <span className="flex items-center gap-0.5">
                        · <Clock className="h-3 w-3" />
                        {driver.hoursWorked.toFixed(1)}u
                      </span>
                    )}
                  </div>
                  {driver.revenuePerHour > 0 && (
                    <div className="text-xs text-muted-foreground">
                      {formatCurrency(driver.revenuePerHour)}/u
                    </div>
                  )}
                </div>
                <Badge variant="secondary" className="gap-0.5 text-xs">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  {driver.rating.toFixed(1)}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default DriverLeaderboard;
