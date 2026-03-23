import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Plane, Clock, Users, Smartphone, MapPin, Car } from "lucide-react";

const ALL_SERVICES = [
  { path: "/taxi-gent", icon: MapPin, titleKey: "_static", staticTitle: "Taxi Gent" },
  { path: "/luchthavenvervoer-zaventem", icon: Plane, titleKey: "_static", staticTitle: "Luchthavenvervoer Zaventem" },
  { path: "/taxi-charleroi-airport", icon: Plane, titleKey: "_static", staticTitle: "Taxi Charleroi Airport" },
  { path: "/taxi-reserveren", icon: Car, titleKey: "_static", staticTitle: "Taxi Reserveren" },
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
  const otherServices = ALL_SERVICES.filter((s) => s.path !== currentPath).slice(0, 4);

  return (
    <section className="py-12">
      <div className="container mx-auto px-4">
        <h2 className="text-2xl font-bold text-foreground text-center mb-8">
          {t('services:services.otherServices', { defaultValue: 'Ontdek onze andere diensten' })}
        </h2>
        <div className="grid md:grid-cols-4 gap-4 max-w-4xl mx-auto">
          {otherServices.map((service) => (
            <Link
              key={service.path}
              to={service.path}
              className="flex items-center gap-3 p-4 bg-card border border-border rounded-xl hover:border-primary/50 transition-colors"
            >
              <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center shrink-0">
                <service.icon className="w-5 h-5 text-foreground" />
              </div>
              <span className="font-medium text-foreground text-sm">{service.titleKey === '_static' ? service.staticTitle : t(service.titleKey)}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

export default OtherServicesSection;
