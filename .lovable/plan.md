

# Plan: Klantbeoordelingssysteem na Rit

## Overzicht

Bouw een eenvoudig en snel beoordelingssysteem dat klanten na afloop van een rit de mogelijkheid geeft om hun ervaring te beoordelen. Het systeem is ontworpen om in minder dan 30 seconden volledig ingevuld te zijn.

## Gebruikerservaring

### Flow
1. **Na voltooide rit**: Klant ontvangt een e-mail met beoordelingslink
2. **In de Activity pagina**: Bij afgeronde ritten zonder beoordeling verschijnt een "Beoordeel" knop
3. **Beoordelingsformulier**: Simpele dialoog met:
   - 5-sterren rating (grote klikbare sterren)
   - Optioneel: één korte feedback vraag
   - Verstuurknop

### UI Design (matching bestaande stijl)
- Fullscreen dialoog op mobiel, centered modal op desktop
- Grote touch-targets voor sterren (minimaal 48px)
- Minimale tekst, focus op visuele interactie
- Animatie feedback bij sterren selectie

## Technische Implementatie

### 1. Database Wijzigingen

**Nieuwe tabel: `ride_ratings`**

| Kolom | Type | Beschrijving |
|-------|------|--------------|
| id | uuid | Primary key |
| ride_id | uuid | Foreign key naar rides (unique) |
| customer_id | uuid | Foreign key naar profiles |
| driver_id | uuid | Foreign key naar drivers |
| rating | integer | 1-5 sterren |
| feedback | text | Optionele korte feedback |
| created_at | timestamp | Aanmaakdatum |

**RLS Policies:**
- Klanten kunnen alleen hun eigen ratings lezen/aanmaken
- Admins kunnen alle ratings zien
- Drivers kunnen ratings voor hun ritten zien

**Database trigger:**
- Na nieuwe rating: update gemiddelde rating op driver tabel

### 2. Frontend Componenten

**Nieuwe bestanden:**

```text
src/components/ratings/
├── RatingDialog.tsx        # Hoofdbeoordelingsdialoog
├── StarRating.tsx          # Herbruikbare sterren component
└── RatingPrompt.tsx        # Inline prompt in ride card
```

**RatingDialog.tsx** - Simpele 2-stappen flow:
```
┌─────────────────────────────────┐
│         Hoe was uw rit?         │
│                                 │
│     ★  ★  ★  ★  ★              │
│    (grote klikbare sterren)     │
│                                 │
│  Wilt u nog iets delen?         │
│  ┌─────────────────────────┐    │
│  │ Optionele feedback...    │    │
│  └─────────────────────────────┘│
│                                 │
│      [ Verstuur Beoordeling ]   │
└─────────────────────────────────┘
```

**StarRating.tsx** - Interactieve sterren:
- Touch-friendly (56px touch targets)
- Hover state op desktop
- Animatie bij selectie
- Visuele feedback met fill/outline

### 3. Hooks

**`src/hooks/useRideRating.ts`**
- `useSubmitRating()` - Mutation om rating te versturen
- `useRideRating(rideId)` - Check of rit al beoordeeld is
- `useDriverAverageRating(driverId)` - Gemiddelde rating ophalen

### 4. Integratie Punten

**Activity.tsx (portal/Activity)**
- CustomerRideCard aanpassen om "Beoordeel" knop te tonen voor voltooide ritten zonder rating
- Bij klik opent RatingDialog

**CustomerRideCard.tsx**
- Nieuwe prop: `hasRating?: boolean`
- Nieuwe prop: `onRate?: (ride) => void`
- Conditionele weergave van rating badge of "Beoordeel" knop

**E-mail systeem uitbreiden**
- Nieuwe email type: `rating_request`
- Bevat directe link naar rating pagina: `/rate/{ride_id}`

### 5. Nieuwe Route

**`/rate/:rideId`** - Dedicated rating pagina
- Toont ritgegevens
- RatingDialog component
- Na succesvolle beoordeling: redirect naar Activity met succes melding

### 6. E-mail Template

Na voltooide rit wordt een e-mail verstuurd met:
- Korte samenvatting van de rit
- Prominente "Beoordeel uw rit" knop
- Link vervalt niet (maar kan maar één keer gebruikt worden)

## Stappen Implementatie

| Stap | Beschrijving |
|------|--------------|
| 1 | Database migratie: `ride_ratings` tabel + RLS policies + trigger |
| 2 | StarRating.tsx component bouwen |
| 3 | RatingDialog.tsx component bouwen |
| 4 | useRideRating hook implementeren |
| 5 | CustomerRideCard uitbreiden met rating functionaliteit |
| 6 | Activity.tsx integreren met rating dialoog |
| 7 | RatePage.tsx voor directe links vanuit e-mail |
| 8 | E-mail template `rating_request` toevoegen |
| 9 | Homepage trust badge updaten met live data |

## UX Optimalisaties

### Snelheid (< 30 seconden)
- **1 klik** om sterren te selecteren (5 sec)
- **Optioneel** feedback veld - kan overgeslagen worden (0-15 sec)
- **1 klik** om te versturen (5 sec)
- Totaal: ~10-25 seconden

### Mobiel-vriendelijk
- Grote touch targets (56px sterren)
- Geen scroll nodig
- Thumb-zone optimalisatie

### Motivatie verhogen
- Korte bedanktekst na beoordeling
- "Uw feedback helpt ons verbeteren" messaging

## Data Gebruik

De verzamelde ratings worden gebruikt voor:
1. **Homepage**: Live 4.9★ weergave gebaseerd op echte data
2. **Driver Dashboard**: Chauffeurs zien hun eigen gemiddelde rating
3. **Admin Dashboard**: Overzicht van alle ratings en trends

