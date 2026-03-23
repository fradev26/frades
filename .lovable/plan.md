

## Plan: SEO-optimalisatie voor high-volume keywords

### Strategie

De huidige site is geoptimaliseerd als "chauffeursservice" maar mist de keywords waarop mensen daadwerkelijk zoeken: **"taxi gent"**, **"luchthavenvervoer zaventem"**, **"taxi charleroi airport"**. Dit plan voegt SEO-geoptimaliseerde landingspagina's toe en past de homepage aan.

### Fase 1: Homepage optimaliseren

**`src/pages/Index.tsx`** — H1 en hero text aanpassen:
- H1: "Taxi Gent & Luchthavenvervoer — Betrouwbaar 24/7"
- Description: "Taxi in Gent nodig? Boek online uw luchthavenvervoer naar Zaventem, Charleroi of Schiphol. Professionele chauffeurs, vaste prijzen."

**`src/i18n/locales/nl/home.json`** + `en/`, `fr/`, `de/`:
- `heroTitle`: "Taxi in Gent nodig?"
- `heroTitleHighlight`: "Boek direct."
- `heroDescription`: inclusief keywords "luchthavenvervoer", "taxi reserveren", "taxi prijs"

**`src/i18n/locales/nl/seo.json`** + andere talen:
- `home.title`: "Taxi Gent | Luchthavenvervoer Zaventem & Charleroi — Frades"
- `home.description`: geoptimaliseerd op "taxi gent", "luchthavenvervoer zaventem", "taxi reserveren"

### Fase 2: Nieuwe landingspagina's (4 stuks)

Elke pagina krijgt: SEO-geoptimaliseerde H1, uitgebreide content (400+ woorden), FAQ sectie, prijsindicatie, CTA naar booking, structured data, en cross-links via OtherServicesSection.

#### 2.1 `/taxi-gent` — Taxi Gent
- Keywords: taxi gent, taxi in gent, taxi gent centrum, goedkope taxi gent, taxi gent prijs
- H1: "Taxi in Gent — Betrouwbaar vervoer door heel Gent"
- Content: populaire routes (Gent-Sint-Pieters, UZ Gent, Gentbrugge, etc.), prijsindicaties, USPs
- FAQ: "Hoeveel kost een taxi in Gent?", "Hoe boek ik een taxi in Gent?", etc.

#### 2.2 `/luchthavenvervoer-zaventem` — Luchthavenvervoer Zaventem
- Keywords: luchthavenvervoer zaventem, taxi luchthaven, luchthaven taxi, taxi brussels airport
- H1: "Luchthavenvervoer Zaventem vanuit Gent & heel Vlaanderen"
- Content: vaste prijs Gent-Zaventem, flight tracking, gratis wachttijd, vergelijking met trein/bus
- FAQ: "Hoeveel kost luchthavenvervoer naar Zaventem?", "Hoe laat moet ik vertrekken?", etc.

#### 2.3 `/taxi-charleroi-airport` — Taxi Charleroi Airport
- Keywords: taxi charleroi airport, gent charleroi, luchthavenvervoer charleroi
- H1: "Taxi naar Charleroi Airport vanuit Gent"
- Content: vaste prijs, vergelijking met Flibco, route-info, bagageservice
- FAQ: "Wat kost een taxi Gent-Charleroi Airport?", "Is er een shuttle alternatief?", etc.

#### 2.4 `/taxi-reserveren` — Taxi Reserveren / Prijs
- Keywords: taxi reserveren, taxi prijs berekenen, taxi gent prijs
- H1: "Taxi reserveren — Bereken direct uw prijs"
- Content: stapsgewijze uitleg, prijsfactoren, embedded BookingWizard component
- Fungeert als conversiepagina met directe booking

### Fase 3: Technische SEO

**Nieuwe bestanden per landingspagina:**
- `src/pages/TaxiGent.tsx`
- `src/pages/LuchthavenvervoerZaventem.tsx`
- `src/pages/TaxiCharleroiAirport.tsx`
- `src/pages/TaxiReserveren.tsx`

**`src/App.tsx`** — Routes toevoegen:
- `/taxi-gent`, `/luchthavenvervoer-zaventem`, `/taxi-charleroi-airport`, `/taxi-reserveren`

**`public/sitemap.xml`** — 4 nieuwe URL's toevoegen met priority 0.9

**`src/lib/structuredData.ts`** — Nieuwe schema functies:
- `getTaxiServiceSchema()` — TaxiService type voor route-pagina's
- FAQ schema per pagina

**`src/i18n/locales/*/seo.json`** — Title/description per nieuwe pagina

**`src/components/layout/Footer.tsx`** — Links toevoegen naar nieuwe pagina's:
- "Taxi Gent" en "Luchthavenvervoer Zaventem" als directe footer-links

**`src/components/seo/OtherServicesSection.tsx`** — Uitbreiden met route-pagina's

**`index.html`** — Noscript blok uitbreiden met links naar nieuwe pagina's

### Fase 4: Bestaande servicepagina's versterken

**`src/pages/services/AirportTransfers.tsx`**:
- H1 aanpassen naar "Luchthavenvervoer vanuit Gent — Zaventem, Charleroi & Schiphol"
- Interne links naar `/luchthavenvervoer-zaventem` en `/taxi-charleroi-airport`

### Bestanden

1. `src/pages/TaxiGent.tsx` — nieuw
2. `src/pages/LuchthavenvervoerZaventem.tsx` — nieuw
3. `src/pages/TaxiCharleroiAirport.tsx` — nieuw
4. `src/pages/TaxiReserveren.tsx` — nieuw
5. `src/App.tsx` — 4 routes toevoegen
6. `public/sitemap.xml` — 4 URL's toevoegen
7. `src/lib/structuredData.ts` — TaxiService schema
8. `src/i18n/locales/nl/seo.json` + `en/`, `fr/`, `de/` — titles per pagina
9. `src/i18n/locales/nl/home.json` + `en/`, `fr/`, `de/` — hero text
10. `src/components/layout/Footer.tsx` — links
11. `src/components/seo/OtherServicesSection.tsx` — uitbreiden
12. `index.html` — noscript links
13. `src/pages/services/AirportTransfers.tsx` — H1 + interne links

### Verwacht resultaat
- Ranken op **"taxi gent"** (4.2K maandelijkse zoekopdrachten)
- Ranken op **"luchthavenvervoer zaventem"** (900 zoekopdrachten)
- Ranken op **"taxi charleroi airport"** (long-tail, lage KD)
- Conversiepagina `/taxi-reserveren` vangt bottom-of-funnel traffic

