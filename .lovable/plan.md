
# Plan: Redesign Activity Page met Ride Management

## Samenvatting
Dit plan redesignt de Activity pagina volledig naar het ontwerp uit de screenshots, met tabs voor "Planned Rides" en "Past Rides", lege states met iconen, en functionaliteit voor het wijzigen, annuleren en herboeken van ritten. Er worden ook testritten toegevoegd om de functionaliteit te demonstreren.

---

## Onderdeel 1: UI Redesign volgens Screenshots

### Nieuwe Layout Structuur

```text
+-----------------------------------------------+
|              Ride Activity                     |
|    Overview of your planned and past trips     |
+-----------------------------------------------+
| [Calendar] Planned Rides (2) | [Clock] Past Rides (1) |
+-----------------------------------------------+

TAB: Planned Rides (met ritten)
+-----------------------------------------------+
| RIDE CARD                                      |
| 15 Feb 2026 - 14:30                           |
| [green dot] Amsterdam Centraal                |
| [primary dot] Schiphol Airport                |
| Price: EUR 45.00 | Status: Confirmed          |
|                                               |
| [Edit] [Cancel] (if >24h)                     |
+-----------------------------------------------+

TAB: Past Rides (met ritten)  
+-----------------------------------------------+
| RIDE CARD                                      |
| 10 Jan 2026 - 09:00 (Completed)               |
| [green dot] Rotterdam CS                       |
| [primary dot] Eindhoven Airport               |
| Price: EUR 85.00                               |
|                                               |
| [Rebook This Ride]                            |
+-----------------------------------------------+

EMPTY STATE: Planned Rides
+-----------------------------------------------+
|            [Car Icon in circle]               |
|                                               |
|          No upcoming rides                     |
|    Book your first ride to get started        |
|                                               |
|            [Book a Ride]                      |
+-----------------------------------------------+

EMPTY STATE: Past Rides
+-----------------------------------------------+
|           [Clock Icon in circle]              |
|                                               |
|            No past rides                       |
|   Your completed rides will appear here       |
|                                               |
+-----------------------------------------------+
```

---

## Onderdeel 2: Ride Management Functionaliteit

### Wijzigen van Ritten (Gratis)
- Klanten kunnen geplande ritten wijzigen
- Wijzigbare velden: pickup locatie, dropoff locatie, datum/tijd
- Wijziging is gratis (geen extra kosten)
- Implementatie via Edit dialog met formulier

### Annuleren van Ritten (24u regel)
- Annulering mogelijk tot 24 uur voor pickup tijd
- Visuele indicator toont hoeveel tijd er nog over is
- Na 24u wordt de annuleer-knop uitgeschakeld met tooltip uitleg
- Bij annulering: status update naar "cancelled"

### Herboeken van Ritten
- Beschikbaar voor voltooide ritten (Past Rides)
- "Rebook This Ride" knop kopieert route naar booking wizard
- Pre-fills: pickup locatie, dropoff locatie, voertuig type
- Alleen datum/tijd moet opnieuw worden gekozen

---

## Onderdeel 3: Test Ritten voor Demo

### Mock Data Structuur
Voeg testritten toe om de UI te demonstreren:

```text
PLANNED RIDES:
1. Amsterdam Centraal -> Schiphol Airport
   - Datum: 15 Feb 2026, 14:30
   - Prijs: EUR 45.00
   - Status: pending (wachtend op chauffeur)
   
2. Rotterdam Blaak -> Utrecht Centraal
   - Datum: 20 Feb 2026, 09:00
   - Prijs: EUR 65.00
   - Status: accepted (chauffeur toegewezen)

PAST RIDES:
1. Den Haag CS -> Amsterdam Zuid
   - Datum: 5 Jan 2026, 16:00
   - Prijs: EUR 55.00
   - Status: completed
   
2. Eindhoven Airport -> Maastricht
   - Datum: 28 Dec 2025, 11:30
   - Prijs: EUR 95.00
   - Status: completed
```

---

## Onderdeel 4: Component Architectuur

### Nieuwe Componenten

| Component | Beschrijving |
|-----------|--------------|
| `CustomerRideCard.tsx` | Ride card voor klanten met edit/cancel/rebook acties |
| `EditRideDialog.tsx` | Dialog voor het wijzigen van rit details |
| `CancelRideDialog.tsx` | Bevestigingsdialog voor annulering met 24u check |
| `RebookRideDialog.tsx` | Bevestigingsdialog voor herboeken |

### Bestaande Componenten Hergebruik
- `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent` voor navigatie
- `Button` met taxi variant voor CTAs
- `Badge` voor status indicatie
- `Dialog` voor modals

---

## Onderdeel 5: CustomerRideCard Component

### Visuele Structuur

```text
+------------------------------------------+
| [Date Badge] 15 Feb 2026                 |
+------------------------------------------+
| [Clock] 14:30              [Status Badge]|
+------------------------------------------+
| (green) Amsterdam Centraal               |
| (primary) Schiphol Airport               |
+------------------------------------------+
| EUR 45.00     [Edit] [Cancel] / [Rebook] |
+------------------------------------------+
```

### Props Interface

```text
interface CustomerRideCardProps {
  ride: {
    id: string;
    pickupLocation: string;
    dropoffLocation: string;
    pickupTime: string;
    price: number;
    status: "pending" | "accepted" | "in_progress" | "completed" | "cancelled";
  };
  variant: "planned" | "past";
  onEdit?: (ride) => void;
  onCancel?: (id: string) => void;
  onRebook?: (ride) => void;
}
```

### 24-uur Annulerings Logica

```text
function canCancel(pickupTime: string): boolean {
  const pickup = new Date(pickupTime);
  const now = new Date();
  const hoursUntilPickup = (pickup.getTime() - now.getTime()) / (1000 * 60 * 60);
  return hoursUntilPickup > 24;
}
```

---

## Onderdeel 6: Edit Ride Dialog

### Formulier Velden
- Pickup locatie (met AddressAutocomplete)
- Dropoff locatie (met AddressAutocomplete)
- Datum (DatePicker)
- Tijd (TimePicker)

### Validatie
- Pickup tijd moet in de toekomst liggen
- Locaties mogen niet leeg zijn

---

## Technische Details

### File Changes

| Bestand | Wijziging |
|---------|-----------|
| `src/pages/portal/Activity.tsx` | Volledige redesign met tabs en ride management |
| `src/components/rides/CustomerRideCard.tsx` | Nieuw - Customer-facing ride card |
| `src/components/rides/EditRideDialog.tsx` | Nieuw - Edit rit dialog |
| `src/components/rides/CancelRideDialog.tsx` | Nieuw - Cancel bevestiging |

### Styling Specificaties
- Tabs: Full-width met `bg-muted` achtergrond
- Empty state iconen: `w-16 h-16 rounded-full bg-muted`
- Ride cards: Subtiele border, geen overdreven shadows
- Status badges: Kleurcodering consistent met RideCard component

### Status Configuratie

```text
const STATUS_CONFIG = {
  pending: { 
    label: "Waiting for driver", 
    className: "bg-yellow-100 text-yellow-700" 
  },
  accepted: { 
    label: "Driver assigned", 
    className: "bg-blue-100 text-blue-700" 
  },
  in_progress: { 
    label: "In progress", 
    className: "bg-primary/10 text-primary" 
  },
  completed: { 
    label: "Completed", 
    className: "bg-green-100 text-green-700" 
  },
  cancelled: { 
    label: "Cancelled", 
    className: "bg-red-100 text-red-700" 
  }
};
```

---

## Data Flow

### Planned Rides Filtering
```text
plannedRides = rides.filter(ride => 
  ride.status !== 'completed' && 
  ride.status !== 'cancelled' &&
  new Date(ride.pickup_time) > new Date()
);
```

### Past Rides Filtering
```text
pastRides = rides.filter(ride => 
  ride.status === 'completed' || 
  new Date(ride.pickup_time) <= new Date()
);
```

---

## UX Overwegingen

1. **Duidelijke feedback**: Toast notificaties bij wijzigen/annuleren
2. **Confirmatie dialogs**: Voorkom per ongeluk annuleren
3. **Tijd indicator**: Toon "nog X uur om te annuleren" wanneer relevant
4. **Responsive design**: Cards stacken op mobile
5. **Loading states**: Skeleton loaders tijdens data fetch
