
# Plan: Complete Wallet & Payment System

## Samenvatting
Dit plan bouwt een volledig wallet- en betalingssysteem met meerdere betaalmethoden: wallet tegoed, Stripe directe betaling, cash (na 1 voltooide rit), en factuur opties voor zakelijke klanten. Dit omvat database uitbreiding, Stripe integratie, en een redesign van de Wallet pagina.

---

## Onderdeel 1: Database Uitbreiding

### Nieuwe Tabellen

**wallet_balances** - Saldo per klant
```text
id: uuid (PK)
user_id: uuid (ref auth.users)
balance: decimal (default 0.00)
created_at: timestamp
updated_at: timestamp
```

**wallet_transactions** - Transactiegeschiedenis
```text
id: uuid (PK)
user_id: uuid
type: 'topup' | 'payment' | 'refund'
amount: decimal
description: text
ride_id: uuid (nullable)
stripe_payment_intent_id: text (nullable)
created_at: timestamp
```

**payment_methods** - Opgeslagen Stripe betaalmethoden
```text
id: uuid (PK)
user_id: uuid
stripe_payment_method_id: text
card_brand: text (visa, mastercard, etc.)
card_last4: text
card_exp_month: integer
card_exp_year: integer
is_default: boolean
created_at: timestamp
```

**invoices** - Facturen voor zakelijke klanten
```text
id: uuid (PK)
user_id: uuid
invoice_number: text (unique)
period_start: date
period_end: date
total_amount: decimal
status: 'pending' | 'paid' | 'overdue'
due_date: date
pdf_url: text (nullable)
created_at: timestamp
```

**invoice_items** - Ritten op factuur
```text
id: uuid (PK)
invoice_id: uuid (ref invoices)
ride_id: uuid (ref rides)
amount: decimal
description: text
```

### Uitbreiding Bestaande Tabellen

**profiles** - Nieuwe kolommen
```text
is_business_account: boolean (default false)
invoice_preference: 'per_ride' | 'monthly' (nullable)
can_pay_cash: boolean (default false)
completed_rides_count: integer (default 0)
stripe_customer_id: text (nullable)
```

**rides** - Nieuwe kolommen
```text
payment_method: 'wallet' | 'stripe' | 'cash' | 'invoice'
wallet_amount_used: decimal (default 0)
```

---

## Onderdeel 2: Betalingsregels

### Cash Betaling Logica
```text
Cash beschikbaar wanneer:
- completed_rides_count >= 1
- Klant heeft minstens 1 voltooide rit
- Automatisch bijgewerkt via database trigger
```

### Zakelijke Klanten
```text
Factuur opties voor business accounts:
- Per rit: Elke rit wordt apart gefactureerd
- Maandelijks: Alle ritten van de maand op 1 factuur
- Alleen beschikbaar als is_business_account = true
```

### Wallet Betaling
```text
- Kan gebruikt worden als (gedeeltelijke) betaling
- Tekort wordt aangevuld met Stripe
- Topup via Stripe checkout
```

---

## Onderdeel 3: Stripe Integratie

### Benodigde Stripe Secret
Een Stripe Secret Key is vereist voor de integratie.

### Edge Functions

**create-checkout-session** - Tegoed opladen
```text
Input: { amount: number }
Output: { url: string }
Flow:
1. Maak Stripe Checkout Session
2. Redirect naar Stripe
3. Na succes: webhook update wallet balance
```

**create-payment-intent** - Directe betaling
```text
Input: { 
  ride_id: string,
  amount: number,
  wallet_amount?: number,
  payment_method_id?: string
}
Output: { client_secret: string }
Flow:
1. Bereken werkelijk te betalen bedrag
2. Trek wallet tegoed af indien gebruikt
3. Maak PaymentIntent voor restbedrag
```

**save-payment-method** - Kaart opslaan
```text
Input: { payment_method_id: string }
Output: { success: boolean }
Flow:
1. Koppel payment method aan Stripe customer
2. Sla op in payment_methods tabel
```

**stripe-webhook** - Afhandelen events
```text
Events:
- checkout.session.completed: Wallet topup
- payment_intent.succeeded: Rit betaling
- invoice.paid: Zakelijke factuur betaald
```

---

## Onderdeel 4: UI Redesign Wallet Pagina

### Nieuwe Layout

```text
+-----------------------------------------------+
|  💰 Wallet                                     |
|  Manage your balance and payment methods       |
+-----------------------------------------------+

SALDO CARD
+-----------------------------------------------+
| [Wallet Icon]                                  |
|                                                |
| Current Balance                                |
| €125,50                                        |
|                                                |
| [+ €25] [+ €50] [+ €100] [Custom Amount]      |
+-----------------------------------------------+

BESCHIKBARE BETAALMETHODEN
+-----------------------------------------------+
| 💳 Wallet Balance          €125,50  [Default] |
| 💳 Visa •••• 4242         Exp 12/26  [Remove] |
| 💳 Mastercard •••• 8888   Exp 03/27  [Remove] |
|                                               |
| [+ Add Payment Method]                        |
+-----------------------------------------------+

EXTRA OPTIES (indien beschikbaar)
+-----------------------------------------------+
| ✓ Cash Payment Available                      |
|   (Enabled after your first completed ride)   |
|                                               |
| [Business] Invoice Payment                    |
|   Current setting: Monthly invoice            |
|   [Change to per-ride →]                      |
+-----------------------------------------------+

TRANSACTIE GESCHIEDENIS
+-----------------------------------------------+
| [↑ green] Topup           +€50.00   3 Feb     |
| [↓ red]   Ride payment    -€45.00   2 Feb     |
| [↑ green] Refund          +€15.00   1 Feb     |
+-----------------------------------------------+
```

---

## Onderdeel 5: PaymentStep Uitbreiding

### Nieuwe Betaalmethode Opties

```text
+-----------------------------------------------+
| Payment Method                                 |
+-----------------------------------------------+
| [Wallet] Use Wallet Balance                    |
| Available: €125,50                             |
| Amount to use: [€45.00          ] [Use All]   |
+-----------------------------------------------+
| [Card] Pay with Card                           |
| ○ Visa •••• 4242 (saved)                      |
| ○ Add new card                                 |
+-----------------------------------------------+
| [Cash] Pay in Cash  ✓ (available after 1 ride)|
| Driver will collect payment at pickup          |
+-----------------------------------------------+
| [Business only]                                |
| [Invoice] Add to Monthly Invoice               |
| Current period: 1-28 Feb 2026                 |
+-----------------------------------------------+
```

### Logica voor Beschikbaarheid

```text
const paymentOptions = {
  wallet: {
    enabled: walletBalance > 0,
    canCover: walletBalance >= ridePrice
  },
  stripe: {
    enabled: true, // Altijd beschikbaar
    savedCards: paymentMethods
  },
  cash: {
    enabled: profile.can_pay_cash || profile.completed_rides_count >= 1
  },
  invoice: {
    enabled: profile.is_business_account,
    type: profile.invoice_preference
  }
}
```

---

## Onderdeel 6: Component Architectuur

### Nieuwe Componenten

| Component | Beschrijving |
|-----------|--------------|
| `WalletBalanceCard.tsx` | Saldo display met quick-topup knoppen |
| `TopupDialog.tsx` | Custom bedrag kiezen, Stripe checkout |
| `PaymentMethodsList.tsx` | Lijst van opgeslagen kaarten |
| `AddPaymentMethodDialog.tsx` | Stripe Elements voor nieuwe kaart |
| `TransactionHistory.tsx` | Paginatable transactie lijst |
| `CashPaymentBadge.tsx` | Indicator voor cash beschikbaarheid |
| `InvoicePreferenceCard.tsx` | Toggle voor factuur voorkeur |
| `PaymentMethodSelector.tsx` | Selectie in booking flow |

### Gewijzigde Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/pages/portal/Wallet.tsx` | Volledige redesign |
| `src/components/booking/steps/PaymentStep.tsx` | Nieuwe betaalmethoden |
| `src/components/booking/BookingContext.tsx` | Payment method state uitbreiden |

---

## Onderdeel 7: Database Triggers

### Trigger: Update completed_rides_count
```text
Na elke ride met status = 'completed':
UPDATE profiles 
SET completed_rides_count = completed_rides_count + 1,
    can_pay_cash = true
WHERE id = ride.customer_id
```

### Trigger: Wallet balance update
```text
Na wallet_transaction INSERT:
UPDATE wallet_balances
SET balance = balance + transaction.amount
WHERE user_id = transaction.user_id
```

---

## Technische Details

### Stripe Setup Stappen
1. Stripe Secret Key toevoegen als Supabase secret
2. Edge functions deployen
3. Stripe webhook endpoint configureren
4. Stripe Elements integreren in frontend

### RLS Policies

**wallet_balances**
```text
- Users can view own balance
- System (service role) can update balance
```

**wallet_transactions**
```text
- Users can view own transactions
- System can insert transactions
```

**payment_methods**
```text
- Users can CRUD own payment methods
```

**invoices / invoice_items**
```text
- Business users can view own invoices
- Admins can manage all invoices
```

---

## Implementatie Volgorde

1. **Stripe enablen** - Secret key ophalen van gebruiker
2. **Database migraties** - Alle nieuwe tabellen en kolommen
3. **Edge functions** - Stripe integratie backend
4. **Wallet componenten** - Balance, topup, history
5. **Payment methods** - Saved cards management
6. **PaymentStep update** - Alle betaalopties integreren
7. **Business features** - Invoice preferences
8. **Triggers** - Automatische updates

---

## Veiligheid & Validatie

- Stripe webhooks verificatie met signing secret
- RLS policies voor alle nieuwe tabellen
- Server-side bedrag validatie
- Geen gevoelige Stripe data in frontend logs
- Cash alleen beschikbaar na server-check van completed rides
