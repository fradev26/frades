export const getLocalBusinessSchema = () => ({
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "@id": "https://frades.lovable.app",
  name: "FRADES",
  description: "Professionele chauffeursservice in België. Luxueus vervoer voor luchthavens, evenementen en zakelijk gebruik.",
  url: "https://frades.lovable.app",
  telephone: "+32495816007",
  email: "info@frades.be",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Eedstraat 42a",
    addressLocality: "Zwijnaarde",
    postalCode: "9052",
    addressRegion: "Oost-Vlaanderen",
    addressCountry: "BE",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: 51.0130,
    longitude: 3.7098,
  },
  openingHoursSpecification: {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    opens: "00:00",
    closes: "23:59",
  },
  priceRange: "€€€",
  aggregateRating: {
    "@type": "AggregateRating",
    ratingValue: "4.9",
    reviewCount: "150",
    bestRating: "5",
  },
  sameAs: [
    "https://wa.me/32495816007",
  ],
});

export const getServiceSchema = (name: string, description: string) => ({
  "@context": "https://schema.org",
  "@type": "Service",
  name,
  description,
  provider: {
    "@type": "LocalBusiness",
    name: "FRADES",
    url: "https://frades.lovable.app",
  },
  areaServed: {
    "@type": "Country",
    name: "Belgium",
  },
  serviceType: "Chauffeur Service",
});

const BASE_URL = "https://frades.lovable.app";

const BREADCRUMB_LABELS: Record<string, Record<string, string>> = {
  nl: {
    "/": "Home",
    "/about": "Over ons",
    "/contact": "Contact",
    "/jobs": "Vacatures",
    "/terms": "Algemene Voorwaarden",
    "/privacy": "Privacybeleid",
    "/cookies": "Cookiebeleid",
    "/services/airport-transfers": "Luchthaven Transfers",
    "/services/private-chauffeur": "Privé Chauffeur",
    "/services/horeca-events": "Horeca & Evenementen",
    "/services/mobile-app": "Mobiele App",
  },
  en: {
    "/": "Home",
    "/about": "About",
    "/contact": "Contact",
    "/jobs": "Careers",
    "/terms": "Terms & Conditions",
    "/privacy": "Privacy Policy",
    "/cookies": "Cookie Policy",
    "/services/airport-transfers": "Airport Transfers",
    "/services/private-chauffeur": "Private Chauffeur",
    "/services/horeca-events": "Hospitality & Events",
    "/services/mobile-app": "Mobile App",
  },
  fr: {
    "/": "Accueil",
    "/about": "À propos",
    "/contact": "Contact",
    "/jobs": "Carrières",
    "/terms": "Conditions Générales",
    "/privacy": "Politique de Confidentialité",
    "/cookies": "Politique de Cookies",
    "/services/airport-transfers": "Transferts Aéroport",
    "/services/private-chauffeur": "Chauffeur Privé",
    "/services/horeca-events": "Hôtellerie & Événements",
    "/services/mobile-app": "Application Mobile",
  },
  de: {
    "/": "Startseite",
    "/about": "Über uns",
    "/contact": "Kontakt",
    "/jobs": "Karriere",
    "/terms": "AGB",
    "/privacy": "Datenschutz",
    "/cookies": "Cookie-Richtlinie",
    "/services/airport-transfers": "Flughafentransfers",
    "/services/private-chauffeur": "Privatchauffeur",
    "/services/horeca-events": "Gastronomie & Events",
    "/services/mobile-app": "Mobile App",
  },
};

export const getBreadcrumbSchema = (path: string, lang: string = "nl") => {
  const labels = BREADCRUMB_LABELS[lang] || BREADCRUMB_LABELS.nl;
  const servicesLabel: Record<string, string> = {
    nl: "Diensten", en: "Services", fr: "Services", de: "Dienstleistungen",
  };

  const items: { name: string; url: string }[] = [
    { name: labels["/"] || "Home", url: BASE_URL },
  ];

  if (path !== "/") {
    // For service pages, add intermediate "Services" crumb
    if (path.startsWith("/services/")) {
      items.push({ name: servicesLabel[lang] || "Services", url: `${BASE_URL}/services` });
    }
    items.push({ name: labels[path] || path.split("/").pop() || "", url: `${BASE_URL}${path}` });
  }

  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
};
