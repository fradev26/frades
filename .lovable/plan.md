

## Plan: Ahrefs Site Audit Issues Oplossen (Health Score 70 → 90+)

### Analyse van de 459 issues

De Ahrefs crawl toont dat het overgrote deel van de problemen (65 van 73 gecrawlde URLs) veroorzaakt wordt door de **taalvarianten met `?lang=` queryparameters**. Ahrefs crawlt elke hreflang URL als aparte pagina, maar als SPA (Single Page Application) retourneert de server altijd dezelfde lege HTML-shell. Hierdoor ziet Ahrefs:

- **65x Duplicate pages without canonical** — `?lang=nl`, `?lang=en`, etc. worden als aparte pagina's gezien zonder canonical naar de basis-URL
- **65x Missing reciprocal hreflang** — de `?lang=xx` pagina's hebben geen return-hreflang in de initiële HTML
- **65x H1 tag missing or empty** — server-side HTML bevat geen H1
- **65x Low word count** — server-side HTML is leeg (SPA)
- **65x Page has no outgoing links** — zelfde reden
- **12x Orphan pages** — pagina's zonder interne links ernaartoe
- **1x Robots.txt not accessible** — waarschijnlijk een pad-/redirect-issue
- **1x 4XX page** — een broken link ergens

### Oplossingsplan

#### 1. Canonical tags fix in `SEOHead.tsx`
Het kernprobleem: wanneer een `?lang=xx` variant wordt bezocht, moet de canonical tag wijzen naar de **basis-URL zonder queryparameter**. De huidige code zet `canonicalUrl = BASE_URL + path` maar negeert de querystring — dit is correct in de code, maar de initiële HTML in `index.html` mist een canonical link.

- **`index.html`**: Voeg een `<link rel="canonical" href="https://frades.be/" />` toe als fallback
- **`SEOHead.tsx`**: Canonical logic is al correct (baseURL + path zonder query), geen wijziging nodig

#### 2. Hreflang reciprocal fix in `index.html`
Ahrefs crawlt de hreflang URLs uit de sitemap (`?lang=nl`, `?lang=en`, etc.) maar vindt geen return-tags in de initiële HTML. Oplossing:

- **`index.html`**: Voeg statische hreflang tags toe voor de homepage (de SEOHead.tsx overschrijft ze dynamisch voor JS-enabled crawlers, maar non-JS crawlers zien dan tenminste de basis-tags)

#### 3. Pre-rendered content in `index.html` voor crawlers
Voeg meer statische content toe aan `index.html` zodat crawlers die geen JS uitvoeren een basis H1, beschrijving en outgoing links zien:

- **`index.html`**: Voeg een `<noscript>` blok toe met:
  - H1 heading
  - Basisbeschrijving van de diensten
  - Links naar de belangrijkste pagina's (services, about, contact, FAQ)
  - Dit lost op: H1 missing, low word count, no outgoing links

#### 4. Orphan pages fixen
De 12 orphan pages zijn waarschijnlijk pagina's die wel in de sitemap staan maar geen interne links krijgen vanuit andere pagina's. Controleer en voeg interne links toe:

- **`src/components/layout/Footer.tsx`**: Controleer of `/faq` en `/business/landing` als links aanwezig zijn
- **Service-pagina's**: Voeg cross-links toe tussen de service-pagina's (airport → chauffeur, etc.)
- **`src/pages/services/AirportTransfers.tsx`**, **`PrivateChauffeur.tsx`**, **`HorecaEvents.tsx`**: Voeg een "Andere diensten" sectie toe met links naar de andere service-pagina's

#### 5. Robots.txt fix
Het robots.txt bestand staat in `/public/robots.txt` wat correct is voor Vite. Maar Ahrefs meldt dat het niet toegankelijk is. Check:

- Verifieer dat de sitemap-URL correct is: `https://frades.be/sitemap.xml`
- Voeg een extra `Sitemap` directive toe als fallback

#### 6. 4XX pagina oplossen
De ene 4XX error is waarschijnlijk een broken internal link. Geen codewijziging nodig totdat we weten welke URL het betreft — dit vereist de volledige Ahrefs rapportage.

### Bestanden die gewijzigd worden

1. **`index.html`** — canonical link, statische hreflang tags, noscript content blok
2. **`src/components/layout/Footer.tsx`** — FAQ link toevoegen als die ontbreekt
3. **`src/pages/services/AirportTransfers.tsx`** — cross-links naar andere services
4. **`src/pages/services/PrivateChauffeur.tsx`** — cross-links naar andere services
5. **`src/pages/services/HorecaEvents.tsx`** — cross-links naar andere services
6. **`src/pages/services/MobileApp.tsx`** — cross-links naar andere services
7. **`public/robots.txt`** — eventuele correcties

### Impact
- **Duplicate pages (65)** → opgelost door canonical in initiële HTML
- **Missing reciprocal hreflang (65)** → opgelost door statische hreflang tags in index.html
- **H1 missing (65)** → opgelost door noscript content
- **Low word count (65)** → opgelost door noscript content
- **No outgoing links (65)** → opgelost door noscript content
- **Orphan pages (12)** → opgelost door cross-links
- Verwachte Health Score: **90+**

