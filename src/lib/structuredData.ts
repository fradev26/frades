import { COMPANY_ADDRESS } from "@/lib/companyAddress";
// Reusable regional data
const AREA_SERVED_CITIES = [
  { "@type": "City", name: "Gent", containedInPlace: { "@type": "AdministrativeArea", name: "Oost-Vlaanderen" } },
  { "@type": "City", name: "Brussel" },
  { "@type": "City", name: "Antwerpen" },
  { "@type": "City", name: "Brugge" },
  { "@type": "City", name: "Kortrijk" },
  { "@type": "City", name: "Leuven" },
  { "@type": "City", name: "Hasselt" },
  { "@type": "City", name: "Knokke-Heist" },
  { "@type": "City", name: "Oostende" },
  { "@type": "AdministrativeArea", name: "Oost-Vlaanderen" },
  { "@type": "AdministrativeArea", name: "West-Vlaanderen" },
  { "@type": "AdministrativeArea", name: "Vlaams-Brabant" },
  { "@type": "AdministrativeArea", name: "Brussels Hoofdstedelijk Gewest" },
  { "@type": "Country", name: "Belgium" },
];

const SERVICE_AREA_GEO_CIRCLE = {
  "@type": "GeoCircle",
  geoMidpoint: {
    "@type": "GeoCoordinates",
    latitude: 51.0130,
    longitude: 3.7098,
  },
  geoRadius: "100000", // 100km in meters
};

export const getLocalBusinessSchema = () => ({
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "@id": "https://frades.be/#business",
  name: "Frades Chauffeurs Service",
  description: "Professionele chauffeursservice in Gent en heel België. Luxueus vervoer voor luchthavens, evenementen en zakelijk gebruik.",
  url: "https://frades.be",
  telephone: "+32495816007",
  email: "taxi@frades.be",
  logo: "https://frades.be/frades-og.png",
  image: "https://frades.be/frades-og.png",
  address: {
    "@type": "PostalAddress",
    streetAddress: COMPANY_ADDRESS.street,
    addressLocality: COMPANY_ADDRESS.city,
    postalCode: COMPANY_ADDRESS.postalCode,
    addressRegion: COMPANY_ADDRESS.region,
    addressCountry: "BE",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: COMPANY_ADDRESS.latitude,
    longitude: COMPANY_ADDRESS.longitude,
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
    "https://g.page/r/CSxfshTVSXXFECA",
  ],
  hasMap: "https://maps.google.com/?q=Frades+Chauffeurs+Service,+Kapelstraat+38,+8880+Sint-Eloois-Winkel",
  areaServed: AREA_SERVED_CITIES,
  serviceArea: SERVICE_AREA_GEO_CIRCLE,
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Chauffeur Services",
    itemListElement: [
      {
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: "Airport Transfers",
          description: "Stressvrij vervoer van en naar Brussels Airport, Charleroi en Schiphol met vluchttracking",
        },
      },
      {
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: "Private Chauffeur",
          description: "Privéchauffeur per uur of per dag in Gent, Brussel, Antwerpen en heel België",
        },
      },
      {
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: "Horeca & Events",
          description: "Flexibele transportoplossingen voor evenementen en gastvrijheid in Vlaanderen en Brussel",
        },
      },
    ],
  },
});

// Organization schema for brand-level AEO signals
export const getOrganizationSchema = () => ({
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://frades.be/#organization",
  name: "Frades Chauffeurs Service",
  url: "https://frades.be",
  slogan: "Your ride, done right",
  logo: {
    "@type": "ImageObject",
    url: "https://frades.be/frades-og.png",
    width: 1200,
    height: 630,
  },
  contactPoint: [
    {
      "@type": "ContactPoint",
      telephone: "+32495816007",
      contactType: "customer service",
      areaServed: "BE",
      availableLanguage: ["Dutch", "English", "French", "German"],
    },
    {
      "@type": "ContactPoint",
      telephone: "+32495816007",
      contactType: "reservations",
      areaServed: "BE",
      availableLanguage: ["Dutch", "English", "French", "German"],
    },
  ],
  sameAs: [
    "https://wa.me/32495816007",
    "https://g.page/r/CSxfshTVSXXFECA",
  ],
  foundingLocation: {
    "@type": "Place",
    name: "Zwijnaarde, Belgium",
  },
  areaServed: AREA_SERVED_CITIES,
  knowsAbout: [
    "chauffeur service",
    "airport transfers",
    "luxury transport",
    "private driver",
    "event transport",
    "chauffeur Gent",
    "luchthavenvervoer België",
    "privéchauffeur Vlaanderen",
  ],
});

// WebSite schema with SearchAction for sitelinks searchbox (AEO)
export const getWebSiteSchema = () => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": "https://frades.be/#website",
  name: "Frades Chauffeurs Service",
  url: "https://frades.be",
  description: "Professional chauffeur service in Belgium",
  inLanguage: ["nl", "en", "fr", "de"],
  publisher: { "@id": "https://frades.be/#organization" },
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: "https://frades.be/?q={search_term_string}",
    },
    "query-input": "required name=search_term_string",
  },
});

// Speakable schema for AEO — marks content suitable for voice/AI assistants
export const getSpeakableSchema = (cssSelectors: string[]) => ({
  "@context": "https://schema.org",
  "@type": "WebPage",
  speakable: {
    "@type": "SpeakableSpecification",
    cssSelector: cssSelectors,
  },
});

// HowTo schema for booking flow — helps AI assistants explain the booking process
export const getHowToBookSchema = (lang: string = "nl") => {
  const data: Record<string, { name: string; description: string; steps: { name: string; text: string }[] }> = {
    nl: {
      name: "Hoe boek ik een chauffeur bij FRADES?",
      description: "Boek in 3 eenvoudige stappen een professionele chauffeur via frades.be",
      steps: [
        { name: "Vul je route in", text: "Kies je ophaaladres, bestemming, datum en tijdstip op frades.be" },
        { name: "Kies je voertuig", text: "Selecteer het gewenste voertuig en het aantal passagiers" },
        { name: "Bevestig en betaal", text: "Controleer je boeking en betaal veilig online via Stripe" },
      ],
    },
    en: {
      name: "How to book a chauffeur with FRADES?",
      description: "Book a professional chauffeur in 3 simple steps via frades.be",
      steps: [
        { name: "Enter your route", text: "Choose your pickup address, destination, date and time on frades.be" },
        { name: "Select your vehicle", text: "Pick your preferred vehicle and number of passengers" },
        { name: "Confirm and pay", text: "Review your booking and pay securely online via Stripe" },
      ],
    },
    fr: {
      name: "Comment réserver un chauffeur chez FRADES ?",
      description: "Réservez un chauffeur professionnel en 3 étapes simples via frades.be",
      steps: [
        { name: "Entrez votre itinéraire", text: "Choisissez votre adresse de prise en charge, destination, date et heure sur frades.be" },
        { name: "Sélectionnez votre véhicule", text: "Choisissez le véhicule souhaité et le nombre de passagers" },
        { name: "Confirmez et payez", text: "Vérifiez votre réservation et payez en toute sécurité en ligne" },
      ],
    },
    de: {
      name: "Wie buche ich einen Chauffeur bei FRADES?",
      description: "Buchen Sie einen professionellen Chauffeur in 3 einfachen Schritten über frades.be",
      steps: [
        { name: "Route eingeben", text: "Wählen Sie Abholadresse, Ziel, Datum und Uhrzeit auf frades.be" },
        { name: "Fahrzeug wählen", text: "Wählen Sie das gewünschte Fahrzeug und die Passagieranzahl" },
        { name: "Bestätigen und bezahlen", text: "Überprüfen Sie Ihre Buchung und bezahlen Sie sicher online" },
      ],
    },
  };

  const d = data[lang] || data.nl;

  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: d.name,
    description: d.description,
    totalTime: "PT3M",
    tool: {
      "@type": "HowToTool",
      name: "frades.be website or WhatsApp",
    },
    step: d.steps.map((step, i) => ({
      "@type": "HowToStep",
      position: i + 1,
      name: step.name,
      text: step.text,
      url: `https://frades.be/#step${i + 1}`,
    })),
  };
};

// Service-specific area served mappings
const AIRPORT_AREAS = [
  { "@type": "Airport", name: "Brussels Airport (BRU)" },
  { "@type": "Airport", name: "Brussels South Charleroi Airport (CRL)" },
  { "@type": "Airport", name: "Amsterdam Airport Schiphol (AMS)" },
  ...AREA_SERVED_CITIES.slice(0, 9), // Cities only
];

export const getServiceSchema = (name: string, description: string, serviceAreas?: Record<string, unknown>[]) => ({
  "@context": "https://schema.org",
  "@type": "Service",
  name,
  description,
  provider: {
    "@type": "LocalBusiness",
    "@id": "https://frades.be/#business",
    name: "Frades Chauffeurs Service",
    url: "https://frades.be",
  },
  areaServed: serviceAreas || AREA_SERVED_CITIES,
  serviceType: "Chauffeur Service",
  offers: {
    "@type": "Offer",
    availability: "https://schema.org/InStock",
    areaServed: serviceAreas || AREA_SERVED_CITIES,
  },
});

// Airport-specific service schema
export const getAirportServiceSchema = (name: string, description: string) =>
  getServiceSchema(name, description, AIRPORT_AREAS as Record<string, unknown>[]);

// TaxiService schema — specific @type for taxi/route landing pages
export const getTaxiServiceSchema = (options: {
  name: string;
  description: string;
  url: string;
  areaServed?: string;
  priceSpecifications?: { name: string; price: string; priceCurrency?: string; description?: string }[];
}) => ({
  "@context": "https://schema.org",
  "@type": "TaxiService",
  name: options.name,
  description: options.description,
  url: options.url,
  provider: {
    "@type": "LocalBusiness",
    "@id": "https://frades.be/#business",
    name: "Frades Chauffeurs Service",
  },
  areaServed: options.areaServed
    ? { "@type": "City", name: options.areaServed }
    : AREA_SERVED_CITIES,
  availableChannel: {
    "@type": "ServiceChannel",
    serviceUrl: "https://frades.be/taxi-reserveren",
    servicePhone: "+32495816007",
  },
  ...(options.priceSpecifications && options.priceSpecifications.length > 0
    ? {
        offers: options.priceSpecifications.map((ps) => ({
          "@type": "Offer",
          name: ps.name,
          priceSpecification: {
            "@type": "PriceSpecification",
            price: ps.price,
            priceCurrency: ps.priceCurrency || "EUR",
            description: ps.description,
          },
        })),
      }
    : {
        offers: {
          "@type": "Offer",
          availability: "https://schema.org/InStock",
          priceSpecification: {
            "@type": "PriceSpecification",
            priceCurrency: "EUR",
          },
        },
      }),
});

// Service area schema with popular routes for AEO
export const getServiceAreaSchema = () => ({
  "@context": "https://schema.org",
  "@type": "Service",
  name: "Chauffeurservice België",
  description: "Professionele chauffeursservice vanuit Gent naar alle Belgische steden en luchthavens",
  provider: { "@id": "https://frades.be/#business" },
  serviceType: "Chauffeur Service",
  areaServed: AREA_SERVED_CITIES,
  serviceArea: SERVICE_AREA_GEO_CIRCLE,
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Populaire routes",
    itemListElement: [
      { "@type": "Offer", name: "Gent → Brussels Airport", description: "Luchthavenvervoer vanuit Gent naar Zaventem" },
      { "@type": "Offer", name: "Antwerpen → Brussels Airport", description: "Luchthavenvervoer vanuit Antwerpen naar Zaventem" },
      { "@type": "Offer", name: "Brugge → Brussels Airport", description: "Luchthavenvervoer vanuit Brugge naar Zaventem" },
      { "@type": "Offer", name: "Gent → Charleroi Airport", description: "Luchthavenvervoer vanuit Gent naar Charleroi" },
      { "@type": "Offer", name: "Gent → Schiphol", description: "Luchthavenvervoer vanuit Gent naar Amsterdam Schiphol" },
      { "@type": "Offer", name: "Kortrijk → Brussels Airport", description: "Luchthavenvervoer vanuit Kortrijk naar Zaventem" },
      { "@type": "Offer", name: "Knokke-Heist → Brussels Airport", description: "Luchthavenvervoer vanuit Knokke naar Zaventem" },
    ],
  },
});

const BASE_URL = "https://frades.be";

const BREADCRUMB_LABELS: Record<string, Record<string, string>> = {
  nl: {
    "/": "Home",
    "/about": "Over ons",
    "/contact": "Contact",
    "/faq": "Veelgestelde vragen",
    "/jobs": "Vacatures",
    "/terms": "Algemene Voorwaarden",
    "/privacy": "Privacybeleid",
    "/cookies": "Cookiebeleid",
    "/taxi-gent": "Taxi Gent",
    "/luchthavenvervoer-zaventem": "Luchthavenvervoer Zaventem",
    "/taxi-charleroi-airport": "Taxi Charleroi Airport",
    "/taxi-reserveren": "Taxi Reserveren",
    "/services/airport-transfers": "Luchthaven Transfers",
    "/services/private-chauffeur": "Privé Chauffeur",
    "/services/horeca-events": "Horeca & Evenementen",
    "/services/mobile-app": "Mobiele App",
    "/business/landing": "Zakelijk Vervoer",
  },
  en: {
    "/": "Home",
    "/about": "About",
    "/contact": "Contact",
    "/faq": "FAQ",
    "/jobs": "Careers",
    "/terms": "Terms & Conditions",
    "/privacy": "Privacy Policy",
    "/cookies": "Cookie Policy",
    "/taxi-gent": "Taxi Ghent",
    "/luchthavenvervoer-zaventem": "Airport Transfer Zaventem",
    "/taxi-charleroi-airport": "Taxi Charleroi Airport",
    "/taxi-reserveren": "Book a Taxi",
    "/services/airport-transfers": "Airport Transfers",
    "/services/private-chauffeur": "Private Chauffeur",
    "/services/horeca-events": "Hospitality & Events",
    "/services/mobile-app": "Mobile App",
    "/business/landing": "Business Transport",
  },
  fr: {
    "/": "Accueil",
    "/about": "À propos",
    "/contact": "Contact",
    "/faq": "FAQ",
    "/jobs": "Carrières",
    "/terms": "Conditions Générales",
    "/privacy": "Politique de Confidentialité",
    "/cookies": "Politique de Cookies",
    "/taxi-gent": "Taxi Gand",
    "/luchthavenvervoer-zaventem": "Transfert Aéroport Zaventem",
    "/taxi-charleroi-airport": "Taxi Charleroi Airport",
    "/taxi-reserveren": "Réserver un Taxi",
    "/services/airport-transfers": "Transferts Aéroport",
    "/services/private-chauffeur": "Chauffeur Privé",
    "/services/horeca-events": "Hôtellerie & Événements",
    "/services/mobile-app": "Application Mobile",
    "/business/landing": "Transport Professionnel",
  },
  de: {
    "/": "Startseite",
    "/about": "Über uns",
    "/contact": "Kontakt",
    "/faq": "FAQ",
    "/jobs": "Karriere",
    "/terms": "AGB",
    "/privacy": "Datenschutz",
    "/cookies": "Cookie-Richtlinie",
    "/taxi-gent": "Taxi Gent",
    "/luchthavenvervoer-zaventem": "Flughafentransfer Zaventem",
    "/taxi-charleroi-airport": "Taxi Charleroi Airport",
    "/taxi-reserveren": "Taxi Buchen",
    "/services/airport-transfers": "Flughafentransfers",
    "/services/private-chauffeur": "Privatchauffeur",
    "/services/horeca-events": "Gastronomie & Events",
    "/services/mobile-app": "Mobile App",
    "/business/landing": "Geschäftstransport",
  },
};

export const getFAQSchema = (faqs: { question: string; answer: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: faq.answer,
    },
  })),
});

export const ABOUT_FAQS: Record<string, { question: string; answer: string }[]> = {
  nl: [
    { question: "Wat is FRADES?", answer: "FRADES is een professionele chauffeursservice gevestigd in Sint-Eloois-Winkel, gespecialiseerd in luxueus vervoer voor luchthavens, evenementen en zakelijk gebruik in heel België." },
    { question: "Is FRADES 24/7 beschikbaar?", answer: "Ja, onze services zijn beschikbaar dag en nacht, inclusief vroege en late ritten. Onze chauffeurs zijn actief in Gent, Brussel, Antwerpen, Brugge en de rest van België." },
    { question: "Zijn de chauffeurs professioneel?", answer: "Al onze chauffeurs zijn gescreend, ervaren en gericht op comfort, discretie en betrouwbaarheid." },
    { question: "Waar opereert FRADES?", answer: "FRADES opereert vanuit Sint-Eloois-Winkel in heel België: Oost-Vlaanderen, West-Vlaanderen, Antwerpen, Brussel, Vlaams-Brabant en verder. Populaire routes zijn Gent–Brussels Airport, Antwerpen–Zaventem en Brugge–Charleroi." },
    { question: "Hoeveel kost een chauffeur van Gent naar Brussels Airport?", answer: "De prijs voor een rit van Gent naar Brussels Airport (Zaventem) hangt af van het voertuig en tijdstip. Vraag een offerte aan via frades.be of WhatsApp voor een exacte prijs." },
    { question: "Rijdt FRADES ook in Antwerpen?", answer: "Ja, FRADES biedt chauffeursservice in Antwerpen en omgeving. We rijden regelmatig van Antwerpen naar Brussels Airport, Schiphol en andere bestemmingen." },
    { question: "Kan ik een chauffeur boeken in Brugge?", answer: "Absoluut! We bieden chauffeursservice in Brugge, Knokke-Heist, Oostende en heel West-Vlaanderen." },
  ],
  en: [
    { question: "What is FRADES?", answer: "FRADES is a professional chauffeur service based in Sint-Eloois-Winkel, Belgium, specializing in luxury transport for airports, events and business use across Belgium." },
    { question: "Is FRADES available 24/7?", answer: "Yes, our services are available day and night, including early morning and late-night rides. Our chauffeurs are active in Ghent, Brussels, Antwerp, Bruges and throughout Belgium." },
    { question: "Are the chauffeurs professional?", answer: "All our chauffeurs are screened, experienced and focused on comfort, discretion and reliability." },
    { question: "Where does FRADES operate?", answer: "FRADES operates from Sint-Eloois-Winkel across all of Belgium: East Flanders, West Flanders, Antwerp, Brussels, Flemish Brabant and beyond. Popular routes include Ghent–Brussels Airport, Antwerp–Zaventem and Bruges–Charleroi." },
    { question: "How much does a chauffeur from Ghent to Brussels Airport cost?", answer: "The price for a ride from Ghent to Brussels Airport (Zaventem) depends on the vehicle and time. Request a quote on frades.be or via WhatsApp for an exact price." },
    { question: "Does FRADES operate in Antwerp?", answer: "Yes, FRADES offers chauffeur service in Antwerp and surroundings. We regularly drive from Antwerp to Brussels Airport, Schiphol and other destinations." },
    { question: "Can I book a chauffeur in Bruges?", answer: "Absolutely! We offer chauffeur service in Bruges, Knokke-Heist, Ostend and all of West Flanders." },
  ],
  fr: [
    { question: "Qu'est-ce que FRADES ?", answer: "FRADES est un service de chauffeur professionnel basé à Sint-Eloois-Winkel, spécialisé dans le transport de luxe pour les aéroports, événements et usage professionnel dans toute la Belgique." },
    { question: "FRADES est-il disponible 24h/24 ?", answer: "Oui, nos services sont disponibles jour et nuit. Nos chauffeurs sont actifs à Gand, Bruxelles, Anvers, Bruges et dans toute la Belgique." },
    { question: "Les chauffeurs sont-ils professionnels ?", answer: "Tous nos chauffeurs sont vérifiés, expérimentés et axés sur le confort, la discrétion et la fiabilité." },
    { question: "Où FRADES opère-t-il ?", answer: "FRADES opère depuis Sint-Eloois-Winkel dans toute la Belgique : Flandre orientale, Flandre occidentale, Anvers, Bruxelles et au-delà. Routes populaires : Gand–Brussels Airport, Anvers–Zaventem et Bruges–Charleroi." },
    { question: "FRADES dessert-il Anvers ?", answer: "Oui, FRADES propose un service de chauffeur à Anvers et ses environs, avec des trajets réguliers vers Brussels Airport et Schiphol." },
    { question: "Puis-je réserver un chauffeur à Bruges ?", answer: "Bien sûr ! Nous offrons un service de chauffeur à Bruges, Knokke-Heist, Ostende et toute la Flandre occidentale." },
  ],
  de: [
    { question: "Was ist FRADES?", answer: "FRADES ist ein professioneller Chauffeurservice mit Sitz in Sint-Eloois-Winkel, spezialisiert auf Luxustransport für Flughäfen, Veranstaltungen und Geschäftsreisen in ganz Belgien." },
    { question: "Ist FRADES rund um die Uhr verfügbar?", answer: "Ja, unser Service ist Tag und Nacht verfügbar. Unsere Chauffeure sind in Gent, Brüssel, Antwerpen, Brügge und ganz Belgien aktiv." },
    { question: "Sind die Chauffeure professionell?", answer: "Alle unsere Chauffeure sind überprüft, erfahren und auf Komfort, Diskretion und Zuverlässigkeit ausgerichtet." },
    { question: "Wo ist FRADES tätig?", answer: "FRADES ist von Sint-Eloois-Winkel aus in ganz Belgien tätig: Ostflandern, Westflandern, Antwerpen, Brüssel und darüber hinaus. Beliebte Strecken: Gent–Brussels Airport, Antwerpen–Zaventem und Brügge–Charleroi." },
    { question: "Fährt FRADES auch in Antwerpen?", answer: "Ja, FRADES bietet Chauffeurservice in Antwerpen und Umgebung mit regelmäßigen Fahrten zum Brussels Airport und Schiphol." },
    { question: "Kann ich einen Chauffeur in Brügge buchen?", answer: "Selbstverständlich! Wir bieten Chauffeurservice in Brügge, Knokke-Heist, Ostende und ganz Westflandern." },
  ],
};

export const AIRPORT_FAQS: Record<string, { question: string; answer: string }[]> = {
  nl: [
    { question: "Wordt mijn vlucht getrackt?", answer: "Ja, we volgen uw vlucht en passen de ophaaltijd automatisch aan bij vertragingen." },
    { question: "Is er wachttijd inbegrepen?", answer: "Ja, gratis wachttijd is inbegrepen voor bagageband en douane." },
    { question: "Kan ik ook naar cruiseterminals?", answer: "Ja, we bieden ook directe transfers van en naar cruiseterminals en havens." },
    { question: "Wat als mijn vlucht vertraging heeft?", answer: "Geen zorgen, we monitoren uw vlucht en passen de ophaaltijd automatisch aan zonder extra kosten." },
    { question: "Naar welke luchthavens rijdt FRADES?", answer: "FRADES rijdt naar Brussels Airport (Zaventem), Brussels South Charleroi Airport en Amsterdam Schiphol. We halen u op in Gent, Brussel, Antwerpen, Brugge of elke andere locatie in België." },
  ],
  en: [
    { question: "Is my flight tracked?", answer: "Yes, we track your flight and automatically adjust pickup time for delays." },
    { question: "Is waiting time included?", answer: "Yes, free waiting time is included for baggage claim and customs." },
    { question: "Can I book transfers to cruise terminals?", answer: "Yes, we offer direct transfers to and from cruise terminals and ports." },
    { question: "What if my flight is delayed?", answer: "No worries, we monitor your flight and adjust pickup time automatically at no extra cost." },
    { question: "Which airports does FRADES serve?", answer: "FRADES serves Brussels Airport (Zaventem), Brussels South Charleroi Airport and Amsterdam Schiphol. We pick you up in Ghent, Brussels, Antwerp, Bruges or any other location in Belgium." },
  ],
  fr: [
    { question: "Mon vol est-il suivi ?", answer: "Oui, nous suivons votre vol et ajustons automatiquement l'heure de prise en charge en cas de retard." },
    { question: "Le temps d'attente est-il inclus ?", answer: "Oui, un temps d'attente gratuit est inclus pour la récupération des bagages et les douanes." },
    { question: "Proposez-vous des transferts vers les terminaux de croisière ?", answer: "Oui, nous proposons des transferts directs vers et depuis les terminaux de croisière et les ports." },
    { question: "Que se passe-t-il si mon vol est retardé ?", answer: "Pas de souci, nous surveillons votre vol et ajustons l'heure automatiquement sans frais supplémentaires." },
    { question: "Quels aéroports FRADES dessert-il ?", answer: "FRADES dessert Brussels Airport (Zaventem), Brussels South Charleroi Airport et Amsterdam Schiphol. Prise en charge à Gand, Bruxelles, Anvers, Bruges ou toute autre localité en Belgique." },
  ],
  de: [
    { question: "Wird mein Flug verfolgt?", answer: "Ja, wir verfolgen Ihren Flug und passen die Abholzeit bei Verspätungen automatisch an." },
    { question: "Ist Wartezeit inbegriffen?", answer: "Ja, kostenlose Wartezeit ist für Gepäckausgabe und Zoll inbegriffen." },
    { question: "Bieten Sie Transfers zu Kreuzfahrtterminals an?", answer: "Ja, wir bieten direkte Transfers zu und von Kreuzfahrtterminals und Häfen." },
    { question: "Was passiert bei Flugverspätung?", answer: "Kein Problem, wir überwachen Ihren Flug und passen die Abholzeit automatisch und ohne Aufpreis an." },
    { question: "Welche Flughäfen bedient FRADES?", answer: "FRADES bedient Brussels Airport (Zaventem), Brussels South Charleroi Airport und Amsterdam Schiphol. Abholung in Gent, Brüssel, Antwerpen, Brügge oder jedem anderen Ort in Belgien." },
  ],
};

export const PRIVATE_CHAUFFEUR_FAQS: Record<string, { question: string; answer: string }[]> = {
  nl: [
    { question: "Kan ik per uur boeken?", answer: "Ja, u kunt per uur of voor een hele dag boeken, afhankelijk van uw behoeften." },
    { question: "Kan ik meerdere bestemmingen bezoeken?", answer: "Ja, reis tussen meerdere bestemmingen zonder extra wachttijdkosten tijdens uw boeking." },
    { question: "Welke voorzieningen zijn er aan boord?", answer: "Comfortabele voertuigen met Wi-Fi en complimentair water." },
  ],
  en: [
    { question: "Can I book by the hour?", answer: "Yes, you can book by the hour or for a full day, depending on your needs." },
    { question: "Can I visit multiple destinations?", answer: "Yes, travel between multiple destinations without additional wait time charges during your booking." },
    { question: "What amenities are available?", answer: "Comfortable vehicles with on-board Wi-Fi and complimentary water." },
  ],
  fr: [
    { question: "Puis-je réserver à l'heure ?", answer: "Oui, vous pouvez réserver à l'heure ou pour une journée entière selon vos besoins." },
    { question: "Puis-je visiter plusieurs destinations ?", answer: "Oui, voyagez entre plusieurs destinations sans frais d'attente supplémentaires." },
    { question: "Quels équipements sont disponibles ?", answer: "Véhicules confortables avec Wi-Fi et eau offerte." },
  ],
  de: [
    { question: "Kann ich stundenweise buchen?", answer: "Ja, Sie können stundenweise oder für einen ganzen Tag buchen." },
    { question: "Kann ich mehrere Ziele besuchen?", answer: "Ja, reisen Sie zwischen mehreren Zielen ohne zusätzliche Wartekosten." },
    { question: "Welche Annehmlichkeiten gibt es?", answer: "Komfortable Fahrzeuge mit WLAN und kostenlosem Wasser." },
  ],
};

export const HORECA_FAQS: Record<string, { question: string; answer: string }[]> = {
  nl: [
    { question: "Biedt FRADES partnerschappen aan voor hotels en restaurants?", answer: "Ja, we bieden flexibele transportoplossingen voor gasten, personeel en bezoekers van horeca en evenementen in Gent, Brussel, Antwerpen en heel België." },
    { question: "Welke soorten evenementen ondersteunen jullie?", answer: "Van bedrijfsevenementen en bruiloften tot festivals en VIP-transport." },
    { question: "Hoe neem ik contact op voor een partnerschap?", answer: "Neem contact op via taxi@frades.be om uw transportbehoeften te bespreken." },
  ],
  en: [
    { question: "Does FRADES offer partnerships for hotels and restaurants?", answer: "Yes, we offer flexible transport solutions for guests, staff and attendees of hospitality venues and events in Ghent, Brussels, Antwerp and throughout Belgium." },
    { question: "What types of events do you support?", answer: "From corporate events and weddings to festivals and VIP transport." },
    { question: "How do I contact you for a partnership?", answer: "Contact us at taxi@frades.be to discuss your transport needs." },
  ],
  fr: [
    { question: "FRADES propose-t-il des partenariats pour hôtels et restaurants ?", answer: "Oui, nous proposons des solutions de transport flexibles pour les clients, le personnel et les participants à Gand, Bruxelles, Anvers et dans toute la Belgique." },
    { question: "Quels types d'événements soutenez-vous ?", answer: "Des événements d'entreprise et mariages aux festivals et transport VIP." },
    { question: "Comment vous contacter pour un partenariat ?", answer: "Contactez-nous à taxi@frades.be pour discuter de vos besoins." },
  ],
  de: [
    { question: "Bietet FRADES Partnerschaften für Hotels und Restaurants an?", answer: "Ja, wir bieten flexible Transportlösungen für Gäste, Personal und Teilnehmer in Gent, Brüssel, Antwerpen und ganz Belgien." },
    { question: "Welche Veranstaltungen unterstützen Sie?", answer: "Von Firmenveranstaltungen und Hochzeiten bis hin zu Festivals und VIP-Transport." },
    { question: "Wie kontaktiere ich Sie für eine Partnerschaft?", answer: "Kontaktieren Sie uns unter taxi@frades.be." },
  ],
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
    // For business landing, add intermediate "Business" crumb
    if (path.startsWith("/business/")) {
      items.push({ name: "Business", url: `${BASE_URL}/business/landing` });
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
