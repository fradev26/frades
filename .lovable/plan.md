## Probleem

In de ritstaat wordt nu de ruwe `payment_method` enum-waarde getoond (bv. `stripe`, `cash`). Bij rit-afronding kiest de chauffeur uit 3 opties: **Cash**, **QR**, **Card**. Die labels moeten ook in de ritstaat verschijnen.

## Belangrijke vaststelling

De DB-enum `payment_method_type` kent enkel `wallet | stripe | cash | invoice`. `RideCompletionSheet` mapt zowel **QR** als **Card** naar `stripe`, dus QR en Card zijn na opslag niet meer te onderscheiden zonder schemawijziging. We doen géén schemawijziging (buiten scope, gebruiker vraagt enkel correcte weergave).

## Aanpassing

### `src/components/driver/tabs/WaybillTab.tsx`

Vervang de directe `ride.payment_method`-weergave door een mapping naar één van de 3 chauffeurslabels via bestaande i18n-keys uit het `driver`-namespace:

- `cash` → `t("completion.cash")` → "Cash"
- `stripe` → `t("completion.card")` → "Card" (omvat ook QR-betalingen, die identiek opgeslagen worden)
- `wallet` → `t("completion.card")` (digitale betaling, valt onder kaart-categorie voor weergave)
- `invoice` → niet kiesbaar bij rit-afronding; toon `t("completion.card")` als fallback óf placeholder `—`
- `null`/onbekend → placeholder `—`

Implementatie: kleine helper `formatPaymentMethod(value)` bovenaan de component die de mapping uitvoert en de vertaalde string teruggeeft.

## Niet wijzigen

- Geen DB-/enum-wijzigingen.
- Geen wijzigingen aan `RideCompletionSheet.tsx` of i18n-bestanden (keys bestaan al).
- Geen andere velden in de ritstaat.

## Acceptatie

- "Payment Method"-regel toont altijd één van: Cash / Card (of placeholder wanneer geen waarde).
- Geen ruwe enum-waarden meer zichtbaar in de UI.
