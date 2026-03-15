import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Plane, Clock, Users, Smartphone } from "lucide-react";

const ALL_SERVICES = [
  { path: "/services/airport-transfers", icon: Plane, titleKey: "services:services.airportTransfers" },
  { path: "/services/private-chauffeur", icon: Clock, titleKey: "services:services.privateChauffeur" },
  { path: "/services/horeca-events", icon: Users, titleKey: "services:services.horecaEvents" },
  { path: "/services/mobile-app", icon: Smartphone, titleKey: "services:services.mobileApp" },
];

interface OtherServicesSectionProps {
  currentPath: string;
}

const OtherServicesSection = ({ currentPath }: OtherServicesSectionProps) => {
  const { t } = useTranslation(['services', 'common']);
  const otherServices = ALL_SERVICES.filter((s) => s.path !== currentPath);

  return (
    <section className="py-12">
      <div className="container mx-auto px-4">
        <h2 className="text-2xl font-bold text-foreground text-center mb-8">
          {t('services:services.otherServices', { defaultValue: 'Ontdek onze andere diensten' })}
        </h2>
        <div className="grid md:grid-cols-3 gap-4 max-w-3xl mx-auto">
          {otherServices.map((service) => (
            <Link
              key={service.path}
              to={service.path}
              className="flex items-center gap-3 p-4 bg-card border border-border rounded-xl hover:border-primary/50 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center shrink-0">
                <service.icon className="w-5 h-5 text-foreground" />
              </div>
              <span className="font-medium text-foreground text-sm">{t(service.titleKey)}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default OtherServicesSection;
