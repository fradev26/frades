

## Plan: Regionale SEO & AEO optimalisatie

### Analyse huidige situatie
De huidige setup is goed qua basis (LocalBusiness, Organization, FAQ schema's, hreflang), maar **te generiek op regionaal vlak**:
- `areaServed` is overal enkel `"Belgium"` — geen steden of regio's
- Geen `GeoCircle` of `ServiceArea` schema's voor specifieke werkgebieden
- Geen stadsnamen in meta descriptions of structured data
- Geen Google Business Profile link in `sameAs`
- Service schema's missen regionale context

### Wijzigingen

#### 1. `src/lib/structuredData.ts` — Regionale verrijking

**LocalBusiness schema uitbreiden:**
- `areaServed` wijzigen van één `Country` naar een array met specifieke steden en regio's:
  - Gent, Brussel, Antwerpen, Brugge, Kortrijk, Leuven, Hasselt, Knokke-Heist, Oostende
  - Oost-Vlaanderen, West-Vlaanderen, Vlaams-Brabant, Brussel Hoofdstedelijk Gewest
- `GeoCircle` toevoegen (straal ~100km rond Zwijnaarde) als servicegebied
- `sameAs` uitbreiden met Google Business Profile URL (indien beschikbaar)
- `hasMap` toevoegen met Google Maps link

**Organization schema uitbreiden:**
- `areaServed` naar dezelfde steden-array
- `slogan` toevoegen

**Service schema's regionaliseren:**
- `getServiceSchema()` uitbreiden met `areaServed` als array van steden i.p.v. enkel "Belgium"
- Per service specifieke regio's benoemen (bv. Airport Transfers → Brussels Airport, Charleroi, Schiphol)

**Nieuw: `getServiceAreaSchema()`**
- Genereer een `Service` schema met `serviceArea` per stad/regio
- Bevat populaire routes (Gent→Brussels Airport, Antwerpen→Zaventem, etc.)

#### 2. SEO meta descriptions regionaliseren

**`src/i18n/locales/nl/seo.json`** — Stadsnamen toevoegen in descriptions:
- Home: "...in Gent en heel België" i.p.v. alleen "in België"
- Airport: "...vanuit Gent, Brussel, Antwerpen naar Brussels Airport, Charleroi & Schiphol"
- Private Chauffeur: "...in Oost-Vlaanderen en heel België"

**Idem voor `en/seo.json`, `fr/seo.json`, `de/seo.json`**

#### 3. `index.html` — Geo meta tags verbeteren
- `geo.region` uitbreiden of aanvullen met extra regio-tags
- Content-language meta tag toevoegen

#### 4. FAQ's regionaal verrijken in `structuredData.ts`
- Toevoegen van regionale vragen zoals:
  - "Hoeveel kost een chauffeur van Gent naar Brussels Airport?"
  - "Rijdt FRADES ook in Antwerpen?"
  - "Kan ik een chauffeur boeken in Brugge?"

### Bestanden
- `src/lib/structuredData.ts` — schema's uitbreiden met regionale data
- `src/i18n/locales/nl/seo.json` — regionale meta descriptions
- `src/i18n/locales/en/seo.json` — idem
- `src/i18n/locales/fr/seo.json` — idem  
- `src/i18n/locales/de/seo.json` — idem
- `index.html` — geo meta tags verbeteren

