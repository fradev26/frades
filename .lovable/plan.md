
# Business Booking Upgrade: Prijsberekening, Autocomplete en Planningsreservering

## Huidige Situatie
De business booking pagina gebruikt **gewone tekstvelden** voor adressen (geen autocomplete), heeft **geen routeberekening** (prijs is statisch €95 voor stadritten), en reserveert **geen tijdslot** in de planning bij het aanmaken van een rit. Alle benodigde bouwstenen bestaan al elders in de codebase.

## Wat Wordt Aangepast

### 1. Apple Adres-Autocomplete Integreren
- Vervang de gewone `<Input>` velden voor ophaal- en bestemmingsadressen door het bestaande `AddressAutocomplete` component
- Sla de coordinaten (lat/lng) op in state zodat route- en prijsberekening automatisch kan starten
- Geldt voor alle rittypen waar een adres nodig is (standard, airport, executive)

### 2. Automatische Routeberekening
- Gebruik de bestaande `useRouteCalculation` hook met Apple MapKit Directions
- Zodra pickup + dropoff coordinaten beschikbaar zijn, wordt de afstand (km) en duur (minuten) berekend
- Toon een visuele route-samenvatting (afstand + geschatte duur) onder de adresvelden

### 3. Server-Side Prijsberekening
- Gebruik de bestaande `useServerPriceCalculation` hook die de `calculate-price` Edge Function aanroept
- Voor **standard** ritten: berekent prijs op basis van afstand, duur, tijdstip (nacht/weekend toeslagen), en zone-positionering
- Voor **airport** en **executive** ritten: behoudt de huidige flat-rate logica
- Toon een gedetailleerde prijsuitsplitsing (basisbedrag, afstandsprijs, toeslagen) in plaats van alleen het totaalbedrag
- Pas het minimum van €95 toe (business minimum)

### 4. Tijdslot Reserveren in Planning
- Update de `create-business-ride` Edge Function om na het aanmaken van de rit automatisch een `calendar_entries` record aan te maken
- Het tijdslot bevat: pickup_time als start, pickup_time + geschatte duur + 15 min buffer als einde
- Stuur `estimated_distance_km` en `estimated_duration_minutes` mee bij het aanmaken van de rit
- De edge function slaat deze op in de `rides` tabel, zodat de admin-kalender ze correct kan weergeven

### 5. Verbeterde UI met Route-Info
- Toon een informatiekaart onder het formulier met: afstand, geschatte duur, en berekende prijs
- Laad-indicator tijdens route- en prijsberekening
- De bevestigingsknop toont de berekende prijs in plaats van een vast bedrag
- Prijsuitsplitsing met eventuele toeslagen (nacht, weekend, zone)

---

## Technische Details

### Gewijzigde bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/pages/business/BusinessBooking.tsx` | AddressAutocomplete, useRouteCalculation, useServerPriceCalculation integreren; coordinaten-state toevoegen; route-info en prijsuitsplitsing tonen |
| `supabase/functions/create-business-ride/index.ts` | Calendar entry aanmaken na rit-creatie; estimated_distance_km en estimated_duration_minutes opslaan in rides |

### Bestaande componenten die hergebruikt worden (geen wijzigingen nodig)
- `src/components/booking/AddressAutocomplete.tsx` -- Apple MapKit adres autocomplete
- `src/hooks/useRouteCalculation.ts` -- Apple MapKit Directions routeberekening
- `src/hooks/useServerPriceCalculation.ts` -- Server-side prijsberekening via calculate-price edge function
- `src/hooks/useMapKitToken.ts` -- MapKit JWT token

### Data Flow
1. Gebruiker typt adres -> AddressAutocomplete geeft coordinaten
2. Coordinaten -> useRouteCalculation berekent afstand + duur
3. Afstand + duur + tijdstip -> useServerPriceCalculation berekent prijs
4. Bij bevestiging: edge function ontvangt coordinaten + route-data, maakt rit + calendar entry aan

### Geen database migratie nodig
De `rides` tabel heeft al `estimated_distance_km`, `estimated_duration_minutes`, `pickup_lat`, `pickup_lng`, `dropoff_lat`, `dropoff_lng` kolommen. De `calendar_entries` tabel bestaat al met de benodigde structuur.
