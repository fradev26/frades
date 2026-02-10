

# Dynamische SEO-vertalingen + Extra Talen voor Toeristen

## Wat verandert er?

Momenteel zijn alle SEO-titels en meta-descriptions hardcoded in het Nederlands. Dit plan maakt ze dynamisch per taal en voegt extra `hreflang`-tags toe voor rijke toeristenmarkten zodat zoekmachines de juiste taalversie tonen.

## Aanpak

### 1. Nieuwe SEO-namespace toevoegen aan i18n

Een nieuw vertaalbestand `seo.json` per taal (NL, EN, FR, DE) met per pagina een `title` en `description` sleutel:

- `seo.home.title` / `seo.home.description`
- `seo.airportTransfers.title` / `seo.airportTransfers.description`
- `seo.privateChauffeur.title` / `seo.privateChauffeur.description`
- `seo.horecaEvents.title` / `seo.horecaEvents.description`
- `seo.mobileApp.title` / `seo.mobileApp.description`
- `seo.about.title` / `seo.about.description`
- `seo.contact.title` / `seo.contact.description`
- `seo.jobs.title` / `seo.jobs.description`
- `seo.terms.title` / `seo.terms.description`
- `seo.privacy.title` / `seo.privacy.description`
- `seo.cookies.title` / `seo.cookies.description`
- `seo.chauffeur.title` / `seo.chauffeur.description`

### 2. Alle pagina's aanpassen

Elke pagina die `SEOHead` gebruikt, wordt aangepast om `t('seo:pagina.title')` en `t('seo:pagina.description')` door te geven in plaats van hardcoded strings.

**Betrokken pagina's (11):**
- `Index.tsx`, `About.tsx`, `Contact.tsx`, `Jobs.tsx`, `Terms.tsx`, `Privacy.tsx`, `Cookies.tsx`, `Chauffeur.tsx`
- `services/AirportTransfers.tsx`, `services/PrivateChauffeur.tsx`, `services/HorecaEvents.tsx`, `services/MobileApp.tsx`

### 3. Extra hreflang-tags voor toeristenmarkten

In `SEOHead.tsx` worden extra `hreflang`-tags toegevoegd voor talen van landen met veel welvarende toeristen die naar Belgie reizen. Dit helpt Google de site te tonen aan internationale zoekers, zelfs als de content niet vertaald is (de browser/Google Translate doet de rest):

- `ja` (Japans)
- `zh` (Chinees)
- `ar` (Arabisch)
- `ko` (Koreaans)
- `pt` (Portugees)
- `es` (Spaans)
- `it` (Italiaans)
- `ru` (Russisch)

Deze verwijzen allemaal naar de Engelse versie (`?lang=en`) als fallback.

### 4. i18n-configuratie bijwerken

De `seo` namespace toevoegen aan de i18n-configuratie in `src/i18n/index.ts`.

---

## Technische Details

### Nieuwe bestanden (4)
- `src/i18n/locales/nl/seo.json`
- `src/i18n/locales/en/seo.json`
- `src/i18n/locales/fr/seo.json`
- `src/i18n/locales/de/seo.json`

### Aangepaste bestanden (14)
- `src/i18n/index.ts` - seo namespace toevoegen
- `src/components/seo/SEOHead.tsx` - extra hreflang tags
- 12 paginabestanden - hardcoded strings vervangen door `t()` calls

### Voorbeeld vertaling (EN)
```json
{
  "home": {
    "title": "FRADES — Your ride, done right",
    "description": "Luxury chauffeur service in Belgium. Airport transfers, events and business transport. Book online or via WhatsApp."
  },
  "airportTransfers": {
    "title": "Airport & Port Transfers — FRADES",
    "description": "Stress-free transport to and from airports and cruise terminals. Including flight tracking, waiting time and baggage service."
  }
}
```

### Voorbeeld hreflang output
```html
<!-- Bestaande talen -->
<link rel="alternate" hreflang="nl" href="https://frades.lovable.app/?lang=nl" />
<link rel="alternate" hreflang="en" href="https://frades.lovable.app/?lang=en" />
<link rel="alternate" hreflang="fr" href="https://frades.lovable.app/?lang=fr" />
<link rel="alternate" hreflang="de" href="https://frades.lovable.app/?lang=de" />

<!-- Toeristenmarkten (fallback naar EN) -->
<link rel="alternate" hreflang="ja" href="https://frades.lovable.app/?lang=en" />
<link rel="alternate" hreflang="zh" href="https://frades.lovable.app/?lang=en" />
<link rel="alternate" hreflang="ar" href="https://frades.lovable.app/?lang=en" />
<!-- etc. -->
```

