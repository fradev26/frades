

## Plan: Content uitbreiden naar optimale woordaantallen

### Huidige situatie vs. doel

| Pagina | Huidig (geschat) | Doel |
|--------|------------------|------|
| Homepage (`Index.tsx`) | ~150 woorden | 500-800 |
| `/taxi-gent` | ~350 woorden | 800-1.500 |
| `/luchthavenvervoer-zaventem` | ~300 woorden | 800-1.500 |
| `/taxi-charleroi-airport` | ~350 woorden | 800-1.500 |
| `/taxi-reserveren` | ~300 woorden | 300-700 (OK) |

De conversiepagina `/taxi-reserveren` zit al in de goede range. De andere pagina's hebben **2-4x meer content** nodig.

### Aanpak

Alle content zit in i18n bestanden (`landing.json` en `home.json`). De pagina-componenten hoeven nauwelijks te veranderen — de content wordt uitgebreid door:
1. Meer tekst in bestaande secties
2. Nieuwe secties toevoegen aan de pagina's

---

### 1. Homepage — van ~150 naar 500-800 woorden

**`src/pages/Index.tsx`** — Nieuwe sectie toevoegen tussen Trust Badge en Services:
- **"Taxi & Luchthavenvervoer in Gent"** blok met 2-3 alinea's (~250 woorden)
  - Keywords: taxi gent, luchthavenvervoer, taxi reserveren, taxi prijs, vaste prijzen
  - Inhoud: waarom Frades, populaire routes, hoe boeken

**`src/i18n/locales/*/home.json`** — Nieuwe keys:
- `contentTitle`, `contentP1`, `contentP2`, `contentP3`

### 2. `/taxi-gent` — van ~350 naar 1.000+ woorden

**`src/i18n/locales/*/landing.json`** (`taxiGent` object):
- `whyP1`-`whyP3` uitbreiden (langere alinea's)
- **Nieuwe keys** toevoegen: `serviceTitle`, `serviceP1`, `serviceP2` (over buurt-specifieke routes: Ledeberg, Wondelgem, Mariakerke, Drongen, etc.)
- `neighborhoodsTitle` + `neighborhoods` array (wijken die bediend worden)
- FAQs uitbreiden: van 5 naar 8 vragen (extra: "Taxi Gent naar station?", "Taxi Gent prijs per km?", "Kinderzitje beschikbaar?")

**`src/pages/TaxiGent.tsx`**:
- Nieuwe sectie "Bediende wijken" met grid van wijknamen
- Nieuwe sectie "Taxi service in Gent" met extra content

### 3. `/luchthavenvervoer-zaventem` — van ~300 naar 1.000+ woorden

**`src/i18n/locales/*/landing.json`** (`zaventem` object):
- Nieuwe keys: `contentTitle`, `contentP1`, `contentP2`, `contentP3` (vergelijking met trein, parkeerkosten, reistijden)
- `tipsTitle`, `tips` array (praktische tips: hoeveel uur vooraf, parkeren vs. taxi, terminalkeuze)
- FAQs uitbreiden: van 5 naar 8 vragen

**`src/pages/LuchthavenvervoerZaventem.tsx`**:
- Nieuwe content sectie na "Why choose us"
- Nieuwe "Tips" sectie

### 4. `/taxi-charleroi-airport` — van ~350 naar 1.000+ woorden

**`src/i18n/locales/*/landing.json`** (`charleroi` object):
- `contentP1`-`contentP3` uitbreiden
- Nieuwe keys: `routeInfoTitle`, `routeInfoP1`, `routeInfoP2` (over de route E17/E42, pauzemogelijkheden, praktische info)
- `airlinesTitle`, `airlinesDesc` (Ryanair, Wizz Air, TUI fly — welke airlines vliegen daar)
- FAQs uitbreiden: van 5 naar 8 vragen

**`src/pages/TaxiCharleroiAirport.tsx`**:
- Nieuwe "Route informatie" sectie
- Nieuwe "Airlines op Charleroi Airport" sectie

### 5. Noscript fallback uitbreiden

**`index.html`** — Meer content in het `<noscript>` blok:
- Wijken-lijst voor Taxi Gent
- Route-info en tips voor luchthavenvervoer
- Meer FAQs

---

### Bestanden

1. `src/i18n/locales/nl/landing.json` — uitbreiding alle 4 secties
2. `src/i18n/locales/en/landing.json` — idem (Engelse vertalingen)
3. `src/i18n/locales/fr/landing.json` — idem (Franse vertalingen)
4. `src/i18n/locales/de/landing.json` — idem (Duitse vertalingen)
5. `src/i18n/locales/nl/home.json` + `en/`, `fr/`, `de/` — homepage content keys
6. `src/pages/Index.tsx` — content sectie toevoegen
7. `src/pages/TaxiGent.tsx` — 2 nieuwe secties
8. `src/pages/LuchthavenvervoerZaventem.tsx` — 2 nieuwe secties
9. `src/pages/TaxiCharleroiAirport.tsx` — 2 nieuwe secties
10. `index.html` — noscript uitbreiden

