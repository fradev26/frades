

## Plan: Positioneringstijd tonen in agenda-weergaven

### Probleem
De `calendar_entries` blokkeren nu correct inclusief hub-reistijd, maar de UI-componenten tonen dit niet:
- **Admin Tijdlijn** (`VehicleTimelineView`): blokken starten op `pickup_time` en gebruiken alleen `estimated_duration_minutes` — de positioneringstijd is onzichtbaar
- **Driver Detail Dialog** (`ScheduleRideDetailDialog`): toont geen positioneringstijd
- **Driver Rides Hook**: haalt `travel_time_from_previous` niet op

### Wijzigingen

#### 1. `useDriverRides.ts` & `useDriverRidesForWeek.ts` — Veld toevoegen
Voeg `travel_time_from_previous` toe aan de select-query en het `DriverRide` interface.

#### 2. `VehicleTimelineView.tsx` — Positioneringsblok tonen
Pas het `TimelineBlock` aan: voeg `travelMinutes` toe uit `ride.travel_time_from_previous`. Render drie segmenten per rit:
- **Oranje/amber blok**: positioneringstijd (hub → pickup)
- **Blauw/primary blok**: ritduur
- **Licht blok**: 15 min buffer

Het startpunt verschuift naar links met `travelMinutes`. De tooltip toont "Positionering: X min". De legenda krijgt een extra item.

#### 3. `ScheduleRideDetailDialog.tsx` — Positioneringstijd tonen
Voeg een regel toe in de ride details grid: "Aanrijdtijd: X min" met een auto-icoon, alleen als `travel_time_from_previous > 0`.

#### 4. `ScheduleRideCard.tsx` — Subtiele indicator
Toon een klein label "↗ Xmin aanrijden" onder de prijs als er positioneringstijd is.

### Visueel resultaat (Admin Tijdlijn)
```text
|  [=====]  [████████████]  [░░░░]  |
   amber      primary        buffer
   positio-   rit             15min
   nering
```

