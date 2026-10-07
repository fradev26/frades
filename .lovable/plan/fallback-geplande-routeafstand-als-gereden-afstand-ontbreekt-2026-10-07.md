# Fallback: geplande routeafstand als gereden afstand ontbreekt

Doel: een afgeronde rit zonder geldige GPS-afstand krijgt automatisch de geplande routeafstand, zodat de Chiron-"aankomst" niet meer op INVALID "Afgelegde afstand ontbreekt" valt. GPS blijft eerste keuze; de bron is altijd zichtbaar op de rit.

## Wat ik heb nagekeken (en wat dat aan je plan verandert)

1. **Constraint**: `rides_distance_source_check` laat nu enkel `gps`, `manual`, `admin` toe. Klopt.
2. **Trigger `trg_fill_gps_distance`**: is `BEFORE UPDATE` alleen, niet `INSERT`, en reageert enkel op een statuswissel naar `completed`. Een INSERT die meteen `completed` is, wordt dus NIET gevuld. Alle bestaande paden (geplande ritten, straatritten) worden eerst aangemaakt en pas later via UPDATE afgerond, dus dat is in de praktijk geen gat; ik voeg wel de INSERT-tak toe zodat het sluitend is. Volgorde: BEFORE-triggers lopen altijd vóór AFTER-triggers (`trg_enqueue_chiron_event`), en chiron-dispatch leest de rit pas bij verzending; de outbox ziet dus de gevulde waarde.
3. **Herkomst van `estimated_distance_km`** (punt 4): die is NIET altijd MapKit. Bronnen:
   - browser MapKit (useRouteCalculation) — meestal;
   - ORS via calculate-route of booking-helpers (create-direct-ride, create-ride-payment-intent herberekenen server-side);
   - hemelsbrede afstand x 1,3 (fallback in calculate-route en booking-helpers);
   - door de klant/business meegestuurde waarde (create-business-ride, manage-ride, retourrit x2, stripe-webhook metadata).
   De herkomst wordt nergens opgeslagen, dus achteraf is "dit kwam van MapKit" niet te bewijzen.
   **Aanbeveling**: noem de bron `route` (label "Geplande route") in plaats van `mapkit`. Dat is eerlijk en sluitend; geen nieuwe kolom nodig. Wanneer de app ter plekke zelf met MapKit rekent (punten 2b/3) gebruiken we dezelfde `route` — eenvoud boven een tweede waarde die bijna nooit verschilt. (Wil je toch `mapkit` als aparte waarde voor live-berekeningen, dan is dat een kleine toevoeging.)

Hieronder gebruik ik `route`.

## Wijzigingen

### 1. Database (één migratie, `0013_route_distance_fallback`)
- Constraint vervangen: `gps, manual, admin, route` (drop + add `NOT VALID`-vrij, alle bestaande waarden voldoen).
- `fill_gps_distance_on_complete()` uitbreiden: na de GPS-poging, als `actual_distance_km` nog NULL is en `estimated_distance_km > 0` → `actual_distance_km = estimated_distance_km`, `distance_source = 'route'`. GPS-drempels ongewijzigd. Blijft in het bestaande EXCEPTION-blok.
- Trigger `trg_fill_gps_distance` opnieuw aanmaken als `BEFORE INSERT OR UPDATE`; de functie behandelt INSERT (geen OLD) apart.

### 2. Chauffeursapp – RideCompletionSheet + ActualRideFields
- GPS geldig → zoals nu (`gps`).
- GPS ongeldig → km-veld voorgevuld met de routeafstand en tekst "Afstand volgens geplande route: X km — pas aan indien nodig".
- Geen `estimated_distance_km` → ter plekke MapKit-route berekenen: ophaal → bestemming, anders werkelijk vertrekpunt → huidige positie. Zelfde berekening als useRouteCalculation (functie exporteren, niet kopiëren).
- Opslaan: ongewijzigd → `route`; aangepast → `manual`. Lukt geen route → verplicht manueel veld zoals nu.
- Geldt ook voor vergeten ritten (dezelfde sheet).

### 3. Straatritten – useStreetRide + StreetRideMeter
- Bij stoppen, als GPS ongeldig: MapKit-route tussen werkelijk vertrekpunt en huidige positie, zelfde voorinvulling en bronregel. Geen start- of eindcoördinaten → manueel verplicht. `distanceSource`-type krijgt `route`.

### 4. Gedeelde beslislogica (testbaar)
- Nieuw `src/lib/distanceDecision.ts`: `decideDistance({ gps, routeKm, enteredKm })` → `{ km, source } | { error }`. Gebruikt door beide schermen.

### 5. Chiron-dispatch en admin
- `buildFor` blijft ENKEL `actual_distance_km` lezen; enkel commentaar bijwerken. Bronnenlabel toont `route`. Redeploy chiron-dispatch.
- Admin-label "Geplande route" in RideEditDialog (`SourceTag`); ChironStatusPanel / RidesTable nakijken waar de bron getoond wordt en daar ook.

### 6. Herstel van de 2 ritten
- Eenmalige data-update (geen migratie) voor 3841cebf… en d7db91b0…: `actual_distance_km = estimated_distance_km`, `distance_source = 'route'`, alleen waar `actual_distance_km IS NULL`. `trg_chiron_rekick_invalid` zet hun outbox-rij opnieuw klaar en wekt de verzender; daarna status in chiron_outbox controleren.
- Opgelet: dat herstarten gebeurt enkel echt als de verzender in outbox-modus staat; in legacy-modus kijk ik na wat er met deze INVALID-rijen gebeurt en meld ik dat vóór ik iets anders doe.

### 7. Tests
- `src/lib/distanceDecision.test.ts`: GPS geldig → gps; ongewijzigd → route; aangepast → manual; geen route + leeg → fout; ongeldige invoer → fout.
- Bestaande gpsDistance-, mapping- en overige tests groen houden.

## Niet gewijzigd
Prijslogica, GPS-drempels, outbox-statusmachine, AppUpdater, send-chiron-ride, chiron_settings.

## Risico's
- **Chiron krijgt geplande i.p.v. gereden afstand.** Bij omwegen, extra stops of wachttijd met rondrijden kan dat te laag zijn. Gemitigeerd doordat de bron `route` op de rit staat en een admin via de correctieknop kan bijsturen; Chiron zelf ziet geen bron.
- **Kwaliteit van de schatting**: soms hemelsbreed x 1,3 of een door de klant meegestuurde waarde; retourritten business = x2 (klopt meestal met de werkelijk gereden heen-en-terug). Daarom de neutrale naam `route`.
- **Stille fallback verbergt GPS-problemen**: er is in 60 dagen geen enkele `gps`-rit. Voorstel: in ChironStatusPanel een teller "afstand uit geplande route" tonen zodat dit zichtbaar blijft (klein, optioneel — zeg het als je dat niet wil).
- **Chauffeur bevestigt blind** de voorgevulde waarde → telt als `route`, niet als `manual`, dus eerlijk geregistreerd.

## Technische details – bestanden
- Migratie: `drizzle/migrations/0013_route_distance_fallback.sql` (via migratietool)
- `src/lib/distanceDecision.ts` + `.test.ts` (nieuw)
- `src/hooks/useRouteCalculation.ts` (export `calculateWithMapKit`)
- `src/components/driver/ActualRideFields.tsx`, `RideCompletionSheet.tsx`, `StreetRideMeter.tsx`, `src/hooks/useStreetRide.ts`
- `supabase/functions/chiron-dispatch/index.ts` (commentaar/label)
- `src/components/admin/RideEditDialog.tsx`, eventueel `ChironStatusPanel.tsx` / `RidesTable.tsx`
- `AGENTS.md`: regel "afstand: GPS > geplande route (`route`) > manueel; dispatch leest enkel actual_distance_km"
