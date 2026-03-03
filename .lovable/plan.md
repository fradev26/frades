

## Plan: Automatische wagentoewijzing bij boekingen

### Probleem
Momenteel wordt een wagen alleen toegewezen als de klant er handmatig een selecteert (via de booking flow) of als een admin dat doet. Bij zakelijke boekingen (`create-business-ride`) wordt helemaal geen wagen toegewezen. De bestaande `optimize-assignment` edge function wordt nergens aangeroepen vanuit de boekingsflow.

### Aanpak

#### 1. Shared helper: `findBestVehicleAndDriver`
Voeg een nieuwe functie toe aan `_shared/booking-helpers.ts` die de kernlogica uit `optimize-assignment` herbruikt maar als directe functie (geen HTTP call):
- Haalt alle beschikbare wagens + chauffeurs op
- Controleert calendar_entries op conflicten
- Controleert chauffeur beschikbaarheid (rooster)
- Controleert stoelcapaciteit
- Scoort op nabijheid, beschikbaarheid, werklastverdeling
- Retourneert `{ vehicleId, driverId }` of `null`

#### 2. Edge functions updaten
In alle drie de booking functions, wanneer er geen `vehicleId` is meegegeven:
- **`create-business-ride`**: Altijd auto-assign aanroepen (er wordt nooit een vehicleId meegegeven)
- **`create-direct-ride`**: Als `vehicleId` null is, auto-assign aanroepen
- **`create-ride-payment-intent`**: Idem

Logica per function:
```
if (!vehicleId) {
  const best = await findBestVehicleAndDriver(supabase, pickupTime, effectiveDuration, passengers, pickupLat, pickupLng);
  if (best) {
    vehicleId = best.vehicleId;
    assignedDriverId = best.driverId;
  }
}
```

#### 3. `optimize-assignment` refactoren
Laat de edge function de gedeelde helper aanroepen in plaats van eigen logica te dupliceren. Dit houdt het DRY.

### Impactoverzicht
- Zakelijke ritten krijgen direct een wagen + chauffeur
- Klantboekingen waar geen wagen geselecteerd kan worden krijgen alsnog een toewijzing
- Admins hoeven minder handmatig toe te wijzen
- Calendar blokkering werkt meteen correct (trigger vereist vehicle_id)

