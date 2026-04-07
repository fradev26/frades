

## Uber Rating Invoer op Profielpagina

### Overzicht

Voeg twee velden toe aan de `drivers` tabel (`uber_rating` en `uber_total_ratings`) zodat chauffeurs hun Uber-score kunnen invoeren. Op de profielpagina verschijnt een gecombineerde ratingweergave (Uber-stijl met verdeling) plus invoervelden. De gecombineerde score wordt berekend uit Frades ride_ratings + de ingevoerde Uber-data.

### Wijzigingen

**1. Database migratie**

Twee kolommen toevoegen aan `drivers`:
- `uber_rating NUMERIC(3,2)` — de Uber sterrenrating (bijv. 4.98)
- `uber_total_ratings INTEGER DEFAULT 0` — totaal aantal Uber beoordelingen

**2. `src/hooks/useCurrentDriver.ts`**

- `uber_rating` en `uber_total_ratings` toevoegen aan de select query en `CurrentDriverData` interface

**3. Nieuwe hook: `src/hooks/useDriverRatingProfile.ts`**

- Query Frades `ride_ratings` voor de huidige driver: haalt gemiddelde, totaal, en verdeling (5/4/3/2/1) op
- Combineert met de Uber-data van de driver record:
  - `combinedAverage = (fradesSum + uberRating * uberCount) / (fradesCount + uberCount)`
  - `combinedTotal = fradesCount + uberCount`
- Mutation om `uber_rating` en `uber_total_ratings` te updaten op de `drivers` tabel

**4. `src/components/driver/tabs/ProfileTab.tsx`**

Bestaande rating-weergave bovenaan vervangen door een uitgebreide sectie:

- **Gecombineerde score** groot weergegeven (zoals in de Uber screenshot: grote score + ster)
- **"Gebaseerd op X beoordelingen"** ondertitel
- **Verdeling bars** (5★ t/m 1★) met horizontale progress bars en aantallen — Frades ratings breakdown
- **Uber Rating invoer**: Card met:
  - Numeric input voor Uber rating (0.00–5.00, stap 0.01)
  - Numeric input voor aantal Uber beoordelingen
  - Opslaan-knop
  - Huidige opgeslagen waarde tonen

**5. Localisatie** (`nl/driver.json` + en, de, fr)

Sleutels:
- `profile.combinedRating`: "Gecombineerde score"
- `profile.basedOnRatings`: "Gebaseerd op {{count}} beoordelingen"
- `profile.uberRating`: "Uber rating"
- `profile.uberTotalRatings`: "Aantal Uber beoordelingen"
- `profile.saveUberRating`: "Opslaan"
- `profile.ratingDistribution`: "Frades verdeling"

### Technische details

- De Uber rating invoer is simpel: twee velden + knop, geen complexe UI
- Frades verdeling wordt berekend door alle `ride_ratings` van die driver te groeperen per sterwaarde
- De gecombineerde berekening is gewogen: `(fradesAvg * fradesCount + uberAvg * uberCount) / totalCount`
- RLS: drivers mogen hun eigen `uber_rating` en `uber_total_ratings` updaten (policy nodig)

