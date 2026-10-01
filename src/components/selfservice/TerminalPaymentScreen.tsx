import { useUpdateBlocker } from "@/lib/updateBlockers";
import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CreditCard, Loader2, XCircle, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

const POLL_INTERVAL_MS = 2000;
const TIMEOUT_MS = 90_000; // 90 seconds

interface TerminalPaymentScreenProps {
  paymentIntentId: string;
  amount: number;
  onSuccess: () => void;
  onCancel: () => void;
}

type ScreenState = "waiting" | "processing" | "failed" | "timeout";

const TerminalPaymentScreen = ({
  paymentIntentId,
  amount,
  onSuccess,
  onCancel,
}: TerminalPaymentScreenProps) => {
  const [state, setState] = useState<ScreenState>("waiting");
  useUpdateBlocker("terminal-payment", true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stoppedRef = useRef(false);

  const stopPolling = useCallback(() => {
    stoppedRef.current = true;
    if (pollRef.current) clearInterval(pollRef.current);
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
  }, []);

  const checkPayment = useCallback(async () => {
    if (stoppedRef.current) return;
    try {
      const { data, error } = await supabase.functions.invoke("terminal-check-payment", {
        body: { payment_intent_id: paymentIntentId },
      });
      if (error) throw error;

      const status = data?.status;
      if (status === "succeeded") {
        stopPolling();
        setState("processing");
        // Brief delay for visual feedback
        setTimeout(() => onSuccess(), 800);
      } else if (status === "canceled" || status === "requires_payment_method") {
        // Payment was canceled or failed on the reader
        if (state === "waiting") {
          // Don't treat initial requires_payment_method as failure — reader still processing
        }
      }
    } catch (err) {
      console.error("Poll error:", err);
    }
  }, [paymentIntentId, onSuccess, stopPolling, state]);

  const sendToTerminal = useCallback(async () => {
    setState("waiting");
    setErrorMessage(null);
    stoppedRef.current = false;

    try {
      const { data, error } = await supabase.functions.invoke("terminal-process-payment", {
        body: { payment_intent_id: paymentIntentId },
      });

      if (error || data?.error) {
        const msg = data?.error || "Kon terminal niet bereiken";
        setErrorMessage(msg);
        setState("failed");
        return;
      }

      // Start polling
      pollRef.current = setInterval(checkPayment, POLL_INTERVAL_MS);
      timeoutRef.current = setTimeout(() => {
        stopPolling();
        setState("timeout");
      }, TIMEOUT_MS);
    } catch (err) {
      console.error("Terminal error:", err);
      setErrorMessage("Verbindingsfout met terminal");
      setState("failed");
    }
  }, [paymentIntentId, checkPayment, stopPolling]);

  useEffect(() => {
    sendToTerminal();
    return stopPolling;
  }, [sendToTerminal, stopPolling]);

  const formattedAmount = `€${amount.toFixed(2).replace(".", ",")}`;

  if (state === "failed" || state === "timeout") {
    return (
      <div className="flex flex-col items-center justify-center gap-6 py-12 text-center">
        <div className="w-20 h-20 rounded-full bg-destructive/10 flex items-center justify-center">
          <XCircle className="w-10 h-10 text-destructive" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold text-foreground">
            {state === "timeout" ? "Tijd verlopen" : "Betaling mislukt"}
          </h2>
          <p className="text-muted-foreground max-w-sm">
            {state === "timeout"
              ? "De betaling is niet op tijd voltooid. Probeer het opnieuw."
              : errorMessage || "Er is een fout opgetreden. Probeer het opnieuw."}
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" size="lg" onClick={onCancel}>
            Annuleren
          </Button>
          <Button size="lg" onClick={sendToTerminal}>
            <RotateCcw className="w-4 h-4 mr-2" />
            Opnieuw proberen
          </Button>
        </div>
      </div>
    );
  }

  if (state === "processing") {
    return (
      <div className="flex flex-col items-center justify-center gap-6 py-12 text-center">
        <Loader2 className="w-16 h-16 text-success animate-spin" />
        <h2 className="text-2xl font-bold text-foreground">Betaling verwerken...</h2>
      </div>
    );
  }

  // Waiting state — tap your card
  return (
    <div className="flex flex-col items-center justify-center gap-8 py-8 text-center">
      {/* Pulsating card icon */}
      <div className="relative">
        <div className="absolute inset-0 rounded-full bg-primary/20 animate-ping" style={{ animationDuration: "2s" }} />
        <div className="absolute inset-[-12px] rounded-full bg-primary/10 animate-ping" style={{ animationDuration: "2s", animationDelay: "0.5s" }} />
        <div
          className={cn(
            "relative w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center",
            "animate-pulse"
          )}
          style={{ animationDuration: "2s" }}
        >
          <CreditCard className="w-12 h-12 text-primary" />
        </div>
      </div>

      {/* Amount */}
      <div className="space-y-2">
        <p className="text-lg text-muted-foreground">Te betalen</p>
        <p className="text-5xl font-bold text-foreground">{formattedAmount}</p>
      </div>

      {/* Instruction */}
      <div className="space-y-1">
        <h2 className="text-2xl font-semibold text-foreground">
          Tap uw kaart op de terminal
        </h2>
        <p className="text-muted-foreground">
          Houd uw betaalkaart of telefoon tegen de terminal
        </p>
      </div>

      {/* Animated dots */}
      <div className="flex gap-2">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-3 h-3 rounded-full bg-primary"
            style={{
              animation: "pulse 1.5s ease-in-out infinite",
              animationDelay: `${i * 0.3}s`,
            }}
          />
        ))}
      </div>

      {/* Cancel */}
      <Button variant="ghost" className="text-muted-foreground mt-4" onClick={onCancel}>
        Annuleren
      </Button>
    </div>
  );
};

export default TerminalPaymentScreen;
