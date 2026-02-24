import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Cookie } from "lucide-react";

const COOKIE_CONSENT_KEY = "frades-cookie-consent";

const CookieConsent = () => {
  const [visible, setVisible] = useState(false);
  const { t } = useTranslation('common');

  useEffect(() => {
    const consent = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!consent) {
      // Small delay for better UX
      const timer = setTimeout(() => setVisible(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem(COOKIE_CONSENT_KEY, "accepted");
    setVisible(false);
  };

  const handleDecline = () => {
    localStorage.setItem(COOKIE_CONSENT_KEY, "declined");
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed left-0 right-0 z-[60] p-4 top-0 animate-in slide-in-from-top-4 duration-500 md:top-auto md:bottom-0 md:animate-in md:slide-in-from-bottom-4">
      <div className="container mx-auto max-w-4xl">
        <div className="bg-card border border-border rounded-xl shadow-lg p-4 md:p-6 flex flex-col md:flex-row items-start md:items-center gap-4">
          <Cookie className="w-8 h-8 text-primary flex-shrink-0 hidden md:block" />
          <div className="flex-1">
            <p className="text-sm text-foreground font-medium mb-1">
              {t('cookieConsent.title', 'We gebruiken cookies')}
            </p>
            <p className="text-xs text-muted-foreground">
              {t('cookieConsent.description', 'Wij gebruiken cookies om uw ervaring te verbeteren. Door verder te gaan gaat u akkoord met ons')}{' '}
              <Link to="/cookies" className="text-primary hover:underline">
                {t('cookieConsent.cookiePolicy', 'cookiebeleid')}
              </Link>.
            </p>
          </div>
          <div className="flex gap-2 w-full md:w-auto flex-shrink-0">
            <Button variant="outline" size="sm" onClick={handleDecline} className="flex-1 md:flex-none">
              {t('cookieConsent.decline', 'Weigeren')}
            </Button>
            <Button variant="taxi" size="sm" onClick={handleAccept} className="flex-1 md:flex-none">
              {t('cookieConsent.accept', 'Accepteren')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CookieConsent;
