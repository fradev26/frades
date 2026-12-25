/** Bedrijfsadres. Staat ook in supabase/functions/send-customer-email en index.html (geen gedeelde import mogelijk). */
export const COMPANY_ADDRESS = {
  street: "Kapelstraat 38",
  postalCode: "8880",
  city: "Sint-Eloois-Winkel",
  region: "West-Vlaanderen",
  // Coördinaten van de dorpskern
  latitude: 50.875,
  longitude: 3.18,
};

export const COMPANY_ADDRESS_LINE = `${COMPANY_ADDRESS.street}, ${COMPANY_ADDRESS.postalCode} ${COMPANY_ADDRESS.city}`;
