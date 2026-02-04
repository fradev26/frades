

# Plan: Verbeterd Uurrooster Dashboard met Chauffeur Kleuren en Standaard Selectie

## Samenvatting
Dit plan verbetert het beschikbaarheid dashboard zodat:
1. Standaard de laatst bekeken wagen automatisch geselecteerd wordt (via localStorage)
2. Elke chauffeur van de wagen een unieke kleur krijgt in de legenda en het rooster
3. Het rooster visueel de beschikbaarheid per chauffeur weergeeft

## Huidige Situatie
- Een wagen moet handmatig geselecteerd worden
- Bij geen selectie verschijnt een leeg scherm met "Selecteer een wagen"
- Alle beschikbaarheid wordt in één kleur (primary) weergegeven
- Chauffeursnamen worden alleen als tekst getoond

## Nieuwe Situatie

### Visuele Layout

```text
┌─────────────────────────────────────────────────────────────────┐
│  Wagen Beschikbaarheid                                          │
│  [Mercedes E-Klasse (1-ABC-123) ▼] ← Standaard laatst bekeken   │
├─────────────────────────────────────────────────────────────────┤
│  Chauffeurs:                                                    │
│  ●━━ Jan Janssen (blauw)   ●━━ Piet Pietersen (groen)          │
├─────────────────────────────────────────────────────────────────┤
│         Ma    Di    Wo    Do    Vr    Za    Zo                 │
│  00:00  ░░░░  ████  ████  ████  ████  ░░░░  ░░░░               │
│  01:00  ░░░░  ████  ████  ████  ████  ░░░░  ░░░░               │
│  ...                                                            │
│  23:00  ████  ████  ████  ████  ████  ░░░░  ░░░░               │
├─────────────────────────────────────────────────────────────────┤
│  Legenda: ████ Beschikbaar   ░░░░ Niet beschikbaar             │
│  [Opslaan]                                                      │
└─────────────────────────────────────────────────────────────────┘
```

## Technische Aanpak

### 1. Automatische Wagen Selectie (localStorage)
Bij het laden van de pagina:
- Controleer of er een opgeslagen `lastViewedVehicleId` in localStorage staat
- Zo ja, selecteer die wagen automatisch
- Zo nee, selecteer de eerste wagen uit de lijst
- Bij wisselen van wagen, sla de nieuwe selectie op in localStorage

### 2. Chauffeur Kleuren Systeem
Definieer een kleurenpalet voor chauffeurs:
```text
const DRIVER_COLORS = [
  { bg: "bg-blue-500", border: "border-blue-500", label: "Blauw" },
  { bg: "bg-green-500", border: "border-green-500", label: "Groen" },
  { bg: "bg-orange-500", border: "border-orange-500", label: "Oranje" },
  { bg: "bg-purple-500", border: "border-purple-500", label: "Paars" },
  { bg: "bg-pink-500", border: "border-pink-500", label: "Roze" },
  { bg: "bg-cyan-500", border: "border-cyan-500", label: "Cyaan" },
];
```

### 3. Verbeterde Data Ophaling
Momenteel haalt `useVehicleAvailability` alleen de beschikbaarheid van de eerste chauffeur op. Dit wordt uitgebreid om:
- Beschikbaarheid van ALLE chauffeurs per wagen op te halen
- Per slot te tracken welke chauffeur(s) beschikbaar zijn
- Dit te mappen naar kleuren in het grid

### 4. Grid met Kleur-Indicatie
Het grid toont per cel:
- Grijs: niemand beschikbaar
- Enkele kleur: één chauffeur beschikbaar
- Gradient/split: meerdere chauffeurs beschikbaar (gestripte weergave)

## Bestanden die worden aangepast

| Bestand | Wijziging |
|---------|-----------|
| `src/pages/admin/AdminAvailability.tsx` | localStorage logica voor laatst bekeken wagen + auto-selectie eerste wagen |
| `src/components/admin/VehicleAvailabilityGrid.tsx` | Chauffeur kleuren in grid + verbeterde legenda |
| `src/hooks/useVehicleAvailability.ts` | Ophalen beschikbaarheid per chauffeur i.p.v. alleen eerste |

## Implementatie Details

### AdminAvailability.tsx wijzigingen
```text
// Bij laden: check localStorage of selecteer eerste wagen
useEffect(() => {
  if (vehicles.length > 0 && !selectedVehicleId) {
    const lastViewed = localStorage.getItem("lastViewedVehicleId");
    const validVehicle = vehicles.find(v => v.id === lastViewed);
    setSelectedVehicleId(validVehicle?.id || vehicles[0].id);
  }
}, [vehicles]);

// Bij selectie: opslaan in localStorage
const handleSelect = (vehicleId: string | null) => {
  setSelectedVehicleId(vehicleId);
  if (vehicleId) {
    localStorage.setItem("lastViewedVehicleId", vehicleId);
  }
};
```

### VehicleAvailabilityGrid.tsx wijzigingen
- Kleurenpalet toevoegen als constante
- Legenda uitbreiden met chauffeur-specifieke kleuren
- Grid cellen kleuren op basis van welke chauffeur beschikbaar is
- Bij meerdere chauffeurs op hetzelfde tijdstip: gecombineerde weergave

### useVehicleAvailability.ts wijzigingen
- Nieuwe return type die per chauffeur de beschikbaarheid bijhoudt
- `useVehicleDriversAvailability` hook die alle chauffeur slots ophaalt

## Voordelen
1. Geen leeg scherm meer bij openen pagina
2. Direct inzicht welke chauffeur wanneer werkt
3. Makkelijker te herkennen bij overlappende roosters
4. Verbeterde gebruikservaring door onthouden van laatst bekeken wagen

