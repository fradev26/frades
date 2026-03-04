import { useState } from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

const PromoBanner = () => {
  const [dismissed, setDismissed] = useState(false);
  const { t } = useTranslation('home');

  if (dismissed) return null;

  return (
    <div className="fixed bottom-20 md:bottom-4 left-4 right-4 z-40 flex justify-center pointer-events-none pb-safe">
      <div className="pointer-events-auto flex items-center gap-3 px-4 py-2.5 rounded-full bg-background/95 backdrop-blur-sm border border-border shadow-lg text-sm max-w-md">
        <span className="w-2 h-2 rounded-full bg-success animate-pulse shrink-0" />
        <span className="text-foreground font-medium">{t('promoBanner')}</span>
        <Button size="sm" variant="default" className="h-7 text-xs shrink-0" asChild>
          <Link to="/auth">{t('common:register')}</Link>
        </Button>
        <button
          onClick={() => setDismissed(true)}
          className="text-muted-foreground hover:text-foreground shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default PromoBanner;
