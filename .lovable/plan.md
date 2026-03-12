

## Plan: Stripe Terminal integratie voor kiosk & restaurant

### Concept
In plaats van Stripe Elements (waar de klant kaartgegevens typt), wordt de betaling doorgestuurd naar een fysieke Stripe Terminal reader (bv. WisePOS E of S700). De kiosk toont een "Tap uw kaart" scherm terwijl de terminal oplicht. Na betaling toont de kiosk de bevestiging.

We gebruiken de **server-driven integration** — geen JS SDK nodig, alles via Stripe API calls vanuit edge functions.

### Flow
```text
Klant boekt rit → Backend maakt PaymentIntent
                → Backend stuurt PI naar Terminal reader (process_payment_intent)
                → Kiosk toont "Tap uw kaart" animatie
                → Kiosk pollt betaalstatus (elke 2s)
                → Terminal bevestigt betaling
                → Kiosk toont successcherm
```

### Wijzigingen

#### 1. Nieuwe edge function: `terminal-connection-token`
- Maakt een Stripe Terminal ConnectionToken aan (nodig voor reader registratie)
- Simpele POST naar `stripe.terminal.connectionTokens.create()`

#### 2. Nieuwe edge function: `terminal-process-payment`
- Ontvangt `payment_intent_id` en `reader_id`
- Roept `stripe.terminal.readers.processPaymentIntent()` aan
- Stuurt de betaling naar de fysieke reader

#### 3. Nieuwe edge function: `terminal-check-payment`
- Ontvangt `payment_intent_id`
- Haalt de PaymentIntent op via Stripe API
- Retourneert de huidige status (`requires_payment_method`, `processing`, `succeeded`, `canceled`)

#### 4. Nieuw component: `TerminalPaymentScreen.tsx`
- Toont een fullscreen "Tap uw kaart" scherm met animatie (pulserende kaart-icoon)
- Toont bedrag prominent
- Pollt elke 2 seconden `terminal-check-payment`
- Bij `succeeded` → triggert success callback
- Bij timeout (60s) of `canceled` → toont foutmelding met retry optie
- Annuleerknop beschikbaar

#### 5. Aanpassing `SelfServiceWizard.tsx`
- Huidige flow: PaymentIntent → Stripe Elements → klant typt kaart
- Nieuwe flow: PaymentIntent → `terminal-process-payment` → `TerminalPaymentScreen` (poll) → success
- Na het aanmaken van de PaymentIntent, wordt deze doorgestuurd naar de terminal reader
- De `reader_id` wordt opgeslagen als environment variable / config (elk kiosk-apparaat heeft een vaste reader)
- Stripe Elements worden NIET meer getoond op kiosk; het `TerminalPaymentScreen` verschijnt in plaats daarvan

#### 6. Aanpassing `KioskPaymentStep.tsx`
- Contactgegevens (email/telefoon) blijven stap 3
- Na "Bevestig & Betaal" → wizard maakt PaymentIntent, stuurt naar terminal, toont TerminalPaymentScreen

#### 7. Config: Reader ID
- Nieuwe secret `STRIPE_TERMINAL_READER_ID` voor de gekoppelde reader
- Edge function leest dit uit env, of het wordt meegegeven vanuit de frontend (als meerdere readers)

### Bestanden
- `supabase/functions/terminal-connection-token/index.ts` — nieuw
- `supabase/functions/terminal-process-payment/index.ts` — nieuw  
- `supabase/functions/terminal-check-payment/index.ts` — nieuw
- `src/components/selfservice/TerminalPaymentScreen.tsx` — nieuw
- `src/components/selfservice/SelfServiceWizard.tsx` — payment flow aanpassen
- `src/pages/SelfService.tsx` — success handling na terminal betaling
- `src/pages/Restaurant.tsx` — idem

### Vereisten
- Een Stripe Terminal reader (WisePOS E of S700) geregistreerd in je Stripe account
- De `STRIPE_TERMINAL_READER_ID` (bv. `tmr_xxx`) als secret
- De reader moet verbonden zijn met internet (Wi-Fi)

