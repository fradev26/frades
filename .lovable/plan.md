
# Plan: Admin Beoordelingen Dashboard

## Overzicht

Voeg een nieuwe admin sectie toe waar alle klantbeoordelingen kunnen worden bekeken, gefilterd en beheerd. Admins kunnen ongegronde of ongepaste reviews verwijderen.

## Wat wordt er gebouwd

### Nieuwe Admin Pagina: Beoordelingen
Een overzichtelijke pagina met:
- Statistieken bovenaan (gemiddelde rating, totaal aantal beoordelingen, verdeling per sterren)
- Filtermogelijkheden (op rating, datum, chauffeur)
- Lijst met alle beoordelingen inclusief klant- en ritinformatie
- Verwijderknop per beoordeling met bevestigingsdialoog

### Navigatie Integratie
- Nieuwe menu-item "Beoordelingen" in de admin sidebar met Star-icoon
- Route: `/admin/ratings`

## Gebruikerservaring

### Overzicht Pagina
```
┌─────────────────────────────────────────────────────────────┐
│ Beoordelingen                                               │
│ Beheer klantfeedback en beoordelingen                       │
├─────────────────────────────────────────────────────────────┤
│ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐         │
│ │ 4.9 ★    │ │ 156      │ │ 142      │ │ 12       │         │
│ │ Gem.     │ │ Totaal   │ │ 5 sterren│ │ < 4 ster │         │
│ └──────────┘ └──────────┘ └──────────┘ └──────────┘         │
├─────────────────────────────────────────────────────────────┤
│ [Alle ratings ▼] [Alle chauffeurs ▼] [Deze maand ▼]         │
├─────────────────────────────────────────────────────────────┤
│ ★★★★★  Jan de Vries                      14 jan 2026  [🗑]  │
│ "Uitstekende service, zeer vriendelijk"                     │
│ Chauffeur: Pieter | Route: Brussel → Antwerpen              │
├─────────────────────────────────────────────────────────────┤
│ ★★★☆☆  Lisa Janssen                      12 jan 2026  [🗑]  │
│ "Chauffeur was iets te laat"                                │
│ Chauffeur: Thomas | Route: Gent → Leuven                    │
└─────────────────────────────────────────────────────────────┘
```

### Verwijderen Flow
1. Admin klikt op verwijder-icoon
2. Bevestigingsdialoog verschijnt met beoordelingsdetails
3. Na bevestiging wordt de beoordeling verwijderd
4. Chauffeur-rating wordt automatisch herberekend (bestaande trigger)

## Technische Implementatie

### 1. Nieuwe Hook: useAdminRatings

**Bestand:** `src/hooks/useAdminRatings.ts`

Functionaliteit:
- Ophalen van alle beoordelingen met klant- en ritgegevens
- Filteren op rating, chauffeur, periode
- Delete mutation voor het verwijderen van beoordelingen
- Statistieken berekenen (gemiddelde, verdeling)

Query structuur:
```typescript
interface RatingWithDetails {
  id: string;
  rating: number;
  feedback: string | null;
  created_at: string;
  ride_id: string;
  customer: {
    full_name: string | null;
    email: string;
  };
  ride: {
    pickup_location: string;
    dropoff_location: string;
    pickup_time: string;
  };
  driver: {
    profile: {
      full_name: string | null;
    };
  } | null;
}
```

### 2. Nieuwe Component: RatingsTable

**Bestand:** `src/components/admin/RatingsTable.tsx`

Features:
- Statistieken grid bovenaan
- Filter controls (rating, chauffeur, periode)
- Lijst met rating cards
- Verwijder-functionaliteit met AlertDialog
- PDF export mogelijkheid

Styling:
- Consistent met bestaande RidesTable en CustomerTable
- Sterren visualisatie met kleuren (5 sterren = groen, 1-2 = rood)
- Feedback tekst in italic
- Compacte weergave van klant- en ritinfo

### 3. Nieuwe Pagina: AdminRatings

**Bestand:** `src/pages/admin/AdminRatings.tsx`

Simpele wrapper rond RatingsTable met AdminLayout.

### 4. Wijzigingen in Bestaande Bestanden

**AdminSidebar.tsx**
- Toevoegen menu-item "Beoordelingen" met Star-icoon
- Route: `/admin/ratings`

**App.tsx**
- Nieuwe protected route voor `/admin/ratings`

**useRideRating.ts**
- Toevoegen `useDeleteRating` mutation voor admin verwijdering

## Database

De bestaande RLS policies zijn al correct:
- Admins kunnen alle ratings beheren (ALL policy met `is_admin()`)
- Geen databasewijzigingen nodig

De bestaande `update_driver_rating` trigger herberekent automatisch de chauffeur-rating wanneer een beoordeling wordt verwijderd.

## Stappen Implementatie

| Stap | Beschrijving |
|------|--------------|
| 1 | Hook `useAdminRatings.ts` aanmaken met queries en delete mutation |
| 2 | Component `RatingsTable.tsx` bouwen met filters en lijst |
| 3 | Pagina `AdminRatings.tsx` aanmaken |
| 4 | Sidebar updaten met nieuw menu-item |
| 5 | Route toevoegen in App.tsx |
| 6 | Delete mutation toevoegen aan useRideRating.ts |

## UI Componenten

### RatingsTable Elementen
- **Stats Grid**: 4 kolommen met KPI's
- **Filters**: Select dropdowns voor rating/chauffeur/periode
- **Rating Cards**: Compacte kaarten met sterren, feedback, metadata
- **Delete Dialog**: AlertDialog met bevestiging

### Visuele Feedback
- 5 sterren: Groene badge
- 4 sterren: Gele badge  
- 1-3 sterren: Rode badge
- Lege feedback: "Geen feedback gegeven" in muted tekst
