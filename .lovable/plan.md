

# Plan: Gastboekingen met Automatische Account & Publieke Ritbeheer

## Samenvatting

Dit plan verbetert de boekingsflow voor gastgebruikers (niet-ingelogd) door:
1. **Automatisch account aanmaken** wanneer een gast boekt met een nieuw emailadres
2. **Wachtwoord reset email sturen** zodat gasten toegang krijgen tot hun account
3. **Publieke ritbeheerpagina** waar klanten via een unieke link hun rit kunnen bekijken, wijzigen of annuleren - zonder in te loggen

## Huidige Situatie

```text
┌─────────────────────────────────────────────────────────────────┐
│  HUIDIGE FLOW                                                    │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Gastgebruiker ──────▶ Boekt rit ──────▶ Betaalt                │
│         │                                      │                │
│         │                                      ▼                │
│         │                              Bevestigingsemail        │
│         │                              (zonder account link)    │
│         │                                      │                │
│         ▼                                      ▼                │
│  PROBLEEM: Geen toegang tot /portal/activity                    │
│  om rit te wijzigen of annuleren!                               │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Gewenste Situatie

```text
┌─────────────────────────────────────────────────────────────────┐
│  NIEUWE FLOW - GASTGEBRUIKER                                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Gastgebruiker ──────▶ Boekt rit ──────▶ Betaalt                │
│         │                                      │                │
│         │                                      ▼                │
│         │                         ┌────────────────────────┐    │
│         │                         │  Bevestigingsemail     │    │
│         │                         │  ────────────────────  │    │
│         │                         │  • Ritdetails          │    │
│         │                         │  • Link: Rit beheren   │    │
│         │                         │  • Link: Account       │    │
│         │                         │    activeren           │    │
│         │                         └────────────────────────┘    │
│         │                                      │                │
│         ▼                                      ▼                │
│  Account automatisch aangemaakt       Kan nu rit beheren via    │
│  (met random wachtwoord)              publieke link OF account  │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Implementatie Aanpak

### 1. Database: Ride Access Token

Voeg een unieke token toe aan ritten waarmee klanten veilig hun rit kunnen bekijken zonder in te loggen:

| Kolom | Type | Beschrijving |
|-------|------|--------------|
| access_token | text | Unieke token voor publieke toegang |

De token wordt automatisch gegenereerd bij het aanmaken van een rit.

### 2. Edge Function Updates

#### 2.1 create-demo-ride & stripe-webhook

Beide edge functions worden uitgebreid om:
- Te controleren of een gebruiker met het opgegeven emailadres al bestaat
- Zo nee: automatisch een account aan te maken met een willekeurig wachtwoord
- Een password reset email te triggeren zodat de klant toegang krijgt
- Een unieke `access_token` te genereren voor de rit

#### 2.2 send-customer-email

De booking confirmation email wordt uitgebreid met:
- Een "Rit Beheren" knop die linkt naar `/manage/[token]`
- Een "Account Activeren" knop die linkt naar de password reset flow
- Duidelijke uitleg dat de klant een account heeft gekregen

### 3. Nieuwe Publieke Ritbeheerpagina

Een nieuwe pagina op `/manage/:token` waar klanten:
- Ritdetails kunnen bekijken
- Datum/tijd kunnen wijzigen
- Locaties kunnen aanpassen
- De rit kunnen annuleren (>24u voor pickup)
- Worden uitgenodigd om hun account te activeren

```text
┌─────────────────────────────────────────────────────────────────┐
│  🔓 /manage/abc123xyz                                           │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  Uw Rit                                                 │    │
│  ├─────────────────────────────────────────────────────────┤    │
│  │                                                         │    │
│  │  📅 Donderdag 6 februari 2026                          │    │
│  │  🕐 14:30                                               │    │
│  │                                                         │    │
│  │  📍 Gent-Sint-Pieters Station                          │    │
│  │      ↓                                                  │    │
│  │  📍 Brussel Nationaal Airport                          │    │
│  │                                                         │    │
│  │  💰 €85,00                                              │    │
│  │                                                         │    │
│  │  Status: ✓ Bevestigd                                   │    │
│  │                                                         │    │
│  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐     │    │
│  │  │ ✏️ Wijzigen │  │ ❌ Annuleren│  │ 🔐 Account  │     │    │
│  │  └─────────────┘  └─────────────┘  │   Activeren │     │    │
│  │                                     └─────────────┘     │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  💡 Activeer uw account voor meer gemak                 │    │
│  │  • Bekijk al uw ritten op één plek                      │    │
│  │  • Bewaar voorkeuren en favoriete locaties              │    │
│  │  • Sneller boeken met opgeslagen gegevens               │    │
│  │                                                         │    │
│  │  [  Account Activeren  ]                                │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### 4. Edge Function: manage-ride

Een nieuwe edge function voor publieke ritbeheer:
- **GET**: Haalt ritdetails op via access_token
- **PATCH**: Wijzigt rit (locaties, tijd)
- **DELETE**: Annuleert rit (met 24u check)

Geen authenticatie vereist - de token zelf is de autorisatie.

### 5. Email Templates Updates

De bevestigingsmail krijgt nieuwe secties:

```text
┌─────────────────────────────────────────────────────────────────┐
│                         FRADES                                   │
│                    Your ride, done right                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  Bedankt voor uw boeking!                                       │
│                                                                  │
│  Beste [Naam],                                                   │
│                                                                  │
│  Uw rit is succesvol geboekt. Hieronder vindt u de details:     │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  📍 Van: Gent-Sint-Pieters                              │    │
│  │  📍 Naar: Brussels Airport                              │    │
│  │  📅 6 februari 2026                                     │    │
│  │  🕐 14:30                                                │    │
│  │  💰 €85,00                                               │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │                                                         │    │
│  │     [ 🔗 Rit Bekijken & Beheren ]                      │    │
│  │                                                         │    │
│  │  Wijzig datum, tijd of locatie - of annuleer kosteloos │    │
│  │  tot 24 uur voor uw rit.                                │    │
│  │                                                         │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐    │
│  │  🔐 NIEUW: Uw account is aangemaakt!                   │    │
│  │                                                         │    │
│  │  We hebben een account voor u aangemaakt met dit       │    │
│  │  emailadres. Activeer uw account om:                   │    │
│  │  • Al uw ritten te bekijken                             │    │
│  │  • Voorkeuren op te slaan                               │    │
│  │  • Sneller te boeken                                    │    │
│  │                                                         │    │
│  │     [ 🔑 Account Activeren ]                           │    │
│  │                                                         │    │
│  └─────────────────────────────────────────────────────────┘    │
│                                                                  │
│  Uw chauffeur wordt binnenkort toegewezen.                      │
│                                                                  │
│  Met vriendelijke groet,                                         │
│  Het FRADES Team                                                 │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

## Bestanden

| Bestand | Actie | Beschrijving |
|---------|-------|--------------|
| Database migratie | Nieuw | Voeg `access_token` kolom toe aan `rides` |
| `supabase/functions/create-demo-ride/index.ts` | Wijzigen | Auto-create user, generate token |
| `supabase/functions/stripe-webhook/index.ts` | Wijzigen | Auto-create user, generate token |
| `supabase/functions/send-customer-email/index.ts` | Wijzigen | Nieuwe email templates met manage links |
| `supabase/functions/manage-ride/index.ts` | Nieuw | Publieke API voor ritbeheer |
| `src/pages/ManageRide.tsx` | Nieuw | Publieke ritbeheerpagina |
| `src/App.tsx` | Wijzigen | Route toevoegen: `/manage/:token` |
| `src/components/rides/EditRideDialog.tsx` | Wijzigen | Nederlandse teksten |

## Database Migratie

```sql
-- Voeg access_token toe aan rides tabel
ALTER TABLE public.rides 
ADD COLUMN IF NOT EXISTS access_token text UNIQUE;

-- Genereer tokens voor bestaande ritten
UPDATE public.rides 
SET access_token = encode(gen_random_bytes(16), 'hex')
WHERE access_token IS NULL;

-- Maak kolom NOT NULL met default
ALTER TABLE public.rides 
ALTER COLUMN access_token SET DEFAULT encode(gen_random_bytes(16), 'hex');

-- Index voor snelle token lookups
CREATE INDEX IF NOT EXISTS idx_rides_access_token ON public.rides(access_token);

-- RLS policy voor publieke toegang via token (in edge function)
-- We gebruiken de service role key in de edge function
```

## Veiligheid

- **Access tokens** zijn 32 karakters hex (128 bits entropy) - praktisch onmogelijk te raden
- Tokens worden nooit in URLs getoond behalve in emails naar de klant
- Edge function `manage-ride` valideert de token voordat gegevens worden getoond
- Wijzigingen triggeren bevestigingsmails naar het gekoppelde emailadres
- Account activatie gaat via Supabase's ingebouwde password reset flow

## Flow Diagram

```text
                    ┌─────────────────┐
                    │ Gast boekt rit  │
                    │ (zonder account)│
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │ Email al in     │
                    │ systeem?        │
                    └────────┬────────┘
                             │
              ┌──────────────┴──────────────┐
              │                             │
     ┌────────▼────────┐           ┌────────▼────────┐
     │ Ja: Link aan    │           │ Nee: Maak user  │
     │ bestaand account│           │ + random pwd    │
     └────────┬────────┘           └────────┬────────┘
              │                             │
              │                    ┌────────▼────────┐
              │                    │ Stuur password  │
              │                    │ reset email     │
              │                    └────────┬────────┘
              │                             │
              └──────────────┬──────────────┘
                             │
                    ┌────────▼────────┐
                    │ Genereer unieke │
                    │ access_token    │
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │ Maak rit aan    │
                    │ in database     │
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │ Stuur booking   │
                    │ confirmation    │
                    │ email met links │
                    └────────┬────────┘
                             │
              ┌──────────────┴──────────────┐
              │                             │
     ┌────────▼────────┐           ┌────────▼────────┐
     │ Klant klikt     │           │ Klant klikt     │
     │ "Rit Beheren"   │           │ "Account        │
     │                 │           │  Activeren"     │
     └────────┬────────┘           └────────┬────────┘
              │                             │
     ┌────────▼────────┐           ┌────────▼────────┐
     │ /manage/[token] │           │ Password reset  │
     │ Publieke pagina │           │ flow            │
     └────────┬────────┘           └────────┬────────┘
              │                             │
     ┌────────▼────────┐           ┌────────▼────────┐
     │ Bekijk/Wijzig/  │           │ Kan nu inloggen │
     │ Annuleer rit    │           │ + portal gebruiken
     └─────────────────┘           └─────────────────┘
```

## Technische Details

### manage-ride Edge Function

```text
GET /manage-ride?token=abc123
  → Returns: { ride details, can_edit, can_cancel }

PATCH /manage-ride
  Body: { token, updates: { pickup_time, pickup_location, ... } }
  → Returns: { success, updated ride }
  → Triggers: booking_updated email

DELETE /manage-ride
  Body: { token }
  → Returns: { success }
  → Triggers: booking_cancelled email
  → Validates: >24h before pickup
```

### Auto User Creation Logic

```text
1. Check: auth.users WHERE email = customer_email
2. If not exists:
   a. Create user via admin API with random password
   b. Send password reset email (via Supabase)
   c. Link customer_id to new user
3. If exists:
   a. Link customer_id to existing user
4. Continue with ride creation
```

### ManageRide.tsx Component

```text
- useParams() → get token from URL
- Fetch ride via manage-ride edge function
- Show ride details in read-only format
- Edit button → opens inline form (similar to EditRideDialog)
- Cancel button → shows confirmation modal
- Account activate button → redirects to password reset
- All actions trigger emails
```

