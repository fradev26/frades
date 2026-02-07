
# Plan: Volledige Stripe Betaalmethode Integratie

## Probleem Analyse

De "Configuratiefout" melding verschijnt omdat:

1. **`VITE_STRIPE_PUBLISHABLE_KEY` is op de verkeerde plek opgeslagen**
   - De key is toegevoegd als Supabase secret (voor edge functions)
   - Frontend variabelen (VITE_*) moeten in de `.env` file staan om toegankelijk te zijn via `import.meta.env`
   - De Supabase secrets zijn alleen beschikbaar in edge functions, niet in de frontend

2. **Huidige situatie:**
   ```text
   .env file bevat:
   ├── VITE_SUPABASE_PROJECT_ID ✓
   ├── VITE_SUPABASE_PUBLISHABLE_KEY ✓
   ├── VITE_SUPABASE_URL ✓
   └── VITE_STRIPE_PUBLISHABLE_KEY ✗ (ontbreekt!)
   
   Supabase secrets bevat:
   ├── STRIPE_SECRET_KEY ✓ (voor edge functions)
   └── VITE_STRIPE_PUBLISHABLE_KEY (verkeerde plek voor frontend)
   ```

---

## Oplossing

### Stap 1: Stripe Publishable Key toevoegen aan frontend
De `VITE_STRIPE_PUBLISHABLE_KEY` moet worden toegevoegd aan de `.env` file zodat de frontend deze kan gebruiken.

**Actie:** Ik zal de Stripe publishable key opvragen en configureren voor de frontend omgeving.

---

## Bestaande Infrastructuur (Volledig Gereed)

### Backend Edge Functions
Al aanwezig en functioneel:
- `save-payment-method` - Slaat betaalmethode op in database
- `create-payment-intent` - Maakt Stripe PaymentIntent voor ritten
- `create-checkout-session` - Wallet top-up via Stripe Checkout
- `stripe-webhook` - Verwerkt Stripe events

### Database Tabellen
```text
payment_methods tabel:
├── id (uuid)
├── user_id (uuid)
├── stripe_payment_method_id (text)
├── card_brand (text) - visa, mastercard, etc.
├── card_last4 (text)
├── card_exp_month (integer)
├── card_exp_year (integer)
├── is_default (boolean)
└── created_at (timestamp)
```

### Frontend Componenten
Al gebouwd:
- `AddPaymentMethodDialog.tsx` - Stripe CardElement dialog
- `PaymentMethodsList.tsx` - Lijst met opgeslagen kaarten
- `PaymentStep.tsx` - Booking flow met kaart selectie

---

## Na de Fix: Volledige Flow

```text
┌─────────────────┐
│  Wallet Pagina  │
└────────┬────────┘
         │ Klik "Betaalmethode toevoegen"
         ▼
┌─────────────────────────────────┐
│  AddPaymentMethodDialog         │
│  ┌───────────────────────────┐  │
│  │  Stripe CardElement       │  │
│  │  [4242 4242 4242 4242]    │  │
│  │  [MM/YY] [CVC]            │  │
│  └───────────────────────────┘  │
│  ☐ Instellen als standaard      │
│  [Annuleren] [Toevoegen]        │
└────────┬────────────────────────┘
         │ stripe.createPaymentMethod()
         ▼
┌─────────────────────────────────┐
│  Stripe API (Frontend)          │
│  → pm_xxxxx payment method ID   │
└────────┬────────────────────────┘
         │ supabase.functions.invoke('save-payment-method')
         ▼
┌─────────────────────────────────┐
│  save-payment-method Edge Fn    │
│  1. Haal of maak Stripe klant   │
│  2. Koppel payment method       │
│  3. Sla op in database          │
└────────┬────────────────────────┘
         │
         ▼
┌─────────────────────────────────┐
│  payment_methods tabel          │
│  + Nieuwe kaart opgeslagen      │
└─────────────────────────────────┘
```

---

## Technische Details

### Wat er gebeurt bij het toevoegen van een kaart:

1. **Frontend (AddPaymentMethodDialog):**
   - Gebruiker vult kaartgegevens in via Stripe CardElement
   - `stripe.createPaymentMethod()` genereert een veilige `pm_xxx` ID
   - Alleen de ID wordt naar de backend gestuurd (nooit de kaartgegevens)

2. **Edge Function (save-payment-method):**
   - Verifieert de ingelogde gebruiker
   - Haalt of maakt Stripe Customer ID
   - Koppelt de payment method aan de klant
   - Slaat kaartinfo (brand, last4, expiry) op in database

3. **Gebruik bij boekingen (PaymentStep):**
   - Opgeslagen kaarten worden getoond
   - Gebruiker kan kiezen of nieuwe kaart invoeren
   - `payment_method_id` wordt meegestuurd bij betaling

---

## Implementatie Stappen

| # | Actie | Status |
|---|-------|--------|
| 1 | Stripe packages installeren | ✅ Gedaan |
| 2 | `src/lib/stripe.ts` aanmaken | ✅ Gedaan |
| 3 | `AddPaymentMethodDialog` bouwen | ✅ Gedaan |
| 4 | `PaymentMethodsList` updaten | ✅ Gedaan |
| 5 | `save-payment-method` edge function | ✅ Gedaan |
| 6 | `VITE_STRIPE_PUBLISHABLE_KEY` in .env | ❌ **Te doen** |

---

## Benodigde Actie

Om de integratie te voltooien heb ik je **Stripe Publishable Key** nodig (begint met `pk_test_` of `pk_live_`).

Je vindt deze in je Stripe Dashboard:
1. Ga naar https://dashboard.stripe.com/apikeys
2. Kopieer de **Publishable key**

Zodra je deze bevestigt, voeg ik hem toe aan de frontend configuratie en werkt de functionaliteit direct.
