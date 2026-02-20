
# Zakelijke Landingspagina voor FRADES

## Overzicht
Een publieke landingspagina op `/business/landing` waar niet-ingelogde bezoekers het zakelijke aanbod van FRADES ontdekken. De pagina toont een visuele preview van het dashboard, de belangrijkste voordelen, en een duidelijke call-to-action om een zakelijk account aan te maken.

## Wat wordt gebouwd

### 1. Nieuwe pagina: `/business/landing`
Een publieke (niet-beschermde) route die de volgende secties bevat:

- **Hero sectie**: Krachtige headline ("Uw zakelijk vervoer, vereenvoudigd"), subtekst met kernvoordelen, en twee CTA-knoppen: "Zakelijk account aanmaken" (naar `/auth`) en "Neem contact op" (naar `/contact`).

- **Dashboard preview**: Een visuele mockup van het echte BusinessDashboard met dummy-data (KPI-kaarten, quick actions, recente ritten). Dit wordt getoond als een decoratief element met een lichte overlay/blur om het "achter glas" effect te geven, zodat bezoekers zien wat ze krijgen na registratie.

- **Voordelen grid**: 4-6 kaarten met iconen die de zakelijke USP's benadrukken:
  - Vaste tarieven, geen surge pricing
  - Maandelijkse of wekelijkse facturatie met BTW
  - 24/7 persoonlijke support
  - Online boeken in 30 seconden
  - Volledige ritgeschiedenis en overzichten
  - Facturen als PDF downloadbaar

- **Hoe het werkt**: 3-stappen uitleg (Account aanmaken, Rit boeken, Factuur ontvangen)

- **Afsluitende CTA**: Herhaling van de registratie-knop

### 2. Route-configuratie
- Nieuwe publieke route `/business/landing` in `App.tsx` (binnen de `isCustomerApp()` blok, maar NIET beschermd)
- Redirect-logica: als een ingelogde zakelijke gebruiker `/business/landing` bezoekt, wordt die doorgestuurd naar `/business`

### 3. Navigatie-integratie
- Link naar de landingspagina toevoegen in de Header onder services of als apart menu-item "Zakelijk" voor niet-ingelogde gebruikers
- De bestaande Footer kan ook een link krijgen

### 4. Meertaligheid
- Nieuwe vertaalkeys in alle 4 talen (NL, EN, FR, DE) onder een `landing` namespace in `business.json`

## Technische Details

### Nieuwe bestanden

| Bestand | Beschrijving |
|---|---|
| `src/pages/business/BusinessLanding.tsx` | De volledige landingspagina met hero, dashboard preview, voordelen en CTA's |

### Gewijzigde bestanden

| Bestand | Wijziging |
|---|---|
| `src/App.tsx` | Nieuwe publieke route `/business/landing` toevoegen |
| `src/components/layout/Header.tsx` | "Zakelijk" link toevoegen voor niet-ingelogde gebruikers |
| `src/i18n/locales/nl/business.json` | Nieuwe `landing` vertaalkeys |
| `src/i18n/locales/en/business.json` | Engelse vertalingen |
| `src/i18n/locales/fr/business.json` | Franse vertalingen |
| `src/i18n/locales/de/business.json` | Duitse vertalingen |

### Dashboard Preview Component
De preview wordt gebouwd als een statisch/decoratief component (geen echte data-fetches) met:
- Fake KPI-kaarten (12 ritten, EUR 1.840, facturatiestatus)
- Fake quick action kaarten (Boekingen, Facturatie, Support)
- Fake recente ritten lijst (3 dummy entries)
- Een `pointer-events-none` overlay zodat niets klikbaar is
- Subtiele gradient-fade aan de onderkant

### Geen database-wijzigingen nodig
Alles is frontend-only; er zijn geen nieuwe tabellen of migraties vereist.
