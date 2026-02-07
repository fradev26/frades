
# Plan: Driver App Redesign met 4 Tabs

## Overzicht

Een complete herontwerp van de chauffeur-applicatie met een moderne bottom-navigation structuur. De app krijgt 4 hoofdtabs: **Dagplanning**, **Weekplanning**, **Omzet** en **Profiel**. De belangrijkste nieuwe functie is een geintegreerde taximeter voor straatritten (klanten die niet vooraf geboekt hebben).

---

## Tab Structuur

```text
┌─────────────────────────────────────────────────────────────────┐
│                        HEADER (logo + status)                    │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│                         TAB CONTENT                              │
│                                                                  │
├─────────────────────────────────────────────────────────────────┤
│  📅 Dag    │  📆 Week   │  💰 Omzet   │  👤 Profiel             │
│  planning  │  planning  │             │                          │
└─────────────────────────────────────────────────────────────────┘
```

---

## Tab 1: Dagplanning

### Functionaliteit
- Overzicht van alle ritten van vandaag (pending, accepted, in_progress, completed)
- Actieve rit banner met live taximeter
- Wachttijd timer functionaliteit
- **NIEUW**: Straattaxi-modus met standalone taximeter

### Straattaxi Meter (Nieuwe Feature)
Een aparte "Start Straatrit" knop waarmee chauffeurs direct een taximeter kunnen starten voor klanten die op straat een taxi roepen:

```text
┌─────────────────────────────────────────────┐
│ 🚕 STRAATRIT                     [Start]   │
├─────────────────────────────────────────────┤
│ Start een rit voor klanten zonder boeking  │
│                                             │
│ ┌─────────────────────────────────────────┐ │
│ │          ⏱️ 00:00:00                    │ │
│ │                                         │ │
│ │    Startprijs:      €5,00               │ │
│ │    Tijd:            €0,00               │ │
│ │    ─────────────────────                │ │
│ │    TOTAAL:          €5,00               │ │
│ └─────────────────────────────────────────┘ │
│                                             │
│ [Stop & Afrekenen]                          │
└─────────────────────────────────────────────┘
```

De taximeter:
- Berekent automatisch de prijs volgens de pricing_config instellingen
- Toont real-time prijsopbouw (startprijs + tijd + optioneel afstand)
- Slaat de rit op in de database bij voltooiing
- Ondersteunt nacht/weekend toeslagen automatisch

### Componenten
- **Status Toggle**: Online/Offline/Pauze status
- **GPS Tracker**: Locatie synchronisatie
- **Geplande Ritten**: Lijst met pending/accepted ritten
- **Actieve Rit**: Banner met live meter
- **Voltooide Ritten**: Overzicht van vandaag

---

## Tab 2: Weekplanning

### Functionaliteit
- Wekelijks overzicht met alle ingeplande ritten
- Responsive: grid op desktop, accordion op mobiel
- Week navigatie (vorige/volgende)
- Werkuren instellen grid (beschikbaarheid)

### UI Elementen
- Week navigatie header
- Dag-voor-dag overzicht
- Collapsible werkuren sectie
- Totaal aantal ritten per week

---

## Tab 3: Omzet

### Functionaliteit
- **Periode selectie**: Vandaag / Week / Maand
- **KPI Cards**: Totale omzet, Aantal ritten, Gemiddelde per rit
- **Voltooide ritten lijst**
- **Dagontvangsten Upload**: Geintegreerde screenshot upload voor externe omzet (UBER etc.)

### Layout
```text
┌─────────────────────────────────────────────┐
│ [Vandaag] [Week] [Maand]                    │
├─────────────────────────────────────────────┤
│ ┌──────┐  ┌──────┐  ┌──────┐                │
│ │€850  │  │  12  │  │€70,83│                │
│ │Omzet │  │Ritten│  │ Gem. │                │
│ └──────┘  └──────┘  └──────┘                │
├─────────────────────────────────────────────┤
│ Voltooide Ritten                            │
│ ├─ Gent → Kortrijk        €45,00  14:30    │
│ ├─ Kortrijk → Brussel     €85,00  12:15    │
│ └─ ...                                      │
├─────────────────────────────────────────────┤
│ 📊 Dagontvangsten                           │
│ Upload je UBER/externe omzet                │
│ [€____] [Screenshot] [Opslaan]              │
└─────────────────────────────────────────────┘
```

---

## Tab 4: Profiel

### Functionaliteit
- Profielfoto/avatar
- Persoonlijke gegevens (naam, email, telefoon)
- Rijbewijs nummer
- Voertuig informatie
- Rating en statistieken
- Uitloggen knop

---

## Technische Implementatie

### Nieuwe Bestanden

| Bestand | Beschrijving |
|---------|-------------|
| `src/components/driver/DriverBottomNav.tsx` | Bottom navigation component |
| `src/components/driver/tabs/DayPlanningTab.tsx` | Dagplanning tab content |
| `src/components/driver/tabs/WeekPlanningTab.tsx` | Weekplanning tab content |
| `src/components/driver/tabs/EarningsTab.tsx` | Omzet tab content |
| `src/components/driver/tabs/ProfileTab.tsx` | Profiel tab content |
| `src/components/driver/StreetRideMeter.tsx` | Standalone taximeter voor straatritten |
| `src/hooks/useStreetRide.ts` | Hook voor straatrit management |

### Wijzigingen Bestaande Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/pages/Chauffeur.tsx` | Complete herschrijving met tabs structuur |
| `src/App.tsx` | Verwijder losse driver routes, alles in hoofdpagina |

---

## Straatrit Taximeter - Detail Design

### Database
Straatritten worden opgeslagen als normale rides met:
- `customer_name`: "Straatrit"
- `pickup_location`: Optioneel in te vullen of "Straatrit"
- `dropoff_location`: Optioneel in te vullen of "Straatrit"
- `booking_mode`: "street" (nieuw)

### Prijsberekening
De taximeter gebruikt exact dezelfde prijslogica als normale ritten:
- `base_price` uit pricing_config
- `price_per_minute` voor tijdberekening
- Nacht/weekend toeslagen worden automatisch toegepast
- Wachttijd kan optioneel worden toegevoegd

### Flow
1. Chauffeur tikt "Start Straatrit"
2. Timer start, prijs wordt live berekend
3. Chauffeur kan optioneel locaties invoeren
4. Bij "Stop" wordt de rit opgeslagen met definitieve prijs
5. Rit verschijnt in dagplanning als "Voltooid"

---

## UI/UX Details

### Bottom Navigation Design
- Fixed aan onderkant van scherm
- 4 tabs met icoon + label
- Actieve tab gemarkeerd met primary kleur
- Badge voor aantal pending ritten op Dagplanning tab

### Header (Vereenvoudigd)
- Logo links
- Status indicator (online/offline/pauze) in midden
- Kenteken + uitloggen rechts

### Responsive
- Bottom nav altijd zichtbaar op mobiel
- Tabs content scrollt onafhankelijk
- Grid layouts passen aan schermgrootte

---

## Implementatie Volgorde

1. **Structuur**: Nieuwe tab componenten aanmaken
2. **Bottom Nav**: Navigation component bouwen
3. **Dagplanning**: Bestaande logica verplaatsen + straatmeter toevoegen
4. **Weekplanning**: DriverScheduleView + DriverAvailabilityGrid integreren
5. **Omzet**: DriverEarnings + DailyReceiptUpload combineren
6. **Profiel**: DriverProfile logica verplaatsen
7. **Straatmeter**: Nieuwe taximeter component + hook
8. **Cleanup**: Losse pages verwijderen, routes updaten
