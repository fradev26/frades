

## Plan: Afstand tot Hub meenemen in kalenderblokkering

### Probleem
De `sync_calendar_entry` trigger blokkeert nu alleen de ritduur + 15 min buffer. De reistijd van de hub naar de ophaallocatie (positioneringstijd) wordt genegeerd. Bij een ophaling 40km van de hub rijdt de chauffeur ~30 min voor niets — die tijd is niet geblokkeerd in de kalender.

### Aanpak

**Stap 1: Database — `travel_time_from_previous` vullen bij aanmaak**
De kolom `travel_time_from_previous` bestaat al op de `rides` tabel maar wordt nooit gevuld. De booking edge functions (`create-ride-payment-intent`, `create-direct-ride`, `create-business-ride`) kennen de `pickupLat`/`pickupLng`. Ze moeten:
- De hub-locaties ophalen (al beschikbaar via `hub_locations` tabel)
- Haversine-afstand berekenen naar dichtstbijzijnde hub
- Geschatte reistijd afleiden (bijv. afstand × 1.3 / 60 km/h → minuten)
- Opslaan in `travel_time_from_previous`

Gedeelde helper toevoegen in `_shared/booking-helpers.ts`:
```typescript
export const calculateHubTravelTime = async (supabase, pickupLat, pickupLng) => {
  // Haal actieve hubs op, bereken haversine, return geschatte minuten
}
```

**Stap 2: Trigger — positioneringstijd meenemen**
De `sync_calendar_entry` functie aanpassen: het startpunt van de blokkering wordt vervroegd met `travel_time_from_previous`.

```sql
start_ts := NEW.pickup_time 
  - COALESCE(NEW.travel_time_from_previous, 0) * INTERVAL '1 minute';
end_ts := start_ts + (travel_min + duration_min + buffer_min) * INTERVAL '1 minute';
```

Dit zorgt dat de volledige keten geblokkeerd wordt: hub → pickup → dropoff + buffer.

**Stap 3: Conflict-checks updaten**
`hasVehicleConflict` en `hasDriverConflict` in `booking-helpers.ts` hoeven niet te wijzigen — ze werken al op basis van `calendar_entries` start/end times die nu automatisch breder worden.

**Stap 4: Edge functions updaten**
In `create-ride-payment-intent`, `create-direct-ride`, en `create-business-ride`: de hub-reistijd berekenen en meesturen als `travel_time_from_previous` bij het aanmaken van de ride.

### Impact
- Een rit met 30 min positionering + 45 min rijtijd + 15 min buffer blokkeert nu 90 min (was 60 min)
- Startmoment verschuift 30 min eerder → voorkomt dat een voertuig twee ritten krijgt die fysiek onmogelijk zijn

