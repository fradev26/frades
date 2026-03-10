

## Plan: BTW 6% toevoegen aan prijsberekening en weergave

### Overzicht
Alle prijzen worden momenteel exclusief BTW getoond. Dit plan voegt 6% BTW toe aan de server-side prijsberekening en toont "incl. BTW" bij alle klantgerichte prijzen.

### Wijzigingen

**1. Edge Function `supabase/functions/calculate-price/index.ts`**
- Na de berekening van `totalPrice` (voor alle 3 modes: route, hourly, airport), BTW berekenen: `vatAmount = totalPrice * 0.06`, `totalPriceInclVat = totalPrice + vatAmount`
- Nieuwe velden toevoegen aan het response-object: `vatRate: 6`, `vatAmount`, `totalPriceExclVat` (= huidige totalPrice), en `totalPrice` wordt de incl. BTW prijs
- Dit zorgt ervoor dat alle downstream code automatisch de incl. BTW prijs gebruikt

**2. Hook `src/hooks/useServerPriceCalculation.ts`**
- `ServerPriceBreakdown` interface uitbreiden met `vatRate`, `vatAmount`, `totalPriceExclVat`
- `formatPrice` blijft ongewijzigd (formatteert gewoon een bedrag)

**3. Booking Wizard - `src/components/booking/steps/VehicleStep.tsx`**
- Bij de prijsweergave "incl. BTW" label toevoegen onder/naast de prijs

**4. Booking Wizard - `src/components/booking/steps/RouteTimeStep.tsx`**
- Bij de richtprijs "incl. BTW" toevoegen

**5. Admin Pricing Simulator - `src/components/admin/pricing/PricingSimulator.tsx`**
- BTW-regel toevoegen in de prijsuitsplitsing (excl. BTW subtotaal → +6% BTW → totaal incl. BTW)

**6. Voorbeeld berekening in `src/components/admin/pricing/PricingBaseTariffs.tsx`**
- Het rekenvoorbeeld aanpassen om BTW te tonen

**7. Business componenten**
- `AIConfirmationCard.tsx` - als prijs getoond wordt, "incl. BTW" vermelden
- `RideTypeSelector.tsx` - "Vanaf" prijzen aanpassen naar incl. BTW bedragen

### Technisch detail
- BTW-tarief (6%) wordt als constante in de edge function gedefinieerd: `const VAT_RATE = 0.06`
- De `totalPrice` in de response wordt de incl. BTW prijs zodat alle bestaande code (betalingen, facturen, weergave) automatisch het juiste bedrag gebruikt
- Het originele excl. BTW bedrag blijft beschikbaar via `totalPriceExclVat` voor administratieve doeleinden

