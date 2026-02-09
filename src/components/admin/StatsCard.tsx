import { LucideIcon, TrendingUp, TrendingDown } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  icon: LucideIcon;
  label: string;
  value: string | number;
  change?: string;
  changeType?: "positive" | "negative" | "neutral";
  statusColor?: "green" | "orange" | "red";
}

const StatsCard = ({ icon: Icon, label, value, change, changeType = "neutral", statusColor }: StatsCardProps) => {
  const changeColors = {
    positive: "text-green-600 dark:text-green-400",
    negative: "text-destructive",
    neutral: "text-muted-foreground",
  };

  const statusBgColors = {
    green: "bg-green-500/15 text-green-600 dark:text-green-400",
    orange: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
    red: "bg-red-500/15 text-red-600 dark:text-red-400",
  };

  const TrendIcon = changeType === "positive" ? TrendingUp : changeType === "negative" ? TrendingDown : null;

  return (
    <Card>
      <CardContent className="p-4 sm:p-6">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs sm:text-sm text-muted-foreground mb-1 truncate">{label}</p>
            <p className="text-xl sm:text-2xl lg:text-3xl font-bold text-foreground truncate">{value}</p>
            {change && (
              <p className={cn("text-xs sm:text-sm mt-1 flex items-center gap-1", changeColors[changeType])}>
                {TrendIcon && <TrendIcon className="w-3 h-3 shrink-0" />}
                {change}
              </p>
            )}
          </div>
          <div className={cn(
            "w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center shrink-0",
            statusColor ? statusBgColors[statusColor] : "bg-primary/10 text-primary"
          )}>
            <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default StatsCard;
