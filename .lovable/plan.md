

# SEO Verbetering Plan

## Overzicht
De SEO van de FRADES website wordt volledig geoptimaliseerd met unieke metadata per pagina, gestructureerde data, meertalige ondersteuning en technische SEO-verbeteringen.

## Wat wordt er gedaan

### 1. SEO Helper Component
Een herbruikbaar `SEOHead` component dat per pagina unieke titels, beschrijvingen, canonical URLs, hreflang tags en Open Graph metadata injecteert via `document.head`.

### 2. Unieke titels en meta descriptions per pagina
Elke publieke pagina krijgt een eigen titel en beschrijving:

| Pagina | Titel | Beschrijving |
|--------|-------|-------------|
| Home | FRADES - Your ride, done right | Luxueus chauffeursvervoer in Belgie... |
| Airport Transfers | Luchthaven Transfers - FRADES | Stressvrij vervoer van/naar luchthavens... |
| Private Chauffeur | Prive Chauffeur - FRADES | Professioneel chauffeursvervoer... |
| Horeca & Events | Horeca & Evenementen - FRADES | Chauffeurservice voor events... |
| Mobile App | Mobiele App - FRADES | Boek uw chauffeur online... |
| Over Ons | Over FRADES | Ontdek het verhaal achter FRADES... |
| Jobs | Werken bij FRADES | Word chauffeur bij FRADES... |
| Contact | Contact - FRADES | Neem contact op met FRADES... |
| Algemene Voorwaarden | Algemene Voorwaarden - FRADES | ... |
| Privacy | Privacybeleid - FRADES | ... |
| Cookies | Cookiebeleid - FRADES | ... |

### 3. JSON-LD Structured Data
- **LocalBusiness schema** op de homepagina met bedrijfsnaam, adres (Gent, Belgie), telefoon, openingstijden en beoordeling
- **Service schema** op servicepagina's (Airport Transfers, Private Chauffeur, Horeca & Events)

### 4. Hreflang Tags
Automatische hreflang tags per pagina voor NL, EN, FR en DE plus een `x-default` tag die naar NL verwijst.

### 5. Canonical Tags
Elke pagina krijgt een canonical URL op basis van `https://frades.lovable.app`.

### 6. Sitemap.xml
Een statisch `sitemap.xml` bestand in de `public/` map met alle publieke pagina's.

### 7. index.html Verbeteringen
- Taal instellen op `nl` (standaardtaal)
- Standaard OG image vervangen door FRADES branding (gebruik bestaand logo als fallback)
- Twitter site tag aanpassen van `@Lovable` naar FRADES
- Betere standaard meta description

### 8. robots.txt Update
Toevoegen van een verwijzing naar de sitemap.

---

## Technische details

### Nieuw bestand: `src/components/seo/SEOHead.tsx`
React component dat via `useEffect` de volgende tags beheert in `document.head`:
- `<title>`
- `<meta name="description">`
- `<link rel="canonical">`
- `<meta property="og:title/description/url/image">`
- `<link rel="alternate" hreflang="...">`
- `<script type="application/ld+json">` voor structured data

Props: `title`, `description`, `path`, `structuredData` (optioneel JSON-LD object).

### Nieuw bestand: `src/lib/structuredData.ts`
Helperfuncties voor JSON-LD:
- `getLocalBusinessSchema()` - bedrijfsgegevens FRADES
- `getServiceSchema(name, description)` - per service

### Nieuw bestand: `public/sitemap.xml`
Statische sitemap met alle publieke routes.

### Aangepaste bestanden
- `index.html` - lang="nl", betere defaults, OG image
- `public/robots.txt` - sitemap referentie
- Alle publieke pagina's (Index, About, Contact, Jobs, Terms, Privacy, Cookies, AirportTransfers, PrivateChauffeur, HorecaEvents, MobileApp) - `<SEOHead>` component toevoegen

