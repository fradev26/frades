import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { useRideMessages, QUICK_MESSAGES, type RideMessage } from "@/hooks/useRideMessages";

interface ChatPanelProps {
  rideId: string;
  isActive: boolean;
  senderType?: "customer" | "driver";
  driverName?: string;
  customerName?: string;
}

export function ChatPanel({ rideId, isActive, senderType = "customer", driverName, customerName }: ChatPanelProps) {
  const { t } = useTranslation("common");
  const { user } = useAuth();
  const [inputValue, setInputValue] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const { messages, isLoading, sendMessage, sendQuickMessage, effectiveSenderId } = useRideMessages(rideId, true, senderType);

  const isCustomer = senderType === "customer";
  const quickMessages = QUICK_MESSAGES[senderType] || [];

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;

    try {
      await sendMessage.mutateAsync(inputValue.trim());
      setInputValue("");
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  };

  const handleQuickMessage = async (key: string, label: string) => {
    try {
      await sendQuickMessage(key, label);
    } catch (error) {
      console.error("Failed to send quick message:", error);
    }
  };

  const isReadOnly = !isActive;

  if (!isActive && messages.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
        Chat is alleen beschikbaar tijdens actieve ritten
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background rounded-t-2xl">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border shrink-0">
        <p className="text-sm font-medium text-foreground">
          {isCustomer ? (driverName ? `Chat met ${driverName}` : "Chat met chauffeur") : (customerName ? `Chat met ${customerName}` : "Chat met klant")}
        </p>
      </div>

      {/* Messages */}
      <ScrollArea className="flex-1 min-h-0 px-4 py-4">
        <div className="space-y-3">
          {isLoading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender_id === effectiveSenderId ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-xs px-3 py-2 rounded-lg ${
                  msg.sender_id === effectiveSenderId
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-foreground"
                }`}
              >
                <p className="text-sm break-words">{msg.message}</p>
                {msg.message_type === "quick_message" && (
                  <Badge variant="secondary" className="mt-1 text-xs">
                    Snelbericht
                  </Badge>
                )}
                <p className="text-xs opacity-70 mt-1 text-right">
                  {new Date(msg.created_at).toLocaleTimeString("nl-NL", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>
          ))}
          <div ref={scrollRef} />
        </div>
      </ScrollArea>

      {/* Quick Messages */}
      {!isReadOnly && quickMessages.length > 0 && (
        <div className="px-4 py-2 border-t border-border shrink-0 space-y-2">
          <p className="text-xs text-muted-foreground font-medium">Snelle reacties:</p>
          <div className="grid grid-cols-2 gap-2">
            {quickMessages.map((msg) => (
              <Button
                key={msg.key}
                variant="outline"
                size="sm"
                onClick={() => handleQuickMessage(msg.key, msg.label)}
                disabled={sendMessage.isPending}
                className="text-xs h-8"
              >
                {msg.label}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      {!isReadOnly && (
        <form onSubmit={handleSendMessage} className="px-4 py-3 border-t border-border shrink-0 space-y-2">
          <div className="flex gap-2">
            <Input
              placeholder="Typ een bericht..."
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              disabled={sendMessage.isPending}
              className="text-sm"
            />
            <Button
              type="submit"
              size="icon"
              disabled={!inputValue.trim() || sendMessage.isPending}
              className="shrink-0"
            >
              {sendMessage.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
