import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronRight, Home } from "lucide-react";

const BREADCRUMB_LABELS: Record<string, Record<string, string>> = {
  nl: {
    "/taxi-gent": "Taxi Gent",
    "/luchthavenvervoer-zaventem": "Luchthavenvervoer Zaventem",
    "/taxi-charleroi-airport": "Taxi Charleroi Airport",
    "/taxi-reserveren": "Taxi Reserveren",
    "/services/airport-transfers": "Luchthaven Transfers",
    "/services/private-chauffeur": "Privé Chauffeur",
    "/services/horeca-events": "Horeca & Evenementen",
    "/services/mobile-app": "Mobiele App",
    "/about": "Over ons",
    "/contact": "Contact",
    "/faq": "FAQ",
    "/jobs": "Vacatures",
    "/terms": "Voorwaarden",
    "/privacy": "Privacy",
    "/cookies": "Cookies",
    "/business/landing": "Zakelijk",
  },
  en: {
    "/taxi-gent": "Taxi Ghent",
    "/luchthavenvervoer-zaventem": "Airport Transfer Zaventem",
    "/taxi-charleroi-airport": "Taxi Charleroi Airport",
    "/taxi-reserveren": "Book a Taxi",
    "/services/airport-transfers": "Airport Transfers",
    "/services/private-chauffeur": "Private Chauffeur",
    "/services/horeca-events": "Hospitality & Events",
    "/services/mobile-app": "Mobile App",
    "/about": "About",
    "/contact": "Contact",
    "/faq": "FAQ",
    "/jobs": "Careers",
    "/terms": "Terms",
    "/privacy": "Privacy",
    "/cookies": "Cookies",
    "/business/landing": "Business",
  },
  fr: {
    "/taxi-gent": "Taxi Gand",
    "/luchthavenvervoer-zaventem": "Transfert Aéroport Zaventem",
    "/taxi-charleroi-airport": "Taxi Charleroi Airport",
    "/taxi-reserveren": "Réserver un Taxi",
    "/services/airport-transfers": "Transferts Aéroport",
    "/services/private-chauffeur": "Chauffeur Privé",
    "/services/horeca-events": "Hôtellerie & Événements",
    "/services/mobile-app": "Application Mobile",
    "/about": "À propos",
    "/contact": "Contact",
    "/faq": "FAQ",
    "/jobs": "Carrières",
    "/terms": "Conditions",
    "/privacy": "Confidentialité",
    "/cookies": "Cookies",
    "/business/landing": "Entreprise",
  },
  de: {
    "/taxi-gent": "Taxi Gent",
    "/luchthavenvervoer-zaventem": "Flughafentransfer Zaventem",
    "/taxi-charleroi-airport": "Taxi Charleroi Airport",
    "/taxi-reserveren": "Taxi Buchen",
    "/services/airport-transfers": "Flughafentransfers",
    "/services/private-chauffeur": "Privatchauffeur",
    "/services/horeca-events": "Gastronomie & Events",
    "/services/mobile-app": "Mobile App",
    "/about": "Über uns",
    "/contact": "Kontakt",
    "/faq": "FAQ",
    "/jobs": "Karriere",
    "/terms": "AGB",
    "/privacy": "Datenschutz",
    "/cookies": "Cookies",
    "/business/landing": "Geschäftlich",
  },
};

interface BreadcrumbsProps {
  path: string;
}

const Breadcrumbs = ({ path }: BreadcrumbsProps) => {
  const { i18n } = useTranslation();
  const lang = i18n.language || "nl";
  const labels = BREADCRUMB_LABELS[lang] || BREADCRUMB_LABELS.nl;
  const label = labels[path] || path.replace(/^\//, "");

  return (
    <nav aria-label="Breadcrumb" className="container mx-auto px-4 pt-20 pb-2">
      <ol className="flex items-center gap-1 text-sm text-muted-foreground" itemScope itemType="https://schema.org/BreadcrumbList">
        <li itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem">
          <Link to="/" className="hover:text-foreground transition-colors flex items-center gap-1" itemProp="item">
            <Home className="w-3.5 h-3.5" />
            <span itemProp="name">Home</span>
          </Link>
          <meta itemProp="position" content="1" />
        </li>
        <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/50" />
        <li itemProp="itemListElement" itemScope itemType="https://schema.org/ListItem">
          <span className="text-foreground font-medium" itemProp="name">{label}</span>
          <meta itemProp="position" content="2" />
        </li>
      </ol>
    </nav>
  );
};

export default Breadcrumbs;