
# Prijsberekening integreren in AI-assistent

## Probleem
De AI-assistent gebruikt nu hardcoded prijzen (€80 voor stadsritten, €170 voor 2 uur) in plaats van de bestaande `calculate-price` engine. Hierdoor ontbreken zone-toeslagen, nacht/weekend-toeslagen en correcte afstandsberekeningen.

## Oplossing
De `book_ride` tool in de `business-ai-chat` edge function wordt aangepast om de `calculate-price` edge function intern aan te roepen voor de prijsberekening.

## Wat er verandert

### `supabase/functions/business-ai-chat/index.ts`

Het `book_ride` case-blok (regels 184-291) wordt aangepast:

1. **Prijs ophalen via `calculate-price`**: In plaats van hardcoded waarden wordt een interne HTTP-call gedaan naar de `calculate-price` functie met de juiste parameters (mode, pickupTime, pickupLat/Lng, etc.)

2. **Per rittype**:
   - **Standard**: Roept `calculate-price` aan met `mode: "route"`. Omdat de AI geen afstand/duur heeft, wordt een geschatte minimumberekening gedaan of de zone-gebaseerde minimumprijs gebruikt
   - **Airport**: Roept `calculate-price` aan met `mode: "airport"`, inclusief `airportBasePrice` uit `business_bookings_config` en `airportDirection`
   - **Hourly**: Roept `calculate-price` aan met `mode: "hourly"`, inclusief `hourlyDuration` en `isOwnVehicle: false`

3. **Fallback**: Als de `calculate-price` call faalt, valt het systeem terug op de huidige hardcoded logica zodat boekingen niet breken

4. **Zone-info meegeven**: De prijsuitsplitsing (zone-toeslag, nacht/weekend-toeslag) wordt opgeslagen in de `notes` van de rit zodat het zichtbaar is

### Technische flow

```text
book_ride tool
    |
    v
fetch(`${SUPABASE_URL}/functions/v1/calculate-price`, {
  body: { mode, pickupTime, pickupLat, pickupLng, ... }
  headers: { Authorization: `Bearer ${SERVICE_ROLE_KEY}` }
})
    |
    v
Ontvang ServerPriceBreakdown
    |
    v
Gebruik totalPrice voor de rit
Sla surchargesApplied op in notes
```

### Wat NIET verandert
- De `calculate-price` edge function zelf blijft ongewijzigd
- De frontend (`BusinessAIAssistant.tsx`) blijft ongewijzigd
- De overige tools (`list_rides`, `get_invoice_summary`, `update_preferences`) blijven ongewijzigd
