## Doel

Frades wettelijk verplicht (taxidecreet 2020) om elke bezoldigde rit realtime te registreren in **Chiron** (Vlaamse overheid). Bij **rit gestart** (`in_progress`) en **rit afgerond** (`completed`) sturen we automatisch een JSON-bericht via OAuth naar de Chiron-API.

We starten op de **acceptatieomgeving** met **KBO 1022876282**. Zodra de 5 testritten doorkomen, schakelen we via één secret om naar productie.

## Wat we bouwen

### 1. Edge function `send-chiron-ride`
Eén centrale functie voor zowel `vertrek` als `aankomst`.

Stappen:
1. Input: `ride_id` + `event_type` (`vertrek` of `aankomst`).
2. Rit ophalen uit `rides` (join `vehicles.license_plate` + `drivers.license_number`).
3. Idempotentie-check: als er al een succesvolle log voor deze (ride, event) bestaat → skip.
4. OAuth access token via Client ID + Secret (Basic Auth) bij `/oauth/token`. Token in geheugen cachen tot expiratie.
5. JSON-bericht opbouwen volgens Chiron-schema (zie veldmapping).
6. POST naar `/chiron/taxirit` met `Authorization: Bearer <token>`.
7. Response loggen in `chiron_logs` (success/error + payload + http status).
8. CORS + `verify_jwt = false` (wordt aangeroepen vanuit DB-trigger via `pg_net`).

URL's worden bepaald door secret `CHIRON_ENV`:
- `acceptance` → `https://mow-acc.api.vlaanderen.be`
- `production` → `https://mow.api.vlaanderen.be`

### 2. Database-trigger op `rides`
Nieuwe trigger `notify_chiron_ride()` op UPDATE van `status`:
- → `in_progress`: roept edge function aan met `event_type = "vertrek"`.
- → `completed`: roept edge function aan met `event_type = "aankomst"`.

Pattern identiek aan bestaande `notify_customer_ride_completed` (`net.http_post`).

### 3. Logtabel `chiron_logs`
Voor traceability + retry/debug:
- `id`, `ride_id`, `event_type` (vertrek/aankomst), `request_payload` jsonb, `response_payload` jsonb, `http_status` int, `success` bool, `error_message` text, `created_at`.
- Unieke index op `(ride_id, event_type)` waar `success = true` → garandeert idempotentie.
- RLS: alleen admins lezen.

### 4. Secrets (runtime)
- `CHIRON_CLIENT_ID` — door jou aan te leveren
- `CHIRON_CLIENT_SECRET` — door jou aan te leveren
- `CHIRON_ENV` = `acceptance` (later → `production`)
- `CHIRON_KBO_NUMMER` = `1022876282`
- `CHIRON_KBO_NAAM` = `Frades Chauffeurs Service`

### 5. Admin UI (klein)
Kolom "Chiron" op `/admin/rides` met ✅/❌ per status (vertrek/aankomst) + tooltip met laatste foutboodschap uit `chiron_logs`. Plus knop "Opnieuw versturen" voor admins (roept edge function manueel aan).

## Veld-mapping

| Chiron veld | Frades bron |
|---|---|
| `status` | `"vertrek"` of `"aankomst"` |
| `ritnummer` | `rides.id` (UUID, alfanumeriek toegestaan) |
| `rit.taxibedrijf.aanbieder.registratie` | `1022876282` |
| `rit.taxibedrijf.aanbieder.naam` | `Frades Chauffeurs Service` |
| `rit.voertuig.nummerplaat` | `vehicles.license_plate` |
| `rit.uitvoerder.bestuurderspasnummer` | `drivers.license_number` |
| `rit.vertrektijdstip` | `rides.started_at` (UTC, `Z`) |
| `rit.vertrekpunt.lengtegraad/breedtegraad` | `rides.pickup_lng / pickup_lat` |
| `rit.aankomsttijdstip` | `rides.completed_at` (UTC, `Z`) |
| `rit.aankomstpunt.lengtegraad/breedtegraad` | `rides.dropoff_lng / dropoff_lat` |
| `rit.afstand.waarde` | `rides.estimated_distance_km` (3 decimalen) |
| `rit.kostprijs.waarde` | `rides.price` (2 decimalen, EUR incl. BTW) |
| `broncreatiedatum` | `now()` UTC |
| `rit.taxibedrijf.contract.contractnummer` + `.contractant` | Bij `payment_method = 'invoice'`: bedrijfsnaam uit `profiles` van `business_account_id` (alleen wanneer `price = 0`, anders weglaten — combineren mag niet met subregistratie) |

## Aandachtspunten

- **Tijdformaat**: alle timestamps verplicht naar UTC met `Z`-suffix (Chiron eis).
- **Driver-pas verplicht**: als `drivers.license_number` leeg is → log fout in `chiron_logs`, maar blokkeer onze flow niet. Admin krijgt zichtbare ❌ + uitleg om de pas in te vullen.
- **Idempotent**: 1 ritnummer × 1 status = max 1 succesvolle verzending; duplicaten worden geblokkeerd.
- **Geen blocking**: edge function-fouten breken de chauffeur-flow nooit. Status-update lukt altijd; Chiron loopt async.
- **Test eerst**: minimaal 5 ritten met vertrek + aankomst zonder fouten op acceptatieomgeving voordat we omschakelen naar productie. (Vlaamse overheid valideert dit bij toegang productie.)

## Niet in scope (v1)

- Geen `reservatie`-bericht bij boeking (optioneel volgens decreet — focussen op verplichte vertrek + aankomst).
- Geen automatische retry-queue — bij fout enkel logging + handmatige "Opnieuw versturen"-knop.
- Geen JWT-token-flow — we gebruiken Client ID + Secret (eenvoudiger, jij hebt het al).

## Wat ik direct ga doen na approval

1. Migratie: tabel `chiron_logs` + trigger `notify_chiron_ride` aanmaken.
2. Edge function `send-chiron-ride` schrijven en deployen.
3. Vragen om de 3 secrets (`CHIRON_CLIENT_ID`, `CHIRON_CLIENT_SECRET`, en de 3 vaste waarden zet ik zelf direct).
4. Chiron-statuskolom + retry-knop toevoegen aan `/admin/rides`.
5. Klaarzetten voor jouw 5 testritten op acceptatie.
