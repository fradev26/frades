

## Plan: Rebrand "Frades Mobility" → "Frades Chauffeurs Service"

### Scope
Global find-and-replace van "Frades Mobility" naar "Frades Chauffeurs Service" in alle bestanden, plus aanpassingen voor varianten zoals "Het Frades Mobility Team".

### Bestanden die gewijzigd worden

#### Frontend (13 bestanden)
1. **`index.html`** — title, meta author, og:title, og:site_name, twitter:title (6 voorkomens)
2. **`src/lib/structuredData.ts`** — LocalBusiness name, Organization name, hasMap URL, en alle andere vermeldingen (~10+ voorkomens)
3. **`src/components/seo/SEOHead.tsx`** — og:site_name, og:image:alt (2 voorkomens)
4. **`src/components/layout/Footer.tsx`** — alt-tekst en copyright (2 voorkomens)
5. **`src/components/layout/Header.tsx`** — alt-tekst (1 voorkomen)
6. **`src/components/business/BusinessSidebar.tsx`** — alt-tekst (1 voorkomen)
7. **`src/pages/Auth.tsx`** — footer copyright (1 voorkomen)
8. **`src/pages/ManageRide.tsx`** — bedanktekst (1 voorkomen)
9. **`src/pages/Restaurant.tsx`** — alt-teksten (2 voorkomens)
10. **`src/pages/SelfService.tsx`** — alt-teksten (2 voorkomens)
11. **`src/pages/business/BusinessLanding.tsx`** — SEOHead title (1 voorkomen)
12. **`capacitor.config.ts`** — appName
13. **`capacitor.customer.config.ts`** — appName
14. **`capacitor.driver.config.ts`** — appName → "Frades Chauffeurs Service Chauffeur"

#### i18n (8 bestanden)
15. **`src/i18n/locales/nl/seo.json`** — alle "Frades Mobility" in titles/descriptions
16. **`src/i18n/locales/en/seo.json`** — idem
17. **`src/i18n/locales/fr/seo.json`** — idem
18. **`src/i18n/locales/de/seo.json`** — idem

#### Edge Functions (4 bestanden)
19. **`supabase/functions/send-contact-form/index.ts`** — from naam
20. **`supabase/functions/send-overdue-reminders/index.ts`** — from naam, team-vermelding
21. **`supabase/functions/invite-business-rider/index.ts`** — subject, body, groet
22. **`supabase/functions/send-customer-email/index.ts`** — alle "Het Frades Mobility Team" → "Het Frades Chauffeurs Service Team"

### Aanpak
Simpele tekst-vervanging per bestand. Geen structurele wijzigingen. De merknaam "FRADES" (logo) blijft ongewijzigd — enkel de productnaam wijzigt.

