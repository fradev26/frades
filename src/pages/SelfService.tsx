import { useEffect, useState, useCallback, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { BookingProvider } from "@/components/booking/BookingContext";
import SelfServiceWizard from "@/components/selfservice/SelfServiceWizard";
import { CheckCircle, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import fradesLogo from "@/assets/frades-logo.png";

const IDLE_TIMEOUT_MS = 2 * 60 * 1000;
const SUCCESS_RESET_MS = 10 * 1000;

const SelfService = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [showSuccess, setShowSuccess] = useState(searchParams.get("payment") === "success");
  const [resetKey, setResetKey] = useState(0);
  const [countdown, setCountdown] = useState(10);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resetKiosk = useCallback(() => {
    setShowSuccess(false);
    setSearchParams({});
    setResetKey((k) => k + 1);
    setCountdown(10);
  }, [setSearchParams]);

  // Auto-reset after success with countdown
  useEffect(() => {
    if (!showSuccess) return;
    setCountdown(10);
    const interval = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(interval);
          resetKiosk();
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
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

  useEffect(() => {
    if (searchParams.get("payment") === "success") {
      setShowSuccess(true);
    }
  }, [searchParams]);

  const BrandHeader = () => (
    <div className="flex flex-col items-center gap-1">
      <img src={fradesLogo} alt="Frades Mobility" className="h-12 brightness-0 invert" />
      <p className="text-sm font-light tracking-widest uppercase opacity-60">
        Your ride, done right.
      </p>
    </div>
  );

  if (showSuccess) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8">
        <div className="text-center space-y-8 animate-in fade-in zoom-in duration-500">
          <BrandHeader />
          <div className="w-28 h-28 rounded-full bg-success/10 flex items-center justify-center mx-auto">
            <CheckCircle className="w-16 h-16 text-success" />
          </div>
          <div className="space-y-3">
            <h1 className="text-4xl font-bold text-foreground">Boeking bevestigd!</h1>
            <p className="text-xl text-muted-foreground max-w-md">
              Uw chauffeur is onderweg. U ontvangt een bevestiging per e-mail.
            </p>
          </div>
          <div className="flex flex-col items-center gap-2 mt-8">
            <div className="w-12 h-12 rounded-full border-2 border-muted-foreground/30 flex items-center justify-center">
              <span className="text-lg font-semibold text-muted-foreground">{countdown}</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Scherm reset automatisch...
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Kiosk Header */}
      <div className="bg-foreground text-background py-6 px-8 shrink-0 shadow-lg relative">
        <Button
          variant="ghost"
          size="sm"
          className="absolute right-4 top-1/2 -translate-y-1/2 text-background/70 hover:text-background hover:bg-background/10"
          onClick={() => navigate("/auth")}
        >
          <LogIn className="w-4 h-4 mr-1.5" />
          Inloggen
        </Button>
        <div className="text-center">
          <BrandHeader />
          <p className="text-base font-medium opacity-70 mt-3">Boek hier uw chauffeur</p>
        </div>
      </div>

      {/* Wizard */}
      <div className="flex-1 flex items-start justify-center overflow-y-auto py-8 px-6">
        <div className="w-full max-w-2xl">
          <BookingProvider key={resetKey}>
            <SelfServiceWizard onRestart={resetKiosk} />
          </BookingProvider>
        </div>
      </div>
    </div>
  );
};

export default SelfService;
