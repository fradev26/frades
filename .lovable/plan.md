

## Plan: Intelligente Planning Assistent voor Beschikbaarheidspagina

Dit transformeert de huidige eenvoudige beschikbaarheidsgrid naar een slim planningsinstrument met real-time inzichten, waarschuwingen en optimalisatiesuggesties.

---

### Architectuur

Nieuwe bestanden:
- `src/lib/shiftDetection.ts` — Pure utility: shift detectie, rusttijden, statistieken, validatie
- `src/components/admin/availability/DriverStatsPanel.tsx` — Samenvattingspanel per chauffeur
- `src/components/admin/availability/WeeklyOverviewTable.tsx` — Overzichtstabel alle chauffeurs
- `src/components/admin/availability/SuggestionPanel.tsx` — Slimme suggesties
- `src/components/admin/availability/QuickActions.tsx` — Snelactie-knoppen

Gewijzigde bestanden:
- `src/components/admin/VehicleAvailabilityGrid.tsx` — Visuele waarschuwingen, tooltips, rest-visualisatie
- `src/pages/admin/AdminAvailability.tsx` — Layout met nieuwe secties

---

### 1. Shift Detection Engine (`src/lib/shiftDetection.ts`)

Pure, herbruikbare logica — geen React afhankelijkheden.

```text
Input:  GridState (Record<string, boolean>)
Output: Shift[], RestPeriod[], DriverStats

Shift = { dayOfWeek, startHour, endHour, duration }
RestPeriod = { afterDay, afterHour, beforeDay, beforeHour, durationHours }
DriverStats = { totalHours, shiftCount, shortestRest, longestRest, hoursPerDay, warnings[] }
```

Regels:
- Opeenvolgende geselecteerde uren = 1 shift
- Gap > 1 uur = nieuwe shift
- Rusttijden berekend tussen shifts (ook cross-day van Zo→Ma)
- Waarschuwingen: rust < 11u (rood), shift > 10u (oranje), week > 50u (geel)

### 2. Driver Stats Panel (boven grid)

Toont voor geselecteerde chauffeur:
- Totaal geplande uren + capaciteitsindicator (`42u / 45u`)
- Aantal shifts
- Kortste rustperiode (rood highlight bij < 11u)
- Langste rustperiode
- Per-dag verdeling (compact: Ma 8u, Di 6u, ...)

Kleurindicator capaciteit:
- Groen: < 90% van 45u max
- Geel: 90-100%
- Rood: > 100%

Updates real-time bij elke grid wijziging.

### 3. Visuele Waarschuwingen in Grid

Bestaande `getCellStyle` uitbreiden:
- Rode rand op cellen waar rust < 11u (eerste/laatste uur van aangrenzende shifts)
- Oranje tint bij shifts > 10u
- Tooltip bij hover op shift-cellen: "Shift: 06:00–14:00 (8u) | Rust hierna: 12u"
- Grijze label-blokken tussen shifts die rusttijd tonen

### 4. Weekly Overview Table (onder grid)

Compacte tabel met alle chauffeurs van het voertuig:

| Chauffeur | Uren | Shifts | Kortste rust | Status |
|-----------|------|--------|-------------|--------|
| Jan       | 42u  | 5      | 7u          | ⚠️     |
| Piet      | 38u  | 4      | 12u         | ✅     |

Klikken op rij selecteert die chauffeur in het grid.

### 5. Suggestiepanel (regel-gebaseerd)

Analyseert alle chauffeurs en toont:
- "Jan heeft maar 7u rust tussen Do en Vr — verplaats shift"
- "Piet heeft nog 7u capaciteit beschikbaar"  
- "Combineer 2 korte shifts op woensdag"

Regels:
- Max 45u/week
- Min 11u rust tussen shifts
- Uren balanceren over chauffeurs

### 6. Quick Action Knoppen

Bovenaan pagina naast titel:
- **Conflicten detecteren** — Scant en highlight problemen
- **Uren balanceren** — Suggereert verschuivingen voor gelijkmatige verdeling
- **Optimaliseer planning** — Combineert bovenstaande

### 7. UX Verbeteringen in Grid

- Hover tooltip via `title` attribuut of Tooltip component
- Dubbelklik op cel selecteert hele shift (alle opeenvolgende uren)
- Rusttijden visueel: lichtgrijze blokken met "12u rust" label tussen shifts
- Smooth transitions bij state changes

### 8. Drag & Drop Tussen Chauffeurs

Shift-selectie: dubbelklik markeert een shift als "drag source"
- Dropdown/button verschijnt: "Verplaats naar [andere chauffeur]"
- Bij verplaatsing: herberekening van stats voor beide chauffeurs
- Instant validatie feedback (rode/groene indicator)

---

### Implementatievolgorde

1. `shiftDetection.ts` — kernlogica (alle andere features hangen hiervan af)
2. `DriverStatsPanel` + integratie in grid component
3. Visuele waarschuwingen in grid (borders, tooltips)
4. `WeeklyOverviewTable`
5. `SuggestionPanel` + `QuickActions`
6. Drag & drop shift verplaatsing
7. UX polish (dubbelklik, smooth updates)

### Bestanden overzicht

| Bestand | Actie |
|---------|-------|
| `src/lib/shiftDetection.ts` | Nieuw — kernlogica |
| `src/components/admin/availability/DriverStatsPanel.tsx` | Nieuw |
| `src/components/admin/availability/WeeklyOverviewTable.tsx` | Nieuw |
| `src/components/admin/availability/SuggestionPanel.tsx` | Nieuw |
| `src/components/admin/availability/QuickActions.tsx` | Nieuw |
| `src/components/admin/VehicleAvailabilityGrid.tsx` | Uitbreiden — warnings, tooltips, rest viz, drag&drop |
| `src/pages/admin/AdminAvailability.tsx` | Uitbreiden — layout met nieuwe panels |

