

## Quick Booking: Snelle flow met betaling na voltooiing

### Overzicht

Volledige herwerking van de Quick Booking flow zodat een chauffeur een rit kan aanmaken in minder dan 10 seconden en na voltooiing in minder dan 5 seconden kan afrekenen. De flow wordt: aanmaken (minimaal) -> start rit -> beeindig rit -> betaalscherm (automatisch) -> bevestiging.

### Wijzigingen

**1. `QuickBookRideSheet.tsx` — Vereenvoudigde flow + bewerkbare prijs**

- Voeg een bewerkbaar "Ritprijs" veld toe (prefilled met serverberekening of leeg)
- Standaard "minimal mode" aan: enkel pickup + bestemming zichtbaar, rest ingeklapt
- Toggle "Uitgebreid" voor extra velden (klant, passagiers, datum/tijd, notities)
- Huidige tijd en 1 passagier als defaults
- Rit wordt aangemaakt met status `accepted` (direct klaar om te starten)
- Na submit: toon toast + sluit drawer

**2. Nieuw component: `RideCompletionSheet.tsx`**

Full-screen Sheet die automatisch opent wanneer een rit op "Voltooid" wordt gezet. Bevat:
- **Bewerkbare ritprijs** (groot, centraal veld)
- **Ritoverzicht**: van -> naar, starttijd, passagiers
- **Betalingskeuze** als 3 grote klikbare knoppen:
  - 💵 Cash (groen)
  - 📱 QR-code (blauw) — toont QR placeholder
  - 💳 Kaartbetaling (paars) — markeert als card
- Edge cases:
  - Prijs = €0: bevestigingsdialog "Weet je zeker dat deze rit gratis is?"
  - Geen betaalmethode gekozen: reminder "Selecteer een betaalmethode"
- Na bevestiging: update ride met definitieve prijs + betaalmethode, toon "Betaling succesvol geregistreerd" toast

**3. `DayPlanningTab.tsx` — Integratie completionsheet**

- `handleComplete` opent nu eerst de `RideCompletionSheet` in plaats van direct de status te updaten
- State: `completingRide` (de rit die wordt afgerond)
- De sheet ontvangt ride-data en handelt de update + betaling af

**4. `RideCard.tsx` — Visuele statusflow**

- Voeg visuele statusindicator toe bovenaan de kaart:
  ```
  Ingepland → Onderweg → Voltooid → Betaald
  ```
  Vier stappen met bolletjes/streepjes, actieve stap gemarkeerd
- "Voltooien" knop tekst wijzigen naar "Beëindig rit"

**5. `useUpdateRideStatus` hook uitbreiden**

- Nieuwe functie `completeWithPayment` die in één keer:
  - Status op `completed` zet
  - `completed_at` timestamp toevoegt
  - Prijs updatet naar definitieve waarde
  - `payment_method` + `payment_status` = `paid` instelt

**6. Localisatie (nl/en/fr/de `driver.json`)**

Nieuwe keys voor:
- `completion.title`: "Rit afronden"
- `completion.adjustPrice`: "Pas prijs aan"
- `completion.selectPayment`: "Kies betaalmethode"
- `completion.cash` / `completion.qr` / `completion.card`
- `completion.confirm`: "Bevestig betaling"
- `completion.success`: "Betaling succesvol geregistreerd"
- `completion.zeroPriceWarning`: "Weet je zeker dat deze rit gratis is?"
- `completion.noPaymentMethod`: "Selecteer een betaalmethode"
- `quickBook.ridePrice`: "Ritprijs"
- `quickBook.minimalMode` / `quickBook.extendedMode`
- Status labels: `status.scheduled`, `status.enRoute`, `status.completed`, `status.paid`

### Technische details

- `RideCompletionSheet` is een Sheet (bottom, full-height) voor mobile-first UX
- Betaalknoppen gebruiken grote kaarten (h-20) met icoon + label, touch-friendly
- Prijs-invoer: `type="number"` met `step="0.01"`, groot font (text-3xl), centraal
- QR-code: placeholder met tekst "QR betaling — binnenkort beschikbaar" of eenvoudige weergave
- De completion sheet updatet de rides tabel direct via supabase client (driver heeft UPDATE rechten op eigen voertuig-rides)

### Bestanden

- **Nieuw**: `src/components/driver/RideCompletionSheet.tsx`
- **Wijzigen**: `src/components/driver/QuickBookRideSheet.tsx`
- **Wijzigen**: `src/components/driver/tabs/DayPlanningTab.tsx`
- **Wijzigen**: `src/components/rides/RideCard.tsx`
- **Wijzigen**: `src/hooks/useDriverRides.ts`
- **Wijzigen**: `src/i18n/locales/*/driver.json` (4 talen)

