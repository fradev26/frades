
# Live Locatie Map op Wagenstablad

Een interactieve kaart toevoegen aan de admin wagenpagina die de real-time locatie van online chauffeurs toont.

## Wat wordt er gebouwd

- Een kaartweergave bovenaan de wagenpagina die alle online chauffeurs met hun huidige GPS-positie toont
- Elke chauffeur wordt weergegeven als een marker op de kaart met naam en status
- De kaart ververst automatisch elke 30 seconden (via de bestaande `useOnlineDriversLocations` hook)
- Standaard gecentreerd op Gent (51.0543, 3.7174) - de actieve hub locatie
- Wanneer er geen chauffeurs online zijn, wordt een melding getoond

## Technische aanpak

### 1. Leaflet kaartbibliotheek installeren
- `leaflet` en `react-leaflet` als dependencies toevoegen
- `@types/leaflet` voor TypeScript support

### 2. Nieuw component: `src/components/admin/VehicleLocationMap.tsx`
- Gebruikt `react-leaflet` met OpenStreetMap tiles (gratis, geen API key nodig)
- Haalt data op via de bestaande `useOnlineDriversLocations()` hook uit `src/hooks/useDriverLocation.ts`
- Toont markers voor elke online chauffeur met popup (naam, laatst bijgewerkt)
- Kaart hoogte: ~350px in een Card component
- Lege state: melding "Geen chauffeurs online" wanneer er geen data is

### 3. Integratie in `src/pages/admin/AdminVehicles.tsx`
- De kaart-Card wordt ingevoegd tussen de waarschuwing voor wagens zonder chauffeur en de wagenparklijst
- Titel: "Live Locaties" met een MapPin icoon

### Bestaande code die hergebruikt wordt
- `useOnlineDriversLocations()` hook - haalt al online chauffeurs op met lat/lng, naam en status (ververst elke 30 sec)
- Hub locatie Gent als standaard kaartcentrum
