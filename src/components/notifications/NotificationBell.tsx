import { useState } from "react";
import { Bell, Check, CheckCheck, ChevronRight, BellOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useNotifications, type Notification as AppNotification } from "@/hooks/useNotifications";
import { formatDistanceToNow } from "date-fns";
import { nl, enUS, fr, de } from "date-fns/locale";
import { useIsMobile } from "@/hooks/use-mobile";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

const dateFnsLocales: Record<string, typeof nl> = { nl, en: enUS, fr, de };

export function NotificationBell() {
  const { notifications, unreadCount, markAsRead, markAllAsRead, requestPermission } = useNotifications();
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation("common");

  const dateLocale = dateFnsLocales[i18n.language] || enUS;

  const handleOpen = (isOpen: boolean) => {
    setOpen(isOpen);
    if (isOpen) requestPermission();
  };

  const typeIcon: Record<string, string> = {
    booking_confirmed: "✅",
    driver_assigned: "🚗",
    ride_started: "🏁",
    ride_completed: "🎉",
    info: "ℹ️",
  };

  const handleNotificationClick = (n: AppNotification) => {
    if (!n.is_read) markAsRead(n.id);
    if (n.ride_id) {
      navigate("/business/bookings");
      setOpen(false);
    }
  };

  const bellButton = (
    <Button variant="ghost" size="icon" className="relative">
      <Bell className="h-5 w-5" />
      {unreadCount > 0 && (
        <Badge
          variant="destructive"
          className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs"
        >
          {unreadCount > 9 ? "9+" : unreadCount}
        </Badge>
      )}
    </Button>
  );

  const header = (
    <div className="flex items-center justify-between p-3 border-b">
      <h4 className="font-semibold text-sm">{t("notifications.title")}</h4>
      {unreadCount > 0 && (
        <Button
          variant="ghost"
          size="sm"
          className="text-xs h-7 gap-1"
          onClick={markAllAsRead}
        >
          <CheckCheck className="h-3 w-3" />
          {t("notifications.markAllRead")}
        </Button>
      )}
    </div>
  );

  const notificationList = (
    <ScrollArea className={isMobile ? "flex-1" : "max-h-80"}>
      {notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 gap-2 text-muted-foreground">
          <BellOff className="h-8 w-8" />
          <p className="text-sm">{t("notifications.empty")}</p>
        </div>
      ) : (
        <div className="divide-y">
          {notifications.map((n) => (
            <button
              key={n.id}
              className={`w-full text-left p-3 hover:bg-muted/50 transition-colors ${
                !n.is_read ? "bg-primary/5" : ""
              }`}
              onClick={() => handleNotificationClick(n)}
            >
              <div className="flex items-start gap-2">
                <span className="text-lg mt-0.5 shrink-0">
                  {typeIcon[n.type] || typeIcon.info}
                </span>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm ${!n.is_read ? "font-semibold" : ""}`}>
                    {n.title}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                    {n.message}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatDistanceToNow(new Date(n.created_at), {
                      addSuffix: true,
                      locale: dateLocale,
                    })}
                  </p>
                </div>
                {n.ride_id && (
                  <ChevronRight className="h-4 w-4 text-muted-foreground mt-1 shrink-0" />
                )}
                {!n.is_read && !n.ride_id && (
                  <div className="h-2 w-2 rounded-full bg-primary mt-1.5 shrink-0" />
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </ScrollArea>
  );

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={handleOpen}>
        <SheetTrigger asChild>{bellButton}</SheetTrigger>
        <SheetContent side="bottom" className="h-[85vh] flex flex-col p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>{t("notifications.title")}</SheetTitle>
          </SheetHeader>
          {header}
          {notificationList}
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Popover open={open} onOpenChange={handleOpen}>
      <PopoverTrigger asChild>{bellButton}</PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        {header}
        {notificationList}
      </PopoverContent>
    </Popover>
  );
}
