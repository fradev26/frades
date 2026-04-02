

## Fix: Paarse vakken uitsluiten uit DriverStatsPanel

### Probleem
Op regel 447 van `VehicleAvailabilityGrid.tsx` wordt de **ongefiltrde** grid (`grids[selectedDriverId!]`) doorgegeven aan `DriverStatsPanel`. De `filterPersonalGrid` functie wordt al correct gebruikt voor `selectedDriverStats` (regel 116) en voor `onGridsChange` (regel 99), maar niet voor de `DriverStatsPanel` prop.

### Oplossing

**`src/components/admin/VehicleAvailabilityGrid.tsx`** — regel 447:
- Verander `grid={grids[selectedDriverId!]}` naar de gefilterde personal grid
- Gebruik de reeds berekende `selectedDriverStats` of bereken de filtered grid inline via `filterPersonalGrid`

Concreet:
```tsx
// Was:
grid={grids[selectedDriverId!]}

// Wordt:
grid={filterPersonalGrid(selectedDriverId!, grids, allDriverIds)}
```

### Impact
- Eén regel wijziging
- Capaciteitsindicator, shift-telling en waarschuwingen in het stats-paneel tellen alleen persoonlijke uren

