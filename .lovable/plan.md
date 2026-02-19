

# Premium Airport Service: Ophalen + Meer Luchthavens

## Wat wordt aangepast

### 1. Richting-keuze: Naar of Van de luchthaven
Een toggle wordt toegevoegd waarmee de klant kiest tussen:
- **Naar de luchthaven** (huidige standaard, vaste prijs)
- **Ophalen van de luchthaven** (2,25x de vaste prijs)

De prijs in het selectiemenu en de bevestigingsknop past zich automatisch aan op basis van de gekozen richting.

### 2. Meer luchthavens toevoegen
Huidige luchthavens: Brussels (€175), Eindhoven (€195), Dusseldorf (€295).

Nieuwe luchthavens (prijzen gebaseerd op afstand vanaf Gent):

| Luchthaven | Naar | Ophalen (2,25x) |
|---|---|---|
| Antwerpen (Deurne) | €145 | €326 |
| Brussel-Charleroi (CRL) | €195 | €439 |
| Lille Lesquin | €175 | €394 |
| Luxembourg Findel | €395 | €889 |
| Amsterdam Schiphol | €395 | €889 |
| Paris CDG | €595 | €1.339 |
| Paris Orly | €620 | €1.395 |

De bestaande luchthavens blijven ongewijzigd.

### 3. Automatische prijsweergave
Zodra een luchthaven geselecteerd wordt, toont het formulier direct de correcte prijs (inclusief richting-multiplier en eventuele Corporate Premium korting).

### 4. Edge Function aanpassen
De `create-business-ride` functie ontvangt een nieuw veld `airport_direction` ("to" of "from") en past de 2,25x multiplier toe op de opgeslagen prijs wanneer het een ophaalrit betreft.

---

## Technische Details

### Database migratie
Nieuwe rijen in `business_bookings_config` voor de 7 extra luchthavens (type `airport_flat_rate`).

### Gewijzigde bestanden

| Bestand | Wijziging |
|---|---|
| `src/pages/business/BusinessBooking.tsx` | Richting-toggle (naar/van) toevoegen; prijsberekening aanpassen met 2,25x multiplier; UI tonen van ophaal-prijs |
| `supabase/functions/create-business-ride/index.ts` | `airport_direction` veld accepteren; prijs vermenigvuldigen met 2,25 bij "from"; notes bijwerken |

### Geen wijzigingen nodig aan
- `RideTypeSelector.tsx` (subtitle "Vanaf €175" blijft correct)
- Database schema (bestaande kolommen volstaan)

