


# Plan: Premium Positionering & Conversie Optimalisatie

## Samenvatting

Dit plan implementeert verbeteringen in 3 sprints om FRADES te positioneren als een premium, betrouwbaar chauffeurbedrijf waar klanten zonder twijfel €100+ voor betalen.

---


## Sprint 1: Booking Flow & Prijsindicatie ✅ COMPLEET

### 1.1 Prijsindicatie in Booking Wizard ✅

**Wijziging: `src/components/booking/steps/RouteTimeStep.tsx`**

Direct na route-berekening een prijsindicatie tonen:

```text
┌─────────────────────────────────────────────────────────────────┐
│  Route berekend                                                 │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  📍 Gent Centrum → Brussels Airport                             │
│  ────────────────────────────────────────────────────────────   │
│  45 km  •  ~35 min                                              │
│                                                                  │
│  💰 Geschatte prijs: vanaf €75                                  │
│     (definitieve prijs in volgende stap)                        │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 1.2 Wizard UX Verbeteringen ✅

**Wijziging: `src/components/booking/WizardStepIndicator.tsx`**

- Duidelijkere stap-labels: "Route" → "Voertuig" → "Betaling" ✅
- Progress bar toevoegen ✅
- Geschatte tijd per stap tonen ("~2 min") ✅

### 1.3 Formulier Micro-copy ✅

**Wijziging: `src/components/booking/steps/RouteTimeStep.tsx`**

Helpende teksten toevoegen:
- "Aankomsttijd" → tooltip: "Dit is wanneer u op uw bestemming wilt zijn" ✅
- Placeholder voorbeelden: "bv. Brussels Airport, Terminal A" ✅

---

## Sprint 2: Hero Visuals & Branding ✅ COMPLEET

---

## Sprint 2: Hero Visuals & Branding

### 2.1 Hero Sectie Versterken

**Wijziging: `src/pages/Index.tsx` + `src/index.css`**

```text
┌─────────────────────────────────────────────────────────────────┐
│                                                                  │
│           [Premium achtergrond met subtiele gradient]           │
│                                                                  │
│              Your ride, done right.                              │
│                                                                  │
│     Luxueus chauffeursvervoer voor zakelijke reizigers,         │
│     luchthaven transfers en speciale gelegenheden.              │
│                                                                  │
│     ┌──────────────────────────────────────┐                    │
│     │  🎁  10% korting op uw eerste rit    │                    │
│     └──────────────────────────────────────┘                    │
│                                                                  │
│            [=========== BOOKING WIZARD ===========]             │
│                                                                  │
│  ✓ Gratis Wi-Fi    ✓ Water aan boord    ✓ Flight tracking      │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

**Nieuwe elementen:**
- Subkop met premium positionering (zakelijke reizigers, speciale gelegenheden)
- USP-badges onder de booking wizard (Wi-Fi, Water, Flight tracking)
- Optioneel: achtergrondafbeelding met donkere overlay

### 2.2 Service Sectie Redesign

**Wijziging: `src/components/services/ServiceCard.tsx`**

Rijkere kaarten met:
- Korte beschrijving per dienst
- "Vanaf €X" prijsindicatie
- Hover state met CTA

```text
┌─────────────────────────────────────────────────────────────────┐
│  🛫  Luchthaven Transfers                                       │
│                                                                  │
│  "Van en naar Brussels, Charleroi & Schiphol"                   │
│                                                                  │
│  ✓ Flight tracking    ✓ Gratis wachttijd                        │
│                                                                  │
│  Vanaf €65                          [Meer info →]               │
└─────────────────────────────────────────────────────────────────┘
```

### 2.3 About Pagina Nederlandse Vertaling

**Wijziging: `src/pages/About.tsx`**

Volledige Nederlandse vertaling met storytelling:
- Wie is FRADES?
- Onze missie
- Het team (optioneel: foto's van chauffeurs)
- Kernwaarden

---

## Technische Implementatie Details

### Nieuwe Bestanden

| Bestand | Beschrijving | Status |
|---------|--------------|--------|
| `src/components/home/USPBadges.tsx` | Wi-Fi, Water, Flight tracking badges | ✅ COMPLEET |
| `src/components/home/TestimonialsSection.tsx` | Testimonials carousel | 📋 GEPLAND |
| `src/components/home/PartnerLogos.tsx` | Vertrouwd door sectie | 📋 GEPLAND |

### Gewijzigde Bestanden (Sprint 2)

| Bestand | Wijziging | Status |
|---------|-----------|--------|
| `src/pages/Index.tsx` | Hero uitbreiden, USP badges, services data | ✅ COMPLEET |
| `src/components/services/ServiceCard.tsx` | Rijkere kaarten met beschrijving en prijs | ✅ COMPLEET |
| `src/pages/About.tsx` | Nederlandse vertaling + storytelling | ✅ COMPLEET |
| `src/index.css` | Premium hero styling | ⏸️ BEHOUDEN |
| `src/components/layout/Footer.tsx` | Nederlandse vertaling | 📋 VOLGENDE |

---

## Sprint 3: Flight Tracking ✅ COMPLEET

### 3.1 Database
- `flight_number` kolom toegevoegd aan `rides` tabel
- `flight_status`, `flight_arrival_scheduled`, `flight_arrival_estimated`, `flight_delay_minutes`, `flight_last_checked` kolommen toegevoegd

### 3.2 Booking Wizard
- Vluchtnummer veld verschijnt automatisch bij luchthaven detectie
- Realtime vlucht validatie met AviationStack API
- Visuele feedback bij geldige/ongeldige vlucht

### 3.3 Edge Function
- `track-flight` functie voor AviationStack API integratie
- Automatische opslag van vluchtinfo in database
- Vertragingsdetectie voor chauffeur notificaties

---

## Prioriteit per Sprint

### Sprint 1 (Booking UX)
4. Prijsindicatie in stap 1
5. Wizard progress verbeteringen
6. Micro-copy en tooltips

### Sprint 2 (Branding)
7. Hero visuele upgrade
8. Service cards redesign
9. About pagina storytelling

---

## Verwachte Impact

| Metric | Verwachte verbetering |
|--------|----------------------|
| Booking completion | +20% door prijstransparantie |
| Perceived value | +30% door premium positionering |

---

## Volgende Stappen

Na goedkeuring van dit plan:
1. Sprint 1 implementeren (Trust & Social Proof)
2. Testen op mobile en desktop
3. Sprint 2 en 3 in volgende iteraties
