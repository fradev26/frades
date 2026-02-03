
# Plan: Preferences Pagina Redesign en Chauffeur Integratie

## Samenvatting
Dit plan redesignt de Preferences pagina volledig naar het ontwerp uit de screenshots, met tabs voor "Favorite Locations" en "Music Preferences", en zorgt ervoor dat chauffeurs de voorkeuren van hun klanten kunnen zien bij het ophalen.

---

## Onderdeel 1: Database Aanpassingen

### Nieuwe kolom toevoegen
De `customer_preferences` tabel heeft een nieuwe kolom nodig:
- `driver_communication` (TEXT): "talkative" of "quiet"
- `music_genres` (TEXT[]): Array van geselecteerde muziekgenres

### RLS Policy voor Chauffeurs
Chauffeurs moeten de preferences kunnen zien van klanten wiens ritten aan hen zijn toegewezen:

```text
Policy: "Drivers can view preferences of their assigned customers"
  ON customer_preferences FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM rides r
      JOIN drivers d ON d.id = r.driver_id
      WHERE r.customer_id = customer_preferences.user_id
      AND d.profile_id = auth.uid()
    )
  )
```

---

## Onderdeel 2: Preferences Pagina Redesign

### Nieuwe UI Structuur
Gebaseerd op de screenshots:

```text
+-----------------------------------------------+
|  Preferences                                  |
|  Manage your ride preferences                 |
+-----------------------------------------------+
| [Favorite Locations]  [Music Preferences]     | <- Tabs
+-----------------------------------------------+

Tab 1: Favorite Locations
+-----------------------------------------+
|                           [+ Add Location]|
|                                          |
|     (pin icon)                           |
|  No favorite locations yet               |
|  Add your frequently visited locations   |
|                                          |
|     [+ Add Your First Location]          |
+-----------------------------------------+

Tab 2: Music Preferences
+-----------------------------------------+
|  Driver Communication                    |
|  How would you prefer your driver to     |
|  interact during the ride?               |
|                                          |
|  [Talkative] [Quiet]                     |
+-----------------------------------------+
|  Music Preferences                       |
|  Select your preferred music genres      |
|                                          |
|  [No Music] [Pop]     [Rock]             |
|  [Jazz]     [Classical] [Hip Hop]        |
|  [Electronic] [Country] [R&B]            |
+-----------------------------------------+
```

### Componenten

**Nieuwe bestanden:**
- `src/components/preferences/FavoriteLocationsTab.tsx`
- `src/components/preferences/MusicPreferencesTab.tsx`
- `src/components/preferences/LocationCard.tsx`
- `src/components/preferences/AddLocationDialog.tsx`

**Bestand: `src/pages/portal/Preferences.tsx`**
- Volledige redesign met Tabs component
- Integratie met Supabase voor opslaan/laden preferences
- Realtime opslaan bij wijzigingen

### Favorite Locations Tab Features
- Lijst van opgeslagen locaties met label (bijv. "Thuis", "Werk")
- Toevoegen/verwijderen van locaties
- Empty state met call-to-action
- Adres input met autocomplete (hergebruik AddressAutocomplete component)

### Music Preferences Tab Features
- Driver Communication selectie (Talkative/Quiet) als twee klikbare kaarten
- Music Genres als grid van selecteerbare kaarten (multi-select)
- Genres: No Music, Pop, Rock, Jazz, Classical, Hip Hop, Electronic, Country, R&B
- Visuele feedback bij selectie (border highlight)

---

## Onderdeel 3: Chauffeur View Update

### Uitbreiding Ride Interface
Voeg customer preferences toe aan de Ride interface:

```text
interface Ride {
  ...existing fields
  customerPreferences?: {
    driverCommunication: "talkative" | "quiet" | null;
    musicGenres: string[];
    silentRide: boolean;
  }
}
```

### Uitbreiding RideCard Component
Toon preferences in de RideCard wanneer beschikbaar:

```text
+------------------------------------------+
| [Avatar] Jan de Vries     [Quiet] [14:30]|
+------------------------------------------+
| (pin) Ophalen: Amsterdam Centraal    [->]|
| (pin) Afzetten: Schiphol Airport     [->]|
+------------------------------------------+
| Voorkeuren:                              |
| [VolumeX] Stille rit  [Music] Pop, Jazz  |
+------------------------------------------+
| €45.00                    [Accepteren]   |
+------------------------------------------+
```

**Bestand: `src/components/rides/RideCard.tsx`**
- Nieuwe sectie voor preferences onder locaties
- Iconen voor communicatievoorkeur
- Tags voor muziekgenres

### Data Fetching in Chauffeur Page
**Bestand: `src/pages/Chauffeur.tsx`**
- Fetch customer_preferences wanneer ritten geladen worden
- Join met rides op customer_id

---

## Technische Details

### Database Migratie SQL
```text
-- Nieuwe kolommen toevoegen
ALTER TABLE customer_preferences
ADD COLUMN driver_communication TEXT,
ADD COLUMN music_genres TEXT[] DEFAULT '{}';

-- RLS policy voor chauffeurs
CREATE POLICY "Drivers can view assigned customer preferences"
  ON customer_preferences FOR SELECT
  TO authenticated
  USING (
    public.is_driver() AND
    EXISTS (
      SELECT 1 FROM rides r
      JOIN drivers d ON d.id = r.driver_id
      WHERE r.customer_id = customer_preferences.user_id
      AND d.profile_id = auth.uid()
    )
  );
```

### Favorite Location Type
```text
interface FavoriteLocation {
  id: string;
  label: string;       // "Thuis", "Werk", etc.
  address: string;     // Volledig adres
  lat?: number;
  lng?: number;
}
```

### Styling
- Tabs: Rounded pill-style met lichtgrijze achtergrond
- Selecteerbare kaarten: Border highlight bij selectie
- Knoppen: Zwart met witte tekst (taxi variant)
- Empty state: Gecentreerd met icoon en CTA

---

## Gewijzigde Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/pages/portal/Preferences.tsx` | Volledige redesign |
| `src/components/rides/RideCard.tsx` | Preferences sectie toevoegen |
| `src/pages/Chauffeur.tsx` | Data fetching met preferences |

## Nieuwe Bestanden

| Bestand | Beschrijving |
|---------|--------------|
| `src/components/preferences/FavoriteLocationsTab.tsx` | Locaties beheren |
| `src/components/preferences/MusicPreferencesTab.tsx` | Muziek/communicatie voorkeuren |
| `src/components/preferences/AddLocationDialog.tsx` | Dialog voor locatie toevoegen |

---

## Beveiliging

- RLS policies zorgen dat chauffeurs alleen preferences zien van HUN toegewezen klanten
- Klanten kunnen alleen hun eigen preferences bewerken
- Admins behouden volledige toegang voor support doeleinden
