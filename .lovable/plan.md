

## Plan: Correcte Frades-rit toewijzing per chauffeur

### Probleem
1. **Quick Booking toewijzing**: Wanneer een chauffeur via de `QuickBookRideSheet` (FAB knop in de driver app) een rit inplant, wordt de `driver_id` automatisch bepaald door `findAvailableDriver()` op basis van de geselecteerde wagen. Als meerdere chauffeurs aan dezelfde wagen gekoppeld zijn (of door beschikbaarheid), wordt mogelijk de verkeerde chauffeur toegewezen.
2. **Wijzigen vanuit rittenoverzicht**: Het rittenoverzicht (`/admin/rides`) heeft al een bewerk-knop met chauffeur-selectie via `RideEditDialog`, maar gebruikt vertraagde invalidatie en het is voor admin niet duidelijk wanneer je de chauffeur ná voltooiing nog kan wijzigen. We willen daarnaast direct een snelle "Chauffeur wijzigen" actie in de rij.

### Oplossing

**1. Driver eigenaar bij Quick Booking** (`supabase/functions/create-direct-ride/index.ts` + `QuickBookRideSheet.tsx`)
- Voeg een nieuw optioneel veld `bookingDriverId` toe aan de `DirectRideRequest` interface.
- `QuickBookRideSheet` stuurt `driver.id` mee als `bookingDriverId`.
- In de edge function: als `bookingDriverId` is meegegeven, gebruik die direct als `assignedDriverId` (skip `findAvailableDriver`). Anders gedrag onveranderd.

**2. Snelle chauffeur-wissel in rittenoverzicht** (`src/components/admin/RidesTable.tsx`)
- Voeg een inline `Select` toe in elke rij voor "Chauffeur" (vervangt de read-only tekst op desktop). Wijziging triggert direct `useUpdateRide` met de nieuwe `driver_id`.
- Werkt voor alle ritstatussen (ook completed) zodat admin foutieve toewijzingen achteraf kan corrigeren.
- Bestaande "Bewerken" dialog blijft beschikbaar voor uitgebreidere wijzigingen.

### Bestanden
| Bestand | Wijziging |
|---|---|
| `supabase/functions/create-direct-ride/index.ts` | Accepteer `bookingDriverId`, gebruik als directe override voor `assignedDriverId` |
| `src/components/driver/QuickBookRideSheet.tsx` | Stuur `bookingDriverId: driver.id` mee in `invoke` body |
| `src/components/admin/RidesTable.tsx` | Inline chauffeur-Select per rij die direct `useUpdateRide` aanroept |

### Resultaat
- Een chauffeur die zelf een quick booking inplant wordt automatisch eigenaar van die rit → omzet wordt correct aan hem toegekend in het leaderboard.
- Admin kan in het rittenoverzicht met één klik een rit aan een andere chauffeur toewijzen om foutieve historische toewijzingen recht te zetten.

