

## Fix: Interne ritten toewijzen aan juiste chauffeur in leaderboard

### Probleem

Het leaderboard haalt interne (Frades) ritten op via `driver_id`, maar veel ritten hebben alleen een `vehicle_id` ingevuld (zonder `driver_id`). Hierdoor worden die ritten niet meegeteld. Bovendien delen meerdere chauffeurs soms hetzelfde voertuig, dus een simpele vehicle_id-koppeling is onvoldoende.

### Oplossing

De rides-query in `useDriverLeaderboard.ts` aanpassen zodat ritten correct worden gekoppeld:

1. **Haal `vehicle_id` mee uit de drivers-query** — zodat we weten welk voertuig elke chauffeur heeft
2. **Haal ook `vehicle_id` op uit rides** — naast `driver_id`
3. **Verbeter de toewijzingslogica**:
   - Als `ride.driver_id` is ingevuld → wijs toe aan die chauffeur (directe match)
   - Als `ride.driver_id` leeg is maar `ride.vehicle_id` ingevuld → zoek de chauffeur die dat voertuig heeft toegewezen en wijs toe aan die chauffeur

### Wijzigingen

**`src/hooks/useDriverLeaderboard.ts`**

- Drivers query: voeg `vehicle_id` toe aan de select
- Rides query: voeg `vehicle_id` toe aan de select, verwijder de `not("driver_id", "is", null)` filter
- Bouw een `vehicleToDriver` map (vehicle_id → driver_id) op basis van de drivers data
- Pas de rideStats-loop aan:
  ```
  voor elke ride:
    als ride.driver_id → gebruik die
    anders als ride.vehicle_id → zoek via vehicleToDriver map
    anders → skip
  ```

### Bestanden

- **Wijzigen**: `src/hooks/useDriverLeaderboard.ts`

