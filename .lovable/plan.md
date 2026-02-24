

# Gantt-tijdlijn per voertuig in de Admin Kalender

## Wat wordt gebouwd
Een derde weergavemodus "Tijdlijn" naast de bestaande "Lijst" en "Kaart" views in de admin kalender. De tijdlijn toont een horizontale as van 00:00–24:00 met per voertuig een rij. Ritten worden als gekleurde blokken weergegeven, inclusief buffer-tijd (lichter gekleurd). Klikken op een blok opent het toewijzingsdialoog. Niet-toegewezen ritten worden apart getoond.

```text
Tijdlijn - 24 februari 2026
         05:00  06:00  07:00  08:00  09:00  10:00 ...
1-ABC-123 |████████|░░|      |██████████████|░░|
1-DEF-456 |             |████████████|░░|
Geen wagen|        |████|
```

- Donker blok = rit (pickup_location -> dropoff_location)
- Licht/gestreept deel = 15min buffer
- Rode rand = conflict (overlappende blokken op dezelfde rij)
- Tooltip bij hover: tijden, locaties, chauffeur

## Technische aanpak

### 1. Nieuw component: `VehicleTimelineView.tsx`
- Props: `rides: RideWithDetails[]`, `vehicles: VehicleWithDriver[]`, `onRideClick: (ride) => void`
- Groepeert ritten per `vehicle_id` (+ een rij voor ritten zonder voertuig)
- Berekent de zichtbare tijdrange (06:00–22:00 standaard, uitgebreid als er ritten buiten vallen)
- Rendert horizontale tijdblokken puur met CSS/Tailwind (geen externe library)
- Elk blok wordt gepositioneerd met `left` en `width` als percentage van de tijdas
- Conflict-detectie: als twee blokken op dezelfde rij overlappen, krijgen ze een rode rand

### 2. Wijziging: `AdminCalendar.tsx`
- `viewMode` state uitbreiden met `"timeline"` als derde optie
- Een derde knop "Tijdlijn" (met `GanttChart` of `LayoutList` icoon) toevoegen aan de view-toggle
- Bij `viewMode === "timeline"` rendert het de `VehicleTimelineView` component
- De bestaande `vehicles` data en `todayRides` data worden doorgegeven

### 3. Bestanden

| Bestand | Actie |
|---------|-------|
| `src/components/admin/VehicleTimelineView.tsx` | Nieuw |
| `src/pages/admin/AdminCalendar.tsx` | Wijzigen (view toggle + render) |

### 4. Geen database-wijzigingen nodig
De data komt uit de bestaande `useRidesByDate` hook die al `vehicle` relatie-data bevat. De `calendar_entries` trigger houdt alles in sync maar voor de frontend-weergave gebruiken we de rides direct (consistent met de andere views).

