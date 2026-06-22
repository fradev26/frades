import { Calendar, CalendarDays, Euro, User, ClipboardList } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export type DriverTab = "day" | "week" | "waybill" | "earnings" | "profile";

interface DriverBottomNavProps {
  activeTab: DriverTab;
  onTabChange: (tab: DriverTab) => void;
  pendingCount?: number;
}

export const DriverBottomNav = ({ activeTab, onTabChange, pendingCount = 0 }: DriverBottomNavProps) => {
  const { t } = useTranslation("driver");

  const tabs: { id: DriverTab; icon: typeof Calendar; label: string }[] = [
    { id: "day", icon: Calendar, label: t("tabs.dayPlanning", "Dag") },
    { id: "week", icon: CalendarDays, label: t("tabs.weekPlanning", "Week") },
    { id: "waybill", icon: ClipboardList, label: t("tabs.waybill", "Ritstaat") },
    { id: "earnings", icon: Euro, label: t("tabs.earnings", "Omzet") },
    { id: "profile", icon: User, label: t("tabs.profile", "Profiel") },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background border-t border-border pb-safe md:hidden">
      <div className="grid grid-cols-5 h-16">
        {tabs.map(({ id, icon: Icon, label }) => {
          const isActive = activeTab === id;
          const showBadge = id === "day" && pendingCount > 0;

          return (
            <button
              key={id}
              onClick={() => onTabChange(id)}
              className={cn(
                "flex flex-col items-center justify-center gap-1 transition-colors relative",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <div className="relative">
                <Icon className={cn("w-5 h-5", isActive && "text-primary")} />
                {showBadge && (
                  <Badge
                    variant="destructive"
                    className="absolute -top-2 -right-2 h-4 min-w-4 px-1 text-[10px] flex items-center justify-center"
                  >
                    {pendingCount}
                  </Badge>
                )}
              </div>
              <span className={cn(
                "text-[10px] font-medium",
                isActive && "text-primary"
              )}>
                {label}
              </span>
              {isActive && (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-primary rounded-full" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
