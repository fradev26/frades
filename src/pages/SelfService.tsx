import { useEffect, useState, useCallback, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { BookingProvider } from "@/components/booking/BookingContext";
import SelfServiceWizard from "@/components/selfservice/SelfServiceWizard";
import { CheckCircle } from "lucide-react";
import fradesLogo from "@/assets/frades-logo.png";

const IDLE_TIMEOUT_MS = 2 * 60 * 1000; // 2 minutes
const SUCCESS_RESET_MS = 10 * 1000; // 10 seconds

const SelfService = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [showSuccess, setShowSuccess] = useState(searchParams.get("payment") === "success");
  const [resetKey, setResetKey] = useState(0);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resetKiosk = useCallback(() => {
    setShowSuccess(false);
    setSearchParams({});
    setResetKey((k) => k + 1);
  }, [setSearchParams]);

  // Auto-reset after success
  useEffect(() => {
    if (!showSuccess) return;
    const timer = setTimeout(resetKiosk, SUCCESS_RESET_MS);
    return () => clearTimeout(timer);
  }, [showSuccess, resetKiosk]);

  // Idle timeout
  const resetIdleTimer = useCallback(() => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    if (showSuccess) return;
    idleTimer.current = setTimeout(resetKiosk, IDLE_TIMEOUT_MS);
  }, [resetKiosk, showSuccess]);

  useEffect(() => {
    const events = ["pointerdown", "pointermove", "keydown", "scroll"];
    events.forEach((e) => window.addEventListener(e, resetIdleTimer, { passive: true }));
    resetIdleTimer();
    return () => {
      events.forEach((e) => window.removeEventListener(e, resetIdleTimer));
      if (idleTimer.current) clearTimeout(idleTimer.current);
    };
  }, [resetIdleTimer]);

  // Show payment=success from redirect
  useEffect(() => {
    if (searchParams.get("payment") === "success") {
      setShowSuccess(true);
    }
  }, [searchParams]);

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8">
        <div className="text-center space-y-6 animate-in fade-in zoom-in duration-500">
          <div className="w-24 h-24 rounded-full bg-success/10 flex items-center justify-center mx-auto">
            <CheckCircle className="w-14 h-14 text-success" />
          </div>
          <h1 className="text-4xl font-bold text-foreground">Boeking bevestigd!</h1>
          <p className="text-xl text-muted-foreground max-w-md">
            Uw chauffeur is onderweg. U ontvangt een bevestiging per e-mail.
          </p>
          <p className="text-sm text-muted-foreground mt-8">
            Dit scherm wordt automatisch gereset...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Kiosk Header */}
      <div className="bg-foreground text-background py-5 px-8 text-center shrink-0">
        <img src={fradesLogo} alt="Frades Mobility" className="h-8 mx-auto mb-2 brightness-0 invert" />
        <p className="text-lg font-medium opacity-80">Boek hier uw chauffeur</p>
      </div>

      {/* Wizard */}
      <div className="flex-1 flex items-start justify-center overflow-y-auto py-6 px-4">
        <div className="w-full max-w-lg">
          <BookingProvider key={resetKey}>
            <SelfServiceWizard onRestart={resetKiosk} />
          </BookingProvider>
        </div>
      </div>
    </div>
  );
};

export default SelfService;
