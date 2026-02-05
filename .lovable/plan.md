

# Plan: Live Taximeter tijdens Actieve Ritten

## Overzicht

Implementeer een real-time "meter" die loopt tijdens actieve ritten (`status: in_progress`), zichtbaar voor zowel klanten in hun Activity tab als chauffeurs in hun app. De meter toont:
- Verstreken rijtijd (tikkelend)
- Geschatte lopende kosten
- Wachttijdkosten (indien van toepassing)

## Architectuur

```text
+-------------------+     +-------------------+
|   Customer App    |     |   Driver App      |
|   (Activity.tsx)  |     |   (Chauffeur.tsx) |
+--------+----------+     +--------+----------+
         |                         |
         v                         v
+-------------------+     +-------------------+
| CustomerRideCard  |     |     RideCard      |
|   + RideMeter     |     |   + RideMeter     |
+--------+----------+     +--------+----------+
         |                         |
         +----------+  +-----------+
                    |  |
                    v  v
          +-------------------+
          | useActiveRide     |
          | Realtime          |
          | (Supabase Channel)|
          +--------+----------+
                   |
                   v
          +-------------------+
          |   rides table     |
          |   (started_at)    |
          +-------------------+
```

## Implementatiestappen

### Stap 1: RideMeter Component (Nieuw)

**Bestand:** `src/components/rides/RideMeter.tsx`

Een herbruikbaar component dat:
- `started_at` timestamp ontvangt
- Elke seconde de verstreken tijd berekent
- Live prijs toont op basis van `price_per_minute` uit pricing config
- Visueel aantrekkelijk met animatie

```typescript
interface RideMeterProps {
  startedAt: string;           // ISO timestamp
  basePrice: number;           // Startprijs van de rit
  estimatedPrice?: number;     // Geschatte totaalprijs
  waitingCost?: number;        // Eventuele wachttijdkosten
  pricePerMinute: number;      // Tarief per minuut
  pricePerKm?: number;         // Tarief per km (voor referentie)
  estimatedDistanceKm?: number;// Geschatte afstand
  variant?: "customer" | "driver";
}
```

**Features:**
- Tikkende timer (MM:SS formaat)
- Progressieve prijsopbouw
- Pulserende indicator voor "live"
- Breakdown: startprijs + afstand + tijd + wachttijd

### Stap 2: Supabase Realtime Subscription

**Bestand:** `src/hooks/useActiveRideRealtime.ts`

Maak een hook die luistert naar database wijzigingen op actieve ritten:

```typescript
export function useActiveRideRealtime(rideId: string | null) {
  // Subscribe to postgres_changes on rides table
  // Filter: id = rideId
  // Events: UPDATE (status changes, started_at updates)
  
  // Returns: { ride, isLoading, error }
}
```

Dit zorgt ervoor dat wanneer de chauffeur "Start Rit" klikt, de klant direct de update ziet zonder te wachten op de 30-seconden poll.

### Stap 3: Database Query Updates

**3a. useCustomerRides.ts**

Voeg `started_at`, `estimated_distance_km`, `estimated_duration_minutes` toe aan de query:

```typescript
const { data, error } = await supabase
  .from("rides")
  .select(`
    id, pickup_location, dropoff_location, pickup_time, 
    price, status, driver_id,
    started_at,                    // NIEUW
    estimated_distance_km,         // NIEUW
    estimated_duration_minutes,    // NIEUW
    actual_waiting_minutes,        // NIEUW
    waiting_cost                   // NIEUW
  `)
```

**3b. CustomerRide interface**

Breid de interface uit met de nieuwe velden.

### Stap 4: CustomerRideCard Update

**Bestand:** `src/components/rides/CustomerRideCard.tsx`

Voeg RideMeter toe wanneer `status === "in_progress"`:

```tsx
{ride.status === "in_progress" && ride.startedAt && (
  <RideMeter
    startedAt={ride.startedAt}
    basePrice={basePrice}
    estimatedPrice={ride.price}
    waitingCost={ride.waitingCost}
    pricePerMinute={pricing.price_per_minute}
    variant="customer"
  />
)}
```

### Stap 5: RideCard Update (Driver)

**Bestand:** `src/components/rides/RideCard.tsx`

Voeg RideMeter toe voor `in_progress` ritten:

```tsx
{ride.status === "in_progress" && (
  <RideMeter
    startedAt={ride.startedAt}
    basePrice={pricing.base_price}
    waitingCost={ride.waitingCost}
    pricePerMinute={pricing.price_per_minute}
    variant="driver"
  />
)}
```

### Stap 6: Enable Realtime op Rides Table (Database)

Run SQL migratie om realtime te activeren:

```sql
ALTER PUBLICATION supabase_realtime ADD TABLE public.rides;
```

## Componenten Diagram

```text
CustomerRideCard.tsx
├── [status === "in_progress"]
│   └── <RideMeter variant="customer" />
│       ├── Timer Display (tikkend)
│       ├── Live Price Calculation
│       └── Cost Breakdown
└── [other statuses]
    └── Static price display

RideCard.tsx (Driver)
├── [status === "in_progress"]
│   ├── <RideMeter variant="driver" />
│   │   ├── Timer Display (tikkend)
│   │   ├── Live Price Calculation
│   │   └── Waiting Cost Integration
│   └── "Voltooien" button
└── [status === "accepted"]
    └── <WaitingTimer /> (bestaand)
```

## RideMeter UI Design

```text
+----------------------------------------+
|  [CAR ICON] ONDERWEG           [LIVE] .|
+----------------------------------------+
|                                        |
|           12:34                        |
|        verstreken                      |
|                                        |
+----------------------------------------+
|  Startprijs            €5.00           |
|  Afstand (~15km)       €15.00          |
|  Tijd (12 min)         €6.00           |
|  Wachttijd             €2.25           |
+----------------------------------------+
|  GESCHATTE PRIJS       €28.25          |
|  (definitieve prijs bij aankomst)      |
+----------------------------------------+
```

## Technische Details

### Live Prijsberekening

```typescript
const calculateLivePrice = (
  startedAt: Date,
  basePrice: number,
  pricePerMinute: number,
  estimatedDistanceKm: number,
  pricePerKm: number,
  waitingCost: number
) => {
  const now = new Date();
  const elapsedMinutes = (now.getTime() - startedAt.getTime()) / 60000;
  
  const timePrice = elapsedMinutes * pricePerMinute;
  const distancePrice = estimatedDistanceKm * pricePerKm; // Blijft geschat
  
  return {
    basePrice,
    timePrice,
    distancePrice, // Schatting tot voltooiing
    waitingCost,
    total: basePrice + timePrice + distancePrice + waitingCost,
    elapsedMinutes: Math.floor(elapsedMinutes),
    elapsedSeconds: Math.floor((elapsedMinutes % 1) * 60),
  };
};
```

### Realtime Channel Setup

```typescript
useEffect(() => {
  if (!rideId) return;
  
  const channel = supabase
    .channel(`ride-${rideId}`)
    .on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'rides',
      filter: `id=eq.${rideId}`,
    }, (payload) => {
      setRide(payload.new);
    })
    .subscribe();
  
  return () => {
    supabase.removeChannel(channel);
  };
}, [rideId]);
```

## Bestanden Overzicht

| Actie | Bestand | Beschrijving |
|-------|---------|--------------|
| Nieuw | `src/components/rides/RideMeter.tsx` | Herbruikbare meter component |
| Nieuw | `src/hooks/useActiveRideRealtime.ts` | Realtime subscription hook |
| Update | `src/components/rides/CustomerRideCard.tsx` | RideMeter integratie |
| Update | `src/components/rides/RideCard.tsx` | RideMeter integratie |
| Update | `src/hooks/useCustomerRides.ts` | Extra velden in query |
| Migratie | SQL | Enable realtime op rides table |

## Edge Cases

- **Geen started_at**: Als de rit `in_progress` is maar `started_at` mist, toon "Bezig..." zonder meter
- **Offline**: Meter blijft tikken lokaal; bij reconnect synct de database
- **Voltooide rit**: Meter stopt, toont finale prijs en duur
- **Lange ritten**: Timer schaalt naar HH:MM:SS na 1 uur

## Performance

- Timer gebruikt `setInterval` van 1 seconde (minimale CPU impact)
- Supabase realtime channel is efficiënter dan polling
- Bestaande 30s poll blijft als fallback voor gemiste events

