import { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";

export interface ServiceCardProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  startingPrice?: string;
  features?: string[];
  badge?: string;
  link: string;
}

const ServiceCard = ({ icon: Icon, title, description, startingPrice, features, badge, link }: ServiceCardProps) => {
  const { t } = useTranslation('home');
  
  // Check if badge is "coming soon" variant in any language
  const comingSoonBadges = ['COMING SOON', 'BINNENKORT', 'BIENTÔT', 'DEMNÄCHST'];
  const newBadges = ['NEW', 'NIEUW', 'NOUVEAU', 'NEU'];
  
  const isComingSoon = badge ? comingSoonBadges.includes(badge.toUpperCase()) : false;
  const isNew = badge ? newBadges.includes(badge.toUpperCase()) : false;
  
  const CardContent = () => (
    <div className="relative bg-card border border-border rounded-lg p-6 md:p-8 text-center transition-all duration-300 hover:border-primary/50 hover:shadow-lg group h-full flex flex-col">
      {badge && (
        <Badge 
          className={`absolute top-3 right-3 text-xs ${
            isNew
              ? "bg-success text-white" 
              : "bg-muted text-muted-foreground"
          }`}
        >
          {badge}
        </Badge>
      )}
      
      <div className="w-14 h-14 md:w-16 md:h-16 mx-auto mb-4 rounded-lg bg-foreground flex items-center justify-center group-hover:scale-105 transition-transform duration-200">
        <Icon className="w-7 md:w-8 h-7 md:h-8 text-background" />
      </div>
      
      <h3 className="text-base md:text-lg font-semibold text-foreground leading-tight mb-2">
        {title}
      </h3>

      {description && (
        <p className="text-sm text-muted-foreground mb-4 flex-grow">
          {description}
        </p>
      )}

      {features && features.length > 0 && (
        <div className="space-y-2 mb-4 text-sm">
          {features.map((feature, idx) => (
            <div key={idx} className="flex items-center justify-center gap-2 text-muted-foreground">
              <span className="w-1 h-1 rounded-full bg-foreground" />
              {feature}
            </div>
          ))}
        </div>
      )}

      {startingPrice && (
        <div className="mt-auto pt-4 border-t border-border">
          <p className="text-sm text-muted-foreground">{t('common:from', { defaultValue: 'Vanaf' })}</p>
          <p className="text-xl font-bold text-foreground">{startingPrice}</p>
        </div>
      )}

      <div className="mt-4 text-primary font-medium text-sm group-hover:translate-x-1 transition-transform">
        {t('common:moreInfo', { defaultValue: 'Meer info' })} →
      </div>
    </div>
  );

  return (
    <Link to={link} className="block">
      <CardContent />
    </Link>
  );
};

export default ServiceCard;
