
# Implementatieplan: TaxiFlow Platform

## Overzicht

Dit plan beschrijft de volledige implementatie van het TaxiFlow taxiplatform met drie hoofdcomponenten: Klantenplatform, Chauffeursapp en Admin Dashboard. Het platform wordt gebouwd met een veilige database-architectuur, rolgebaseerde toegangscontrole en automatische ritplanning.

---

## Fase 1: Database & Authenticatie

### 1.1 Database Schema

Aanmaken van alle benodigde tabellen met de juiste relaties:

```text
+------------------+       +------------------+       +------------------+
|     profiles     |       |    user_roles    |       |     vehicles     |
+------------------+       +------------------+       +------------------+
| id (PK, FK auth) |<------| user_id (FK)     |       | id (PK)          |
| email            |       | role (enum)      |       | license_plate    |
| phone            |       | assigned_by      |       | model            |
| full_name        |       | assigned_at      |       | status           |
| created_at       |       +------------------+       | home_base        |
+------------------+                                  | current_location |
        |                                             +------------------+
        |                                                      |
        v                                                      v
+------------------+       +------------------+       +------------------+
|     drivers      |       |      rides       |       | calendar_entries |
+------------------+       +------------------+       +------------------+
| id (PK)          |       | id (PK)          |       | id (PK)          |
| profile_id (FK)  |<------| driver_id (FK)   |       | vehicle_id (FK)  |
| vehicle_id (FK)  |------>| vehicle_id (FK)  |       | start_time       |
| status           |       | customer_id      |       | end_time         |
| rating           |       | pickup_location  |       | ride_id (FK)     |
| total_rides      |       | dropoff_location |       | buffer_minutes   |
+------------------+       | pickup_time      |       +------------------+
                           | status           |
                           | price            |
                           | silent_ride      |
                           +------------------+
```

**Tabellen:**
- `profiles` - Gebruikersprofielen (gekoppeld aan auth.users)
- `user_roles` - Rollen per gebruiker (admin, driver, customer)
- `vehicles` - Wagens met kenteken, model, status
- `drivers` - Chauffeurprofielen met gekoppelde wagen
- `rides` - Ritten met alle details
- `calendar_entries` - Blokkeren van tijd per wagen
- `pricing_config` - Basisprijzen en toeslagen
- `customer_preferences` - Voorkeuren per klant

### 1.2 Beveiligingsfuncties

Security Definer functies om rollen veilig te controleren:
- `is_admin()` - Controleert of gebruiker admin is
- `is_driver()` - Controleert of gebruiker chauffeur is
- `is_customer()` - Controleert of gebruiker klant is
- `get_driver_id()` - Haalt driver_id op voor huidige gebruiker

### 1.3 Row Level Security (RLS)

Strikte toegangscontrole per tabel:
- **Klanten**: Alleen eigen ritten en voorkeuren zien/bewerken
- **Chauffeurs**: Alleen toegewezen ritten zien/updaten, eigen profiel bewerken
- **Admins**: Volledige toegang tot alle data

### 1.4 Authenticatie

- Login/signup pagina op `/auth`
- Email/wachtwoord authenticatie
- Automatische redirect na inloggen op basis van rol
- Beveiligde routes voor chauffeurs en admins

---

## Fase 2: Backend Logica (Edge Functions)

### 2.1 Prijsberekening

**Edge Function: `calculate-price`**
- Input: pickup locatie, dropoff locatie, datum/tijd
- Berekent afstand en reistijd
- Past prijsformule toe: `basis + (km * km_tarief) + (min * min_tarief) + toeslagen`
- Toeslagen: nachttarief, weekend, luchthaven

### 2.2 Ritplanning

**Edge Function: `book-ride`**
- Validatie van ritgegevens
- Prijsberekening
- Automatische toewijzing eerste beschikbare wagen
- Aanmaken kalenderentry (incl. buffer + reistijd)
- Controle op overlap

### 2.3 Beschikbaarheidscheck

**Edge Function: `check-availability`**
- Controleert alle wagens op beschikbaarheid
- Houdt rekening met bestaande ritten
- Berekent reistijd van vorige locatie
- Retourneert beschikbare tijdslots

---

## Fase 3: Frontend Aanpassingen

### 3.1 Authenticatie Pagina

Nieuwe pagina `/auth` met:
- Login formulier (email/wachtwoord)
- Registratie formulier
- Foutafhandeling
- Redirect naar juiste dashboard na login

### 3.2 Klantenplatform Updates

- Integratie met echte prijsberekening
- Opslaan van voorkeuren (muziek, stille rit)
- Ritgeschiedenis weergave
- Realtime ritstatus tracking

### 3.3 Chauffeursapp Updates

- Ophalen van echte ritdata uit database
- Status updates doorvoeren naar database
- Online/offline toggle
- Statistieken dashboard

### 3.4 Admin Dashboard Updates

- CRUD operaties voor wagens
- CRUD operaties voor chauffeurs
- Ritbeheer met kalenderweergave
- Prijsconfiguratie beheer
- Rol toewijzing voor nieuwe gebruikers

---

## Fase 4: Kalenderlogica

### Beschikbaarheidssysteem

```text
Rit aanvraag                    Kalender Check
     |                               |
     v                               v
+----------+    Bereken    +------------------+
| Gewenste |-------------->| Reistijd van     |
| tijd     |               | vorige locatie   |
+----------+               +------------------+
                                    |
                                    v
                           +------------------+
                           | Buffer tijd      |
                           | (standaard 15min)|
                           +------------------+
                                    |
                                    v
                           +------------------+
                           | Check overlap    |
                           | in kalender      |
                           +------------------+
                                    |
              +---------------------+---------------------+
              |                                           |
              v                                           v
     +----------------+                          +----------------+
     | Beschikbaar    |                          | Niet beschikb. |
     | -> Toewijzen   |                          | -> Volgende    |
     |    wagen       |                          |    wagen       |
     +----------------+                          +----------------+
```

---

## Technische Details

### Database Migratie

SQL migratie bevat:
1. ENUM types voor statussen en rollen
2. Alle tabellen met juiste foreign keys
3. Security definer functies
4. RLS policies per tabel
5. Triggers voor automatische profile aanmaak

### Componenten Structuur

```text
src/
├── components/
│   ├── auth/
│   │   └── AuthForm.tsx
│   ├── admin/
│   │   ├── VehicleManagement.tsx
│   │   ├── DriverManagement.tsx
│   │   ├── RideManagement.tsx
│   │   └── PricingManagement.tsx
│   ├── booking/
│   │   └── BookingForm.tsx (updated)
│   └── rides/
│       └── RideCard.tsx (updated)
├── hooks/
│   ├── useAuth.tsx
│   ├── useRides.tsx
│   └── useVehicles.tsx
├── pages/
│   ├── Auth.tsx (nieuw)
│   ├── Index.tsx (updated)
│   ├── Chauffeur.tsx (updated)
│   └── Admin.tsx (updated)
└── lib/
    └── api.ts
```

### Edge Functions

```text
supabase/functions/
├── calculate-price/
│   └── index.ts
├── book-ride/
│   └── index.ts
└── check-availability/
    └── index.ts
```

---

## Implementatie Volgorde

| Stap | Onderdeel | Beschrijving |
|------|-----------|--------------|
| 1 | Database schema | Alle tabellen, enums, foreign keys |
| 2 | Security functies | Helper functies voor rolcontrole |
| 3 | RLS policies | Toegangscontrole per tabel |
| 4 | Auth pagina | Login/signup functionaliteit |
| 5 | Auth hooks | useAuth hook voor sessie management |
| 6 | Edge functions | Prijsberekening en ritplanning |
| 7 | Klant updates | Integratie met backend |
| 8 | Chauffeur updates | Echte data en status updates |
| 9 | Admin updates | CRUD operaties en beheer |
| 10 | Testen | End-to-end tests van alle flows |

---

## Beveiligingsmaatregelen

- Rollen opgeslagen in aparte `user_roles` tabel (geen privilege escalation)
- Security Definer functies voorkomen recursieve RLS problemen
- JWT validatie in edge functions
- Input validatie met Zod
- Geen gevoelige data in client-side storage
