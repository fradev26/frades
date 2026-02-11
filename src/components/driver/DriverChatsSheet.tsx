import { useState } from "react";
import { MessageCircle, ChevronRight, ArrowLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { useDriverChats, type DriverChat } from "@/hooks/useDriverChats";

export function DriverChatsSheet() {
  const { t } = useTranslation("driver");
  const [open, setOpen] = useState(false);
  const [selectedChat, setSelectedChat] = useState<DriverChat | null>(null);
  const { data: chats = [] } = useDriverChats();

  const totalUnread = chats.reduce((sum, c) => sum + c.unread_count, 0);

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();
    if (isToday) {
      return date.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" });
    }
    return date.toLocaleDateString("nl-NL", { day: "numeric", month: "short" });
  };

  const isActiveRide = (status: string) =>
    status === "accepted" || status === "in_progress";

  return (
    <Sheet open={open} onOpenChange={(v) => { setOpen(v); if (!v) setSelectedChat(null); }}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="relative h-9 w-9">
          <MessageCircle className="w-5 h-5" />
          {totalUnread > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-1 -right-1 h-4 min-w-4 p-0 flex items-center justify-center text-[10px]"
            >
              {totalUnread}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="h-[85vh] p-0 rounded-t-2xl">
        {selectedChat ? (
          <div className="flex flex-col h-full">
            {/* Back button */}
            <div className="px-4 py-2 border-b border-border flex items-center gap-2">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setSelectedChat(null)}>
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <span className="text-sm font-medium">{selectedChat.customer_name}</span>
              {isActiveRide(selectedChat.ride_status) && (
                <Badge variant="default" className="text-[10px] ml-auto">{t("chat.activeRide")}</Badge>
              )}
            </div>
            <div className="flex-1 min-h-0">
              <ChatPanel
                rideId={selectedChat.ride_id}
                isActive={isActiveRide(selectedChat.ride_status)}
                senderType="driver"
                customerName={selectedChat.customer_name}
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-col h-full">
            <div className="px-4 py-3 border-b border-border">
              <h3 className="text-base font-semibold">{t("chat.title")}</h3>
            </div>
            <ScrollArea className="flex-1">
              {chats.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                  <MessageCircle className="w-10 h-10 mb-3 opacity-40" />
                  <p className="text-sm font-medium">{t("chat.noChats")}</p>
                  <p className="text-xs">{t("chat.noChatsDesc")}</p>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {chats.map((chat) => (
                    <button
                      key={chat.ride_id}
                      onClick={() => setSelectedChat(chat)}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors text-left"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium truncate">{chat.customer_name}</span>
                          {isActiveRide(chat.ride_status) && (
                            <Badge variant="outline" className="text-[9px] px-1.5 py-0 shrink-0">
                              {t("chat.activeRide")}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          {chat.last_message}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className="text-[10px] text-muted-foreground">
                          {formatTime(chat.last_message_at)}
                        </span>
                        {chat.unread_count > 0 && (
                          <Badge variant="destructive" className="h-4 min-w-4 p-0 flex items-center justify-center text-[10px]">
                            {chat.unread_count}
                          </Badge>
                        )}
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
