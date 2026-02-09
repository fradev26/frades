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
