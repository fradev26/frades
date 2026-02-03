

# Plan: Reistijd- & Afstandsberekening met Conflictdetectie

## Samenvatting

Dit plan implementeert echte route-berekeningen met OpenRouteService (gratis, open-source API die past bij de bestaande Nominatim geocoding). De oplossing omvat automatische afstand/reistijd berekening bij boekingen, real-time prijsberekening, en conflictdetectie in de admin kalender om te waarschuwen wanneer een chauffeur niet op tijd bij de volgende rit kan zijn.

---

## Huidige Situatie

| Onderdeel | Status |
|-----------|--------|
| Geocoding (Nominatim) | Werkt - adressen worden omgezet naar lat/lng |
| Coördinaten opslag | Database schema klaar (`pickup_lat`, `pickup_lng`, etc.) |
| BookingContext | Slaat geen coördinaten op |
| Afstandsberekening | Mock data (`Math.random()`) |
| Prijsberekening | Mock data in VehicleStep |
| Reistijd tussen ritten | Niet geïmplementeerd |
| Conflictdetectie | Niet geïmplementeerd |

---

## API Keuze: OpenRouteService

OpenRouteService is de beste keuze omdat:
- Gratis tier: 2.000 requests/dag (ruim voldoende voor een taxibedrijf)
- Open source, past bij bestaande Nominatim integratie
- Matrix API voor efficiënte multi-punt berekeningen
- Geen credit card vereist

**Alternatieven overwogen:**
- Google Maps: Duurder, vereist billing account
- Mapbox: Betaald na trial
- OSRM: Self-hosted, complexer setup

---

## Onderdeel 1: API Key Setup

### Stap 1: OpenRouteService Account
1. Registreer op openrouteservice.org (gratis)
2. Genereer API key in dashboard
3. Voeg toe als Supabase secret: `OPENROUTESERVICE_API_KEY`

---

## Onderdeel 2: Edge Function - `calculate-route`

### Functionaliteit

```text
INPUT:
{
  "pickup": { "lat": 50.8503, "lng": 4.3517 },        // Brussel
  "dropoff": { "lat": 51.2194, "lng": 4.4025 },      // Antwerpen
  "stops": [
    { "lat": 51.0259, "lng": 4.4776 }                 // Mechelen (tussenstop)
  ]
}

OUTPUT:
{
  "distance_km": 54.2,
  "duration_minutes": 48,
  "segments": [
    { "from": "pickup", "to": "stop_1", "distance_km": 25.1, "duration_min": 22 },
    { "from": "stop_1", "to": "dropoff", "distance_km": 29.1, "duration_min": 26 }
  ],
  "polyline": "..." // Optioneel voor kaartweergave
}
```

### OpenRouteService API Call

```text
POST https://api.openrouteservice.org/v2/directions/driving-car
Headers:
  Authorization: <API_KEY>
  Content-Type: application/json

Body:
{
  "coordinates": [
    [4.3517, 50.8503],   // Let op: [lng, lat] formaat!
    [4.4776, 51.0259],
    [4.4025, 51.2194]
  ],
  "units": "km"
}
```

---

## Onderdeel 3: Edge Function - `calculate-travel-time`

### Functionaliteit (voor conflictdetectie)

Berekent reistijd tussen dropoff van rit A en pickup van rit B.

```text
INPUT:
{
  "from": { "lat": 51.2194, "lng": 4.4025 },   // Dropoff rit A (Antwerpen)
  "to": { "lat": 50.8503, "lng": 4.3517 }     // Pickup rit B (Brussel)
}

OUTPUT:
{
  "distance_km": 45.3,
  "duration_minutes": 42,
  "feasible": true,
  "buffer_minutes": 15
}
```

---

## Onderdeel 4: BookingContext Uitbreiding

### Nieuwe State Properties

```typescript
interface BookingState {
  // Bestaande velden...
  
  // NIEUW: Coördinaten
  pickupCoords: { lat: number; lng: number } | null;
  destinationCoords: { lat: number; lng: number } | null;
  stopsWithCoords: StopWithCoords[];
  
  // NIEUW: Route berekening
  routeDistance: number | null;        // in km
  routeDuration: number | null;        // in minuten
  isCalculatingRoute: boolean;
}

interface StopWithCoords extends Stop {
  lat?: number;
  lng?: number;
}
```

### Nieuwe Functies

```typescript
setPickupCoords: (coords: { lat: number; lng: number } | null) => void;
setDestinationCoords: (coords: { lat: number; lng: number } | null) => void;
updateStopCoords: (id: string, lat: number, lng: number) => void;
setRouteCalculation: (distance: number, duration: number) => void;
```

---

## Onderdeel 5: Route Berekening in Booking Flow

### Trigger Moments

Route wordt berekend wanneer:
1. Pickup adres geselecteerd (met coords) EN
2. Destinatie adres geselecteerd (met coords) EN
3. Alle tussenstops hebben coords

### Workflow Diagram

```text
┌─────────────────────────────────────────────────────────────────┐
│  STAP 1: RouteTimeStep                                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  [Ophaaladres]  ──selecteer──▶  Coords opgeslagen              │
│       │                                                         │
│       ▼                                                         │
│  [Bestemming]   ──selecteer──▶  Coords opgeslagen              │
│       │                                                         │
│       ▼                                                         │
│  ┌────────────────────────────┐                                │
│  │ useEffect: beide coords?   │                                │
│  │ ──▶ Call calculate-route   │                                │
│  └────────────────────────────┘                                │
│       │                                                         │
│       ▼                                                         │
│  routeDistance: 54.2 km                                        │
│  routeDuration: 48 min                                         │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────────┐
│  STAP 2: VehicleStep                                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  Prijs = basisprijs                                            │
│        + (distance_km × prijs_per_km)                          │
│        + (duration_min × prijs_per_minuut)                     │
│        + toeslagen (nacht/weekend/airport)                     │
│                                                                 │
│  ┌──────────────────────────────────────────┐                  │
│  │ Mercedes E-Klasse                        │                  │
│  │ 54.2 km • ~48 min                        │                  │
│  │ Geschatte prijs: €142,50                 │                  │
│  └──────────────────────────────────────────┘                  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Onderdeel 6: Prijsberekening Formule

### Standaard Formule

```typescript
function calculatePrice(params: {
  distanceKm: number;
  durationMin: number;
  pricing: PricingConfig;
  pickupTime: Date;
  isAirport: boolean;
}): number {
  let price = pricing.base_price;
  
  // Afstand component
  price += params.distanceKm * pricing.price_per_km;
  
  // Tijd component
  price += params.durationMin * pricing.price_per_minute;
  
  // Nacht toeslag (22:00 - 06:00)
  const hour = params.pickupTime.getHours();
  if (hour >= 22 || hour < 6) {
    price *= (1 + pricing.night_surcharge_percent / 100);
  }
  
  // Weekend toeslag
  const day = params.pickupTime.getDay();
  if (day === 0 || day === 6) {
    price *= (1 + pricing.weekend_surcharge_percent / 100);
  }
  
  // Luchthaven toeslag
  if (params.isAirport) {
    price += pricing.airport_surcharge;
  }
  
  return Math.round(price * 100) / 100;
}
```

### Luchthaven Detectie

```typescript
const AIRPORT_KEYWORDS = [
  'airport', 'luchthaven', 'zaventem', 'brussels airport',
  'schiphol', 'charleroi', 'eindhoven airport'
];

function isAirportLocation(address: string): boolean {
  const lower = address.toLowerCase();
  return AIRPORT_KEYWORDS.some(keyword => lower.includes(keyword));
}
```

---

## Onderdeel 7: Conflictdetectie Systeem

### Concept

```text
RIT A                           RIT B
────────────────────           ────────────────────
Pickup:  09:00                 Pickup:  10:00
Dropoff: 09:45                 Dropoff: 10:30
Locatie: Antwerpen             Locatie: Brussel

VRAAG: Kan chauffeur Ahmed rit B doen na rit A?

BEREKENING:
- Rit A eindigt: 09:45 in Antwerpen
- Reistijd Antwerpen → Brussel: 42 min
- Buffer tijd: 15 min
- Vroegst mogelijk bij rit B: 09:45 + 42 + 15 = 10:42

CONCLUSIE: CONFLICT! Rit B start om 10:00, chauffeur kan pas 10:42 daar zijn.
```

### Visuele Weergave in Admin Kalender

```text
┌─────────────────────────────────────────────────────────────────┐
│ CHAUFFEUR: Ahmed Hassan                    Maandag 3 Feb 2026   │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│ 09:00  ┌────────────────────────────────────┐                  │
│        │ Rit #123                            │                  │
│        │ Brussel → Antwerpen                │                  │
│ 09:45  │ TX-123-AB • €67,50                 │                  │
│        └────────────────────────────────────┘                  │
│                                                                 │
│        ┌────────────────────────────────────┐                  │
│        │ ⚠️ Reistijd naar volgende rit       │                  │
│        │ Antwerpen → Gent: ~52 min          │                  │
│ 10:37  └────────────────────────────────────┘                  │
│                                                                 │
│ 10:30  ┌────────────────────────────────────┐ ⚠️ CONFLICT!     │
│        │ Rit #124                            │ Chauffeur kan   │
│        │ Gent → Brugge                      │ pas 10:52 hier  │
│ 11:15  │ TX-123-AB • €45,00                 │ zijn            │
│        └────────────────────────────────────┘                  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Onderdeel 8: Hook - `useConflictDetection`

### Functionaliteit

```typescript
interface ConflictResult {
  hasConflict: boolean;
  travelTimeMinutes: number;
  bufferMinutes: number;
  earliestArrival: Date;
  requiredArrival: Date;
  gapMinutes: number;  // Negatief = conflict, positief = ok
}

function useConflictDetection(rides: RideWithDetails[], driverId: string) {
  // Sorteer ritten op tijd
  // Voor elke opeenvolgende rit:
  //   - Bereken reistijd van dropoff_A naar pickup_B
  //   - Check of (end_A + travel + buffer) <= start_B
  //   - Markeer conflicten
  
  return {
    conflicts: ConflictResult[],
    isLoading: boolean,
    checkConflict: (rideA: Ride, rideB: Ride) => Promise<ConflictResult>
  };
}
```

---

## Onderdeel 9: Ritten Opslaan met Route Data

### Uitgebreid Ride Object

```typescript
// Bij het aanmaken van een rit worden nu ook opgeslagen:
const rideData = {
  pickup_location: "Brusselsesteenweg 123, Brussel",
  pickup_lat: 50.8503,
  pickup_lng: 4.3517,
  dropoff_location: "Koningin Astridplein 27, Antwerpen",
  dropoff_lat: 51.2194,
  dropoff_lng: 4.4025,
  stops: [
    { address: "Mechelen Station", lat: 51.0259, lng: 4.4776 }
  ],
  estimated_distance_km: 54.2,
  estimated_duration_minutes: 48,
  // ... overige velden
};
```

---

## Onderdeel 10: Component Aanpassingen

### Bestanden die worden aangepast

| Bestand | Wijziging |
|---------|-----------|
| `BookingContext.tsx` | Coords state + route berekening state |
| `RouteTimeStep.tsx` | Coords opvangen uit AddressAutocomplete |
| `AddressAutocomplete.tsx` | Coords al beschikbaar via `onSelect` |
| `VehicleStep.tsx` | Echte prijs tonen i.p.v. mock |
| `AdminCalendar.tsx` | Conflict warnings + reistijd indicatoren |

### Nieuwe Bestanden

| Bestand | Doel |
|---------|------|
| `supabase/functions/calculate-route/index.ts` | OpenRouteService integratie |
| `src/hooks/useRouteCalculation.ts` | Route berekening hook |
| `src/hooks/useConflictDetection.ts` | Conflict check hook |
| `src/lib/pricing.ts` | Prijsberekening utilities |
| `src/components/admin/ConflictWarning.tsx` | Visuele conflict indicator |

---

## Onderdeel 11: Flow Diagram - Complete Systeem

```text
┌──────────────────────────────────────────────────────────────────────────┐
│                        BOOKING FLOW                                       │
└──────────────────────────────────────────────────────────────────────────┘
                                    │
     ┌──────────────────────────────┼──────────────────────────────┐
     │                              │                              │
     ▼                              ▼                              ▼
┌─────────────┐            ┌─────────────────┐            ┌─────────────┐
│   Pickup    │            │     Stops       │            │  Dropoff    │
│   Address   │            │   (optional)    │            │   Address   │
└──────┬──────┘            └────────┬────────┘            └──────┬──────┘
       │                            │                            │
       ▼                            ▼                            ▼
  Nominatim API               Nominatim API               Nominatim API
       │                            │                            │
       ▼                            ▼                            ▼
   { lat, lng }                { lat, lng }                { lat, lng }
       │                            │                            │
       └──────────────┬─────────────┴────────────────────────────┘
                      │
                      ▼
         ┌────────────────────────┐
         │  calculate-route       │
         │  Edge Function         │
         │                        │
         │  OpenRouteService API  │
         └───────────┬────────────┘
                     │
                     ▼
         ┌────────────────────────┐
         │  distance: 54.2 km     │
         │  duration: 48 min      │
         └───────────┬────────────┘
                     │
                     ▼
         ┌────────────────────────┐
         │  calculatePrice()      │
         │                        │
         │  base + km + min       │
         │  + surcharges          │
         └───────────┬────────────┘
                     │
                     ▼
         ┌────────────────────────┐
         │  Prijs: €142,50        │
         │  Weergeven in UI       │
         └────────────────────────┘


┌──────────────────────────────────────────────────────────────────────────┐
│                     ADMIN CONFLICT DETECTION                              │
└──────────────────────────────────────────────────────────────────────────┘
                                    │
     ┌──────────────────────────────┼──────────────────────────────┐
     │                              │                              │
     ▼                              ▼                              ▼
┌─────────────┐            ┌─────────────────┐            ┌─────────────┐
│  Rit A      │            │  Chauffeur      │            │  Rit B      │
│  09:00-09:45│            │  Ahmed          │            │  10:00-10:30│
│  Dropoff:   │            │                 │            │  Pickup:    │
│  Antwerpen  │            │                 │            │  Brussel    │
└──────┬──────┘            └─────────────────┘            └──────┬──────┘
       │                                                         │
       └────────────────────────┬────────────────────────────────┘
                                │
                                ▼
              ┌─────────────────────────────────┐
              │  calculate-travel-time          │
              │  Antwerpen → Brussel            │
              └────────────────┬────────────────┘
                               │
                               ▼
              ┌─────────────────────────────────┐
              │  Reistijd: 42 min               │
              │  Buffer: 15 min                 │
              │  Vroegst mogelijk: 10:42        │
              └────────────────┬────────────────┘
                               │
                               ▼
              ┌─────────────────────────────────┐
              │  10:42 > 10:00 = CONFLICT!      │
              │                                 │
              │  ⚠️ Toon warning in kalender    │
              └─────────────────────────────────┘
```

---

## Onderdeel 12: Implementatie Volgorde

| Fase | Onderdeel | Beschrijving | Complexiteit |
|------|-----------|--------------|--------------|
| 1 | API Key Setup | OpenRouteService account + secret toevoegen | Low |
| 2 | Edge Function `calculate-route` | Route berekening met ORS API | Medium |
| 3 | BookingContext uitbreiden | Coords + route state toevoegen | Low |
| 4 | RouteTimeStep aanpassen | Coords opvangen en opslaan | Low |
| 5 | `useRouteCalculation` hook | Automatische berekening trigger | Medium |
| 6 | VehicleStep echte prijzen | Pricing formule implementeren | Medium |
| 7 | Ride opslaan met route data | Database update bij booking | Low |
| 8 | Edge Function `calculate-travel-time` | Punt-naar-punt reistijd | Low |
| 9 | `useConflictDetection` hook | Conflict logica | Medium |
| 10 | AdminCalendar conflict UI | Visuele warnings | Medium |
| 11 | Caching | Route resultaten cachen | Low |

---

## Technische Details

### OpenRouteService Rate Limits

| Plan | Requests/dag | Requests/min |
|------|--------------|--------------|
| Gratis | 2.000 | 40 |
| Standard | 20.000 | 200 |

**Caching strategie:** Route resultaten worden 24 uur gecached in localStorage om API calls te minimaliseren.

### Error Handling

```typescript
// Bij API failure: fallback naar schatting
if (routeApiError) {
  // Haversine formule als backup
  const directDistance = haversineDistance(pickup, dropoff);
  const estimatedDuration = directDistance / 50 * 60; // 50 km/h gemiddeld
  
  return {
    distance_km: directDistance * 1.3, // +30% voor wegen
    duration_minutes: estimatedDuration * 1.2, // +20% buffer
    isEstimate: true
  };
}
```

### Buffer Tijd Configuratie

De standaard buffer van 15 minuten kan per situatie worden aangepast:
- Normale rit: 15 min
- Luchthaven rit: 30 min (extra tijd voor parkeren)
- Spitsuur (07:00-09:00, 17:00-19:00): +50%

