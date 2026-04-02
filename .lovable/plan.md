

## Plan: Fix paarse vakken in "Alle chauffeurs" view + KPI ratio toevoegen

### Probleem
1. In de "Alle chauffeurs" view (regel 437) wordt de **ongefiltrde** grid doorgegeven aan `DriverStatsPanel` — paarse vakken tellen dus nog mee
2. Er is geen visuele KPI die de verhouding paars/persoonlijk toont

### Wijzigingen

**1. `src/components/admin/VehicleAvailabilityGrid.tsx`** — regel 437
- Filter de grid voor elke chauffeur in de "Alle chauffeurs" loop:
```tsx
grid={filterPersonalGrid(driver.driverId, grids, allDriverIds)}
```

**2. `src/components/admin/VehicleAvailabilityGrid.tsx`** — Nieuwe KPI-sectie
- Boven de driver stats panels, een compacte KPI-rij toevoegen die per chauffeur toont:
  - Totaal uren (raw grid)
  - Persoonlijke uren (gefilterde grid)  
  - Paarse uren (verschil)
  - Ratio persoonlijk/paars als percentage-balk
- Berekend via `useMemo` met de bestaande `grids` en `allDriverIds`

### Visueel ontwerp KPI
```text
┌──────────────────────────────────────────────────────┐
│  📊 Uren Verdeling                                    │
│                                                       │
│  Thomas V.   ██████████░░░░  72u persoonlijk | 32u 🟣 │
│  Jasper D.   ████████░░░░░░  58u persoonlijk | 46u 🟣 │
│  Avry A.     █████████░░░░░  68u persoonlijk | 36u 🟣 │
│                                                       │
│  Totaal paars: 38 vakken (23%)                        │
└──────────────────────────────────────────────────────┘
```

### Bestanden
- `src/components/admin/VehicleAvailabilityGrid.tsx` — fix grid prop + KPI sectie toevoegen

