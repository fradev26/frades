

## Plan: Volgende shift-indicator + paarse-slot ritten zichtbaar voor alle chauffeurs

### Overzicht
Twee wijzigingen:
1. **Volgende shift tonen** in de dagplanning — de eerstvolgende persoonlijke shift (exclusief paarse/gedeelde slots) wordt als informatiekaart getoond
2. **Ritten in paarse vakken** zichtbaar maken voor alle chauffeurs van hetzelfde voertuig (ze zijn dit al, want `useDriverRides` filtert op `vehicle_id`, niet op `driver_id`)

### Analyse paarse slots & ritten

Ritten worden al gefilterd op `vehicle_id` in `useDriverRides` — **alle chauffeurs van hetzelfde voertuig zien dezelfde ritten**. Dit is correct en hoeft niet te wijzigen. Ritten geboekt in paarse (gedeelde) tijdvakken zijn dus al zichtbaar voor iedereen.

### Wijzigingen

**1. Nieuw hook: `src/hooks/useNextDriverShift.ts`**

Een hook die de volgende persoonlijke shift berekent:
- Haalt de availability op van de huidige chauffeur (`useDriverAvailability`)
- Haalt de availability op van alle chauffeurs op hetzelfde voertuig (`useVehicleDriversAvailability`)
- Bouwt een `GridState` per chauffeur vanuit de `driver_availability` records
- Gebruikt `filterPersonalGrid()` uit `shiftDetection.ts` om paarse (gedeelde) uren uit te filteren
- Gebruikt `detectShifts()` om shifts te vinden in het persoonlijke grid
- Berekent de eerstvolgende shift op basis van huidige dag + tijd
- Retourneert: `{ nextShiftDay, nextShiftStart, nextShiftEnd, hoursUntilShift }` of `null`

**2. `src/components/driver/tabs/DayPlanningTab.tsx` — Shift-indicator toevoegen**

Onder de stats-grid (regel 132), vóór de active ride banner:
- Toon een compacte `Alert` met de volgende shift info
- Voorbeeld: "📅 Volgende shift: Woensdag 08:00 – 16:00 (over 14u)"
- Als de chauffeur momenteel in een shift zit: "🟢 Huidige shift: 08:00 – 16:00"
- Paarse/gedeelde uren worden niet meegeteld

**3. `src/i18n/locales/nl/driver.json` — Vertalingen**
- `shift.nextShift`: "Volgende shift"
- `shift.currentShift`: "Huidige shift"
- `shift.hoursUntil`: "over {{hours}}u"
- `shift.noShiftPlanned`: "Geen shifts ingepland"

### Technische details

De `GridState` wordt opgebouwd door `driver_availability` records (recurring, `is_available=true`) om te zetten naar `"dayOfWeek-hour": true` entries. Vervolgens wordt `filterPersonalGrid` toegepast om uren waar **alle** chauffeurs beschikbaar zijn (= paars) te verwijderen. De resterende uren zijn de persoonlijke shifts. `detectShifts()` groepeert opeenvolgende uren tot shifts met start/eind. De volgende shift wordt bepaald door de huidige `dayOfWeek` + `hour` te vergelijken met de shifts in weekvolgorde.

### Bestanden

| Bestand | Actie |
|---------|-------|
| `src/hooks/useNextDriverShift.ts` | Nieuw — hook voor volgende persoonlijke shift |
| `src/components/driver/tabs/DayPlanningTab.tsx` | Shift-indicator UI toevoegen |
| `src/i18n/locales/nl/driver.json` | Nieuwe shift-vertalingen |
| `src/i18n/locales/en/driver.json` | Engelse vertalingen |
| `src/i18n/locales/de/driver.json` | Duitse vertalingen |

