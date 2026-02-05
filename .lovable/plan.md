

# Plan: Ingeplande Ritten in Chauffeur Uurrooster

## Samenvatting

Dit plan breidt de chauffeur beschikbaarheidspagina (`/chauffeur/availability`) uit met een weergave van ingeplande ritten. Chauffeurs kunnen hun wekelijkse werkuren bekijken én zien welke ritten er gepland staan binnen die uren.

---

## Huidige Situatie

| Aspect | Status |
|--------|--------|
| Beschikbaarheidsrooster | ✅ Wekelijks rooster met 24/7 grid |
| Ritten ophalen | ✅ `useDriverRides` hook haalt ritten op |
| Ritten in rooster tonen | ❌ Niet geïmplementeerd |
| Kalender-view per week | ❌ Alleen wekelijks patroon, geen specifieke data |

---

## Technische Aanpak

### Nieuwe Functionaliteit

De bestaande beschikbaarheidspagina wordt uitgebreid met een tweede tab of sectie die een kalender-weergave toont met ingeplande ritten.

```text
┌─────────────────────────────────────────────────────────────┐
│ Mijn Beschikbaarheid                                         │
├─────────────────────────────────────────────────────────────┤
│ [Werkuren instellen]  [📅 Mijn Planning]                     │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│   ← Week 6 (3-9 feb 2026) →                                 │
│                                                             │
│   Ma 3      Di 4      Wo 5      Do 6      Vr 7      ...    │
│  ┌──────┐  ┌──────┐  ┌──────┐  ┌──────┐  ┌──────┐          │
│  │      │  │      │  │09:30 │  │      │  │14:00 │          │
│  │      │  │      │  │Zavent│  │      │  │Gent  │          │
│  │      │  │      │  │→Gent │  │      │  │→Bruss│          │
│  │      │  │      │  │€89   │  │      │  │€45   │          │
│  └──────┘  └──────┘  └──────┘  └──────┘  └──────┘          │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

---

## Implementatie Details

### 1. Nieuwe Component: `DriverScheduleView.tsx`

Een kalender-view die de huidige week toont met:
- Weeknavigatie (vorige/volgende week)
- Ingeplande ritten per dag
- Klikbare ritkaarten met details

```typescript
// src/components/driver/DriverScheduleView.tsx
interface DriverScheduleViewProps {
  driverId: string;
}

// - Toont week-overzicht met dagen als kolommen
// - Haalt ritten op via useDriverRides hook
// - Groepeert ritten per dag
// - Compacte weergave met ophaal/afzet locaties
```

### 2. Uitbreiding `DriverAvailability.tsx` Pagina

Tabs toevoegen voor twee weergaven:

```typescript
<Tabs defaultValue="schedule">
  <TabsList>
    <TabsTrigger value="schedule">
      <CalendarDays /> Mijn Planning
    </TabsTrigger>
    <TabsTrigger value="hours">
      <Clock /> Werkuren Instellen
    </TabsTrigger>
  </TabsList>
  
  <TabsContent value="schedule">
    <DriverScheduleView driverId={currentDriver.id} />
  </TabsContent>
  
  <TabsContent value="hours">
    <DriverAvailabilityGrid driverId={currentDriver.id} />
  </TabsContent>
</Tabs>
```

### 3. Uitbreiding `useDriverRides.ts` Hook

Nieuwe filter-functie voor week-gebaseerde queries:

```typescript
// Bestaande hook uitbreiden met week-filtering
export const useDriverRidesForWeek = (weekStart: Date) => {
  // Haalt ritten op voor specifieke week
  // Filter: pickup_time >= weekStart AND pickup_time < weekEnd
};
```

### 4. Compact Ritkaartje voor Schedule

Kleinere versie van RideCard speciaal voor kalender-view:

```typescript
// src/components/driver/ScheduleRideCard.tsx
interface ScheduleRideCardProps {
  ride: DriverRide;
  onClick?: () => void;
}

// Compacte weergave:
// - Tijd (09:30)
// - Ophaallocatie (kort)
// - Bestemming (kort)
// - Prijs badge
// - Status indicator
```

---

## Bestanden

### Nieuwe bestanden

| Bestand | Functie |
|---------|---------|
| `src/components/driver/DriverScheduleView.tsx` | Week-kalender met ritten |
| `src/components/driver/ScheduleRideCard.tsx` | Compacte ritkaart voor kalender |

### Aangepaste bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/pages/driver/DriverAvailability.tsx` | Tabs toevoegen voor schedule/werkuren |
| `src/hooks/useDriverRides.ts` | Week-filter functie toevoegen |

---

## UI/UX Design

### Week-navigatie
- Pijlen om tussen weken te navigeren
- Huidige dag visueel gemarkeerd
- Week-nummer en datumbereik tonen

### Ritkaart in kalender
- Compacte hoogte voor meerdere ritten per dag
- Kleurcode per status:
  - Geel: Wachtend/Pending
  - Blauw: Geaccepteerd
  - Groen: In progress
  - Grijs: Voltooid

### Beschikbare uren overlay
- Achtergrondkleur tonen voor beschikbare uren
- Niet-beschikbare uren in grijs/gedempt

---

## Technische Stappen

| # | Stap | Beschrijving |
|---|------|--------------|
| 1 | Hook uitbreiden | `useDriverRidesForWeek` functie toevoegen |
| 2 | ScheduleRideCard | Compacte ritkaart component bouwen |
| 3 | DriverScheduleView | Week-kalender met ritweergave |
| 4 | Pagina updaten | Tabs toevoegen aan DriverAvailability pagina |
| 5 | Styling | Responsive design voor mobile en desktop |

---

## Voordelen

| Aspect | Verbetering |
|--------|-------------|
| Overzicht | Chauffeurs zien direct welke ritten gepland staan |
| Planning | Makkelijker week vooruit kijken |
| Gebruiksvriendelijk | Alles op één pagina: werkuren én ritten |
| Real-time | Automatisch verversing (30 seconden) |

