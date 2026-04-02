

## Plan: Paarse vakken uitsluiten van capaciteitsberekening

### Probleem
Wanneer alle chauffeurs beschikbaar zijn op een tijdvak (paars), tellen die uren mee in de individuele capaciteit van elke chauffeur. De gebruiker wil dat alleen persoonlijke uren meetellen.

### Oplossing

**`src/lib/shiftDetection.ts`** — Nieuwe hulpfunctie:
```typescript
export function filterPersonalGrid(
  driverId: string, 
  grids: Record<string, GridState>, 
  allDriverIds: string[]
): GridState
```
- Loopt door de grid van de chauffeur
- Slaat cellen over waar **alle** chauffeurs beschikbaar zijn
- Retourneert een gefilterde grid met alleen "persoonlijke" uren

**`src/components/admin/VehicleAvailabilityGrid.tsx`**:
- `selectedDriverStats` berekenen op basis van de gefilterde grid (zonder paarse vakken)
- `onGridsChange` callback: gefilterde grids doorgeven zodat `WeeklyOverviewTable`, `SuggestionPanel` en `DriverStatsPanel` ook de juiste data krijgen

**`src/components/admin/availability/DriverStatsPanel.tsx`**:
- Geen wijzigingen nodig — ontvangt al de grid als prop en berekent stats daarop

### Impact
- Capaciteitsindicator toont alleen persoonlijke uren
- Weekoverzicht en suggesties gebruiken persoonlijke uren
- Visuele waarschuwingen (shift-duur, rusttijden) gebaseerd op persoonlijke planning
- De grid-weergave zelf blijft ongewijzigd (paarse cellen blijven zichtbaar)

