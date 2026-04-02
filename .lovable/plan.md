

## Plan: Prijsberekening en conflictcontrole bij Quick Book (chauffeur)

### Overzicht
Wanneer een chauffeur via de FAB-knop een rit manueel toevoegt, wordt nu de route berekend zodra ophaal- en bestemmingsadres zijn ingevuld. Dit geeft een live prijsindicatie en controleert automatisch op conflicten met bestaande ritten van het voertuig.

### Wijzigingen

**1. `src/components/driver/QuickBookRideSheet.tsx` — Prijsberekening + conflictcheck toevoegen**

- **Route berekenen**: Gebruik `useRouteCalculation` met pickup/dropoff coördinaten om afstand en duur te bepalen
- **Prijsberekening**: Gebruik `useServerPriceCalculation` met de route-data om een live prijs te tonen
- **MapKit token**: Gebruik `useMapKitToken` voor accurate Apple Maps routeberekening
- **Prijsweergave**: Onder de adressen een kaartje tonen met afstand, geschatte duur en berekende prijs (of "Berekenen..." loader)
- **Prijs meesturen**: Bij submit de berekende prijs, afstand en duur meegeven aan `create-direct-ride`

**Conflictdetectie:**
- Na route-berekening: haal bestaande ritten op voor het voertuig van de chauffeur (`useDriverRides`)
- Bouw een tijdelijke `RideForConflict` object van de nieuwe rit en controleer met `useConflictDetection.checkConflictBetweenRides()` tegen de eerstvolgende en voorgaande rit
- Bij conflict: toon een oranje `Alert` met waarschuwing: "⚠️ Mogelijke overlap met rit om HH:MM — er is slechts X minuten marge"
- Blokkeer submit niet, maar geef duidelijke visuele waarschuwing

**UI-structuur toevoeging (onder adressen):**
```
┌─────────────────────────────┐
│ 📍 12,3 km · 18 min        │
│ 💰 €45,50 incl. BTW        │
│ ⚠️ Overlap met rit 14:30   │  ← alleen bij conflict
│    Slechts 5 min marge      │
└─────────────────────────────┘
```

**2. `src/i18n/locales/nl/driver.json` — Nieuwe vertalingen**
- `quickBook.calculatingPrice`: "Prijs berekenen..."
- `quickBook.estimatedPrice`: "Geschatte prijs"
- `quickBook.distance`: "Afstand"
- `quickBook.duration`: "Geschatte duur"
- `quickBook.conflictWarning`: "Mogelijke overlap met rit om {{time}}"
- `quickBook.conflictMargin`: "Slechts {{minutes}} min marge"
- `quickBook.noConflict`: "Geen conflicten gevonden"

### Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/components/driver/QuickBookRideSheet.tsx` | Route + prijs + conflict logica en UI |
| `src/i18n/locales/nl/driver.json` | Nieuwe quickBook vertalingen |

### Technische details

- `useRouteCalculation` triggert automatisch bij wijziging pickup/dropoff coördinaten
- `useServerPriceCalculation` debounced (300ms) de prijsberekening op basis van route-resultaat
- Conflictcheck vergelijkt de nieuwe rit met de chronologisch aangrenzende ritten (vorige en volgende) via `checkConflictBetweenRides` uit `useConflictDetection`
- De berekende prijs, afstand en duur worden meegestuurd bij submit zodat de rit correct wordt opgeslagen

