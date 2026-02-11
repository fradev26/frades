export const getLocalBusinessSchema = () => ({
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "@id": "https://frades.be",
  name: "FRADES",
  description: "Professionele chauffeursservice in België. Luxueus vervoer voor luchthavens, evenementen en zakelijk gebruik.",
  url: "https://frades.be",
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
    url: "https://frades.be",
  },
  areaServed: {
    "@type": "Country",
    name: "Belgium",
  },
  serviceType: "Chauffeur Service",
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
    "/services/airport-transfers": "Luchthaven Transfers",
    "/services/private-chauffeur": "Privé Chauffeur",
    "/services/horeca-events": "Horeca & Evenementen",
    "/services/mobile-app": "Mobiele App",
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
    "/services/airport-transfers": "Airport Transfers",
    "/services/private-chauffeur": "Private Chauffeur",
    "/services/horeca-events": "Hospitality & Events",
    "/services/mobile-app": "Mobile App",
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
    "/services/airport-transfers": "Transferts Aéroport",
    "/services/private-chauffeur": "Chauffeur Privé",
    "/services/horeca-events": "Hôtellerie & Événements",
    "/services/mobile-app": "Application Mobile",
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
    "/services/airport-transfers": "Flughafentransfers",
    "/services/private-chauffeur": "Privatchauffeur",
    "/services/horeca-events": "Gastronomie & Events",
    "/services/mobile-app": "Mobile App",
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
    { question: "Wat is FRADES?", answer: "FRADES is een professionele chauffeursservice in België gespecialiseerd in luxueus vervoer voor luchthavens, evenementen en zakelijk gebruik." },
    { question: "Is FRADES 24/7 beschikbaar?", answer: "Ja, onze services zijn beschikbaar dag en nacht, inclusief vroege en late ritten." },
    { question: "Zijn de chauffeurs professioneel?", answer: "Al onze chauffeurs zijn gescreend, ervaren en gericht op comfort, discretie en betrouwbaarheid." },
    { question: "Waar opereert FRADES?", answer: "FRADES opereert in heel België met als thuisbasis Oost-Vlaanderen." },
  ],
  en: [
    { question: "What is FRADES?", answer: "FRADES is a professional chauffeur service in Belgium specializing in luxury transport for airports, events and business use." },
    { question: "Is FRADES available 24/7?", answer: "Yes, our services are available day and night, including early morning and late-night rides." },
    { question: "Are the chauffeurs professional?", answer: "All our chauffeurs are screened, experienced and focused on comfort, discretion and reliability." },
    { question: "Where does FRADES operate?", answer: "FRADES operates throughout Belgium with its home base in East Flanders." },
  ],
  fr: [
    { question: "Qu'est-ce que FRADES ?", answer: "FRADES est un service de chauffeur professionnel en Belgique spécialisé dans le transport de luxe pour les aéroports, événements et usage professionnel." },
    { question: "FRADES est-il disponible 24h/24 ?", answer: "Oui, nos services sont disponibles jour et nuit, y compris les trajets tôt le matin et tard le soir." },
    { question: "Les chauffeurs sont-ils professionnels ?", answer: "Tous nos chauffeurs sont vérifiés, expérimentés et axés sur le confort, la discrétion et la fiabilité." },
    { question: "Où FRADES opère-t-il ?", answer: "FRADES opère dans toute la Belgique avec sa base en Flandre orientale." },
  ],
  de: [
    { question: "Was ist FRADES?", answer: "FRADES ist ein professioneller Chauffeurservice in Belgien, spezialisiert auf Luxustransport für Flughäfen, Veranstaltungen und Geschäftsreisen." },
    { question: "Ist FRADES rund um die Uhr verfügbar?", answer: "Ja, unser Service ist Tag und Nacht verfügbar, einschließlich früher und später Fahrten." },
    { question: "Sind die Chauffeure professionell?", answer: "Alle unsere Chauffeure sind überprüft, erfahren und auf Komfort, Diskretion und Zuverlässigkeit ausgerichtet." },
    { question: "Wo ist FRADES tätig?", answer: "FRADES ist in ganz Belgien tätig mit Sitz in Ostflandern." },
  ],
};

export const AIRPORT_FAQS: Record<string, { question: string; answer: string }[]> = {
  nl: [
    { question: "Wordt mijn vlucht getrackt?", answer: "Ja, we volgen uw vlucht en passen de ophaaltijd automatisch aan bij vertragingen." },
    { question: "Is er wachttijd inbegrepen?", answer: "Ja, gratis wachttijd is inbegrepen voor bagageband en douane." },
    { question: "Kan ik ook naar cruiseterminals?", answer: "Ja, we bieden ook directe transfers van en naar cruiseterminals en havens." },
    { question: "Wat als mijn vlucht vertraging heeft?", answer: "Geen zorgen, we monitoren uw vlucht en passen de ophaaltijd automatisch aan zonder extra kosten." },
  ],
  en: [
    { question: "Is my flight tracked?", answer: "Yes, we track your flight and automatically adjust pickup time for delays." },
    { question: "Is waiting time included?", answer: "Yes, free waiting time is included for baggage claim and customs." },
    { question: "Can I book transfers to cruise terminals?", answer: "Yes, we offer direct transfers to and from cruise terminals and ports." },
    { question: "What if my flight is delayed?", answer: "No worries, we monitor your flight and adjust pickup time automatically at no extra cost." },
  ],
  fr: [
    { question: "Mon vol est-il suivi ?", answer: "Oui, nous suivons votre vol et ajustons automatiquement l'heure de prise en charge en cas de retard." },
    { question: "Le temps d'attente est-il inclus ?", answer: "Oui, un temps d'attente gratuit est inclus pour la récupération des bagages et les douanes." },
    { question: "Proposez-vous des transferts vers les terminaux de croisière ?", answer: "Oui, nous proposons des transferts directs vers et depuis les terminaux de croisière et les ports." },
    { question: "Que se passe-t-il si mon vol est retardé ?", answer: "Pas de souci, nous surveillons votre vol et ajustons l'heure automatiquement sans frais supplémentaires." },
  ],
  de: [
    { question: "Wird mein Flug verfolgt?", answer: "Ja, wir verfolgen Ihren Flug und passen die Abholzeit bei Verspätungen automatisch an." },
    { question: "Ist Wartezeit inbegriffen?", answer: "Ja, kostenlose Wartezeit ist für Gepäckausgabe und Zoll inbegriffen." },
    { question: "Bieten Sie Transfers zu Kreuzfahrtterminals an?", answer: "Ja, wir bieten direkte Transfers zu und von Kreuzfahrtterminals und Häfen." },
    { question: "Was passiert bei Flugverspätung?", answer: "Kein Problem, wir überwachen Ihren Flug und passen die Abholzeit automatisch und ohne Aufpreis an." },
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
    { question: "Biedt FRADES partnerschappen aan voor hotels en restaurants?", answer: "Ja, we bieden flexibele transportoplossingen voor gasten, personeel en bezoekers van horeca en evenementen." },
    { question: "Welke soorten evenementen ondersteunen jullie?", answer: "Van bedrijfsevenementen en bruiloften tot festivals en VIP-transport." },
    { question: "Hoe neem ik contact op voor een partnerschap?", answer: "Neem contact op via events@frades.nl om uw transportbehoeften te bespreken." },
  ],
  en: [
    { question: "Does FRADES offer partnerships for hotels and restaurants?", answer: "Yes, we offer flexible transport solutions for guests, staff and attendees of hospitality venues and events." },
    { question: "What types of events do you support?", answer: "From corporate events and weddings to festivals and VIP transport." },
    { question: "How do I contact you for a partnership?", answer: "Contact us at events@frades.nl to discuss your transport needs." },
  ],
  fr: [
    { question: "FRADES propose-t-il des partenariats pour hôtels et restaurants ?", answer: "Oui, nous proposons des solutions de transport flexibles pour les clients, le personnel et les participants." },
    { question: "Quels types d'événements soutenez-vous ?", answer: "Des événements d'entreprise et mariages aux festivals et transport VIP." },
    { question: "Comment vous contacter pour un partenariat ?", answer: "Contactez-nous à events@frades.nl pour discuter de vos besoins." },
  ],
  de: [
    { question: "Bietet FRADES Partnerschaften für Hotels und Restaurants an?", answer: "Ja, wir bieten flexible Transportlösungen für Gäste, Personal und Teilnehmer." },
    { question: "Welche Veranstaltungen unterstützen Sie?", answer: "Von Firmenveranstaltungen und Hochzeiten bis hin zu Festivals und VIP-Transport." },
    { question: "Wie kontaktiere ich Sie für eine Partnerschaft?", answer: "Kontaktieren Sie uns unter events@frades.nl." },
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
