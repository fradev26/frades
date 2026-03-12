import { useEffect, useState, useCallback, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BookingProvider } from "@/components/booking/BookingContext";
import SelfServiceWizard from "@/components/selfservice/SelfServiceWizard";
import { CheckCircle, LogIn } from "lucide-react";
import { Button } from "@/components/ui/button";
import fradesLogo from "@/assets/frades-logo.png";
import kioskBg from "@/assets/kiosk-bg.png";

const IDLE_TIMEOUT_MS = 2 * 60 * 1000;
const SUCCESS_RESET_MS = 10 * 1000;

const LANGUAGES = [
  { code: "nl", flag: "🇳🇱", name: "Nederlands" },
  { code: "en", flag: "🇬🇧", name: "English" },
  { code: "fr", flag: "🇫🇷", name: "Français" },
  { code: "de", flag: "🇩🇪", name: "Deutsch" },
] as const;

const SelfService = () => {
  const navigate = useNavigate();
  const { i18n, t } = useTranslation("booking");
  const [searchParams, setSearchParams] = useSearchParams();
  const [showSuccess, setShowSuccess] = useState(searchParams.get("payment") === "success");
  const [resetKey, setResetKey] = useState(0);
  const [countdown, setCountdown] = useState(10);
  const [selectedLanguage, setSelectedLanguage] = useState<string | null>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resetKiosk = useCallback(() => {
    setShowSuccess(false);
    setSearchParams({});
    setResetKey((k) => k + 1);
    setCountdown(10);
    setSelectedLanguage(null);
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

  const handleLanguageSelect = (code: string) => {
    i18n.changeLanguage(code);
    setSelectedLanguage(code);
  };

  const BrandHeader = () => (
    <div className="flex flex-col items-center gap-1">
      <img src={fradesLogo} alt="Frades Chauffeurs Service" className="h-12 brightness-0 invert" />
      <p className="text-sm font-light tracking-widest uppercase opacity-60">
        Your ride, done right.
      </p>
    </div>
  );

  // Success screen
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

  // Step 0: Language / Attraction screen
  if (!selectedLanguage) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center p-8 relative overflow-hidden bg-cover bg-center"
        style={{ backgroundImage: `url(${kioskBg})` }}
      >
        {/* Gradient overlay — lighter center for visibility */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/30 to-black/60" />
        {/* Radial glow behind content */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(255,255,255,0.06)_0%,_transparent_70%)]" />

        {/* Login button */}
        <Button
          variant="ghost"
          size="sm"
          className="absolute right-6 top-6 z-10 text-background/50 hover:text-background hover:bg-background/10"
          onClick={() => navigate("/auth")}
        >
          <LogIn className="w-4 h-4 mr-1.5" />
          Login
        </Button>

        <div className="relative z-10 flex flex-col items-center gap-10 animate-in fade-in duration-700">
          {/* Large logo */}
          <img src={fradesLogo} alt="Frades Chauffeurs Service" className="h-24 brightness-0 invert drop-shadow-[0_0_30px_rgba(255,255,255,0.15)]" />

          {/* Slogan */}
          <p className="text-lg font-light tracking-[0.3em] uppercase text-background/70">
            Your ride, done right.
          </p>

          {/* Main headline — visible from meters away */}
          <div className="text-center space-y-3">
            <h1 className="text-6xl md:text-7xl font-bold text-background leading-tight drop-shadow-[0_2px_20px_rgba(255,255,255,0.1)]">
              Boek uw chauffeur
            </h1>
            <p className="text-2xl md:text-3xl font-light text-background/70">
              Book your chauffeur
            </p>
          </div>

          {/* Animated touch prompt */}
          <p className="text-background/60 text-lg animate-pulse mt-4">
            ▼ Kies uw taal · Choose your language ▼
          </p>

          {/* Language buttons */}
          <div className="grid grid-cols-2 gap-4 w-full max-w-md mt-2">
            {LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                onClick={() => handleLanguageSelect(lang.code)}
                className="flex items-center justify-center gap-3 bg-background/15 hover:bg-background/25 active:bg-background/35 border border-background/30 rounded-xl px-6 py-5 transition-all duration-200 active:scale-95 backdrop-blur-sm shadow-lg shadow-black/20"
              >
                <span className="text-4xl">{lang.flag}</span>
                <span className="text-xl font-medium text-background">{lang.name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Wizard (steps 1-3)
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
          Login
        </Button>
        <div className="text-center">
          <BrandHeader />
        </div>
      </div>

      {/* Wizard */}
      <div className="flex-1 flex items-start justify-center overflow-y-auto py-8 px-6">
        <div className="w-full max-w-2xl">
          <BookingProvider key={resetKey}>
            <SelfServiceWizard onRestart={resetKiosk} onSuccess={() => setShowSuccess(true)} />
          </BookingProvider>
        </div>
      </div>
    </div>
  );
};

export default SelfService;
