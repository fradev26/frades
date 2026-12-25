/** Bedrijfsadres. Staat ook in supabase/functions/send-customer-email en index.html (geen gedeelde import mogelijk). */
export const COMPANY_ADDRESS = {
  street: "Kapelstraat 38",
  postalCode: "8880",
  city: "Sint-Eloois-Winkel",
  region: "West-Vlaanderen",
  // Officiële adrespositie (Vlaams adressenregister)
  latitude: 50.87062,
  longitude: 3.17597,
};

export const COMPANY_ADDRESS_LINE = `${COMPANY_ADDRESS.street}, ${COMPANY_ADDRESS.postalCode} ${COMPANY_ADDRESS.city}`;
