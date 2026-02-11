import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { ChatPanel } from "@/components/chat/ChatPanel";
import { useRideMessages } from "@/hooks/useRideMessages";
import { useAuth } from "@/hooks/useAuth";

interface DriverChatDialogProps {
  rideId: string;
  customerName?: string;
  isActive: boolean;
}

export function DriverChatDialog({ rideId, customerName, isActive }: DriverChatDialogProps) {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();
  const { messages } = useRideMessages(rideId, isActive, "driver");

  // Count unread messages from customer
  const unreadCount = messages.filter(
    (msg) => msg.sender_type === "customer" && msg.sender_id !== user?.id && !msg.read_at
  ).length;

  if (!isActive) return null;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2 relative">
          <MessageCircle className="w-4 h-4" />
          Chat
          {unreadCount > 0 && (
            <Badge
              variant="destructive"
              className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-[10px]"
            >
              {unreadCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="h-[85vh] p-0 rounded-t-2xl">
        <ChatPanel
          rideId={rideId}
          isActive={isActive}
          senderType="driver"
          customerName={customerName}
        />
      </SheetContent>
    </Sheet>
  );
}
