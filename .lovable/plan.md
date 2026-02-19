
# Business Dashboard: Kleurthema en Copywriting

## Kleurwijziging

Het business portaal gebruikt momenteel een apart donkerblauw/goud thema (`data-theme="business"`). Dit wordt verwijderd zodat het business portaal dezelfde wit-zwart stijl gebruikt als de rest van de site.

### Wat verandert
- Het `data-theme="business"` attribuut wordt verwijderd uit `BusinessLayout.tsx`
- Het donkere themablock in `index.css` wordt verwijderd (regels 72-112)
- De sidebar logo-class `brightness-0 invert` (die het logo wit maakt voor donkere achtergrond) wordt verwijderd zodat het logo zwart blijft op wit
- Sidebar en kaarten gebruiken automatisch het standaard lichte thema

## Copywriting verbeteringen

### BusinessDashboard.tsx
- `rideTypeLabels`: verouderde "Executive Halve Dag" en "Executive Volledige Dag" vervangen door `hourly: "Per Uur"`
- Welkomsttekst: "Welkom terug" wordt persoonlijker, bijv. "Uw overzicht"
- Premium tekst: korter en krachtiger
- KPI-kaarten: subtitels verduidelijken

### BusinessBookings.tsx
- Controleren dat `rideTypeLabels` ook `hourly` bevat (was al bijgewerkt)

## Technische Details

| Bestand | Wijziging |
|---|---|
| `src/index.css` | `[data-theme="business"]` blok verwijderen |
| `src/components/business/BusinessLayout.tsx` | `data-theme="business"` verwijderen |
| `src/components/business/BusinessSidebar.tsx` | `brightness-0 invert` van logo verwijderen |
| `src/pages/business/BusinessDashboard.tsx` | rideTypeLabels updaten, copywriting verbeteren |
