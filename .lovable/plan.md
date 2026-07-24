# Vooraf betalen in chauffeursapp

Momenteel toont `RideCompletionSheet` de betaalopties (cash / QR / kaart met FRADES-referentie) pas wanneer de chauffeur op **Afronden** drukt. We voegen een tweede ingang toe die dezelfde flow tríggert vóór of tijdens de rit, zodat klanten vooraf kunnen betalen. De rit blijft in `pending` / `accepted` / `in_progress` staan; enkel de betaalvelden worden bijgewerkt.

## UX

- Elke `pending`, `accepted` of `in_progress` rit in de daglijst en op de actieve-rit-kaart krijgt een extra secundaire knop **"Betalen"** naast Accepteren / Starten / Afronden.
- Klik op **Betalen** → opent dezelfde bottom sheet als afronden, maar in `mode="prepay"`:
  - Titel: "Betaling ontvangen" i.p.v. "Rit afronden".
  - Zelfde prijsveld + kortingsknoppen + 3 betaalmethodes + FRADES-referentieblok voor QR/kaart.
  - Bevestigingsknop: "Betaling bevestigen" (niet "Afronden").
- Reeds betaalde ritten:
  - "Betalen"-knop wordt "Betaald" badge (uitgeschakeld).
  - Bij afronden slaat de sheet de betaalstap over (methode en prijs voorgevuld en read-only) en gaat direct naar de statuswissel.

## Data

`RideCompletionSheet` doet één `update` op `rides`. We splitsen die op basis van `mode`:

- `prepay`: update `{ price, payment_method, payment_status: 'paid' }` — status blijft ongewijzigd.
- `complete` (bestaand gedrag): update `{ status: 'completed', completed_at, price, payment_method, payment_status: 'paid' }`.

`payment_status='paid'` bestaat al op `rides` en wordt gelezen om de UI-toestand te bepalen.

## Wijzigingen

1. **`src/components/driver/RideCompletionSheet.tsx`**
   - Nieuwe prop `mode: "prepay" | "complete"` (default `"complete"`).
   - Titel, bevestigingslabel en success-toast afhankelijk van `mode`.
   - `doSubmit` bouwt update-payload op basis van `mode`.
   - Wanneer `ride.payment_status === 'paid'` en `mode === 'complete'`: prijs + methode voorgevuld en velden disabled, alleen bevestigen om te voltooien.
2. **`src/components/rides/RideCard.tsx`**
   - Nieuwe optionele prop `onPay?: (id: string) => void` en `paymentStatus?: string | null`.
   - Extra knop **Betalen** naast de bestaande actieknop voor statussen `pending | accepted | in_progress` wanneer nog niet betaald; anders kleine "Betaald"-badge.
3. **`src/components/driver/tabs/DayPlanningTab.tsx`**
   - `handlePay(id)` zet `payingRide` state; extra `<RideCompletionSheet mode="prepay" …>`.
   - `paymentStatus` en `onPay` doorgeven aan zowel de actieve rit-`RideCard` als de lijst.
   - `transformRide` uitbreiden met `paymentStatus: ride.payment_status`.
4. **`src/i18n/locales/{nl,en,fr,de}/driver.json`**
   - Toevoegen onder `completion`: `prepayTitle`, `prepayConfirm`, `prepaySuccess`, `alreadyPaid`, en onder `actions`: `pay`.

## Buiten scope

- Geen realtime Stripe-charge; QR/kaart blijven off-platform met dezelfde FRADES-referentie zoals vandaag.
- Geen wijzigingen aan het adminpaneel, edge functions of de klant-app.
- `WaybillTab` blijft ongewijzigd — die leest reeds `payment_method` en toont het correct zodra `payment_status` gezet is.
