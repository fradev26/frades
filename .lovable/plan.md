

# Plan: Automatische E-mails voor Klanten

## Overzicht

Dit plan implementeert een compleet e-mailsysteem voor klanten dat alle belangrijke momenten in de klantreis dekt. We gebruiken **Resend** als e-mailprovider, gecombineerd met een centrale Edge Function voor alle e-mailverzendingen.

---

## E-mail Categorieën

### 1. Authenticatie E-mails
| E-mail | Trigger | Inhoud |
|--------|---------|--------|
| Welkom | Na registratie | Welkomstbericht + verificatielink |
| Wachtwoord Reset | Reset aanvraag | Reset link |
| E-mail Verificatie | Bij aanmelden | Bevestigingslink |

### 2. Boeking E-mails
| E-mail | Trigger | Inhoud |
|--------|---------|--------|
| Boekingsbevestiging | Nieuwe boeking aangemaakt | Ritdetails, datum, prijs, chauffeurinfo |
| Boeking Gewijzigd | Klant/admin past rit aan | Overzicht van wijzigingen |
| Boeking Geannuleerd | Rit wordt geannuleerd | Annuleringsbevestiging |

### 3. Rit Status E-mails
| E-mail | Trigger | Inhoud |
|--------|---------|--------|
| Chauffeur Toegewezen | Driver toegewezen aan rit | Chauffeurinfo, voertuigdetails |
| Rit Herinnering | 24 uur + 2 uur voor pickup | Ritdetails, chauffeurcontact |
| Rit Gestart | Status → in_progress | "Chauffeur onderweg" notificatie |
| Rit Voltooid | Status → completed | Bedankje, factuurlink, feedback verzoek |

### 4. Betaling E-mails
| E-mail | Trigger | Inhoud |
|--------|---------|--------|
| Betaling Ontvangen | Stripe payment succeeded | Betalingsbevestiging, bedrag |
| Wallet Opgewaardeerd | Wallet top-up voltooid | Nieuw saldo |
| Factuur Beschikbaar | Maandelijkse factuur gegenereerd | PDF factuur link |

---

## Technische Architectuur

```text
┌─────────────────────────────────────────────────────────────────┐
│                        TRIGGERS                                  │
├─────────────────────────────────────────────────────────────────┤
│  Frontend          │  Database Triggers  │  Edge Functions       │
│  ────────          │  ─────────────────  │  ──────────────       │
│  • Signup          │  • Ride status      │  • Stripe webhook     │
│  • Booking         │  • Driver assigned  │  • Cron (reminders)   │
│  • Cancel          │  • Ride completed   │                       │
└────────────────────┴────────────────────┴───────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    send-customer-email                           │
│                    Edge Function                                 │
├─────────────────────────────────────────────────────────────────┤
│  • Ontvangt email type + data                                   │
│  • Haalt klantgegevens op                                       │
│  • Selecteert juiste template                                   │
│  • Verzendt via Resend API                                      │
│  • Logt verzending in email_logs tabel                          │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    Resend API                                    │
│                    (npm:resend)                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Database Wijzigingen

### Nieuwe Tabel: `email_logs`

```sql
CREATE TABLE email_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  ride_id UUID REFERENCES rides(id),
  email_type TEXT NOT NULL,
  recipient_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  sent_at TIMESTAMPTZ DEFAULT now(),
  status TEXT DEFAULT 'sent',
  resend_id TEXT,
  error_message TEXT
);
```

### Nieuwe Database Trigger

Trigger op `rides` tabel voor automatische e-mails bij statuswijzigingen:

```sql
CREATE OR REPLACE FUNCTION notify_customer_ride_update()
RETURNS TRIGGER AS $$
BEGIN
  -- E-mail bij chauffeur toewijzing
  IF NEW.driver_id IS NOT NULL AND OLD.driver_id IS NULL THEN
    PERFORM net.http_post(..., 'driver_assigned');
  END IF;
  
  -- E-mail bij status in_progress
  IF NEW.status = 'in_progress' AND OLD.status != 'in_progress' THEN
    PERFORM net.http_post(..., 'ride_started');
  END IF;
  
  -- E-mail bij status completed
  IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
    PERFORM net.http_post(..., 'ride_completed');
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

---

## Edge Functions

### 1. `send-customer-email` (Nieuw - Centrale functie)

Ondersteunde email types:
- `welcome` - Welkom e-mail
- `booking_confirmation` - Boekingsbevestiging
- `booking_updated` - Boeking gewijzigd
- `booking_cancelled` - Boeking geannuleerd
- `driver_assigned` - Chauffeur toegewezen
- `ride_reminder_24h` - Herinnering 24u van tevoren
- `ride_reminder_2h` - Herinnering 2u van tevoren
- `ride_started` - Rit gestart
- `ride_completed` - Rit voltooid
- `payment_received` - Betaling ontvangen
- `wallet_topup` - Wallet opgewaardeerd

### 2. `send-ride-reminders` (Nieuw - Cron job)

Draait elk uur via pg_cron:
- Vindt ritten binnen 24u/2u
- Checkt of herinnering al verstuurd is via `email_logs`
- Stuurt herinneringen naar klanten

### 3. Aanpassingen bestaande functions

| Function | Wijziging |
|----------|-----------|
| `stripe-webhook` | Roept `send-customer-email` aan na succesvolle betaling |
| `create-checkout-session` | Voegt wallet top-up email toe na success |

---

## Frontend Wijzigingen

### Booking Flow (`BookingWizard.tsx`)

Na succesvolle boeking → email versturen:

```typescript
const handleComplete = async () => {
  // 1. Create ride in database
  const { data: ride } = await supabase.from('rides').insert({...});
  
  // 2. Send confirmation email
  await supabase.functions.invoke('send-customer-email', {
    body: { 
      type: 'booking_confirmation',
      ride_id: ride.id 
    }
  });
};
```

### Klant Annulering (`useCustomerRides.ts`)

Bij annulering door klant:

```typescript
onSuccess: async (rideId) => {
  await supabase.functions.invoke('send-customer-email', {
    body: { type: 'booking_cancelled', ride_id: rideId }
  });
};
```

### Admin Wijzigingen (`useRidesAdmin.ts`)

Bij admin wijzigingen → email naar klant:

```typescript
onSuccess: async (ride) => {
  await supabase.functions.invoke('send-customer-email', {
    body: { type: 'booking_updated', ride_id: ride.id }
  });
};
```

---

## E-mail Templates

Alle emails in Nederlands, met FRADES branding:

### Voorbeeld: Boekingsbevestiging

```
Onderwerp: Bevestiging van uw rit op [datum]

Beste [naam],

Bedankt voor uw boeking bij FRADES. Hieronder vindt u de details:

━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📍 Ophaallocatie: [adres]
📍 Bestemming: [adres]
📅 Datum & Tijd: [datum] om [tijd]
💰 Geschatte prijs: €[bedrag]
━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Uw chauffeur wordt binnenkort toegewezen en u ontvangt 
hierover een aparte bevestiging.

Vragen? Neem contact op via:
📧 info@frades.be
📱 +32 495 81 60 07

Met vriendelijke groet,
Het FRADES Team
```

---

## Vereiste Secrets

| Secret | Doel |
|--------|------|
| `RESEND_API_KEY` | Resend API authenticatie |
| `RESEND_FROM_EMAIL` | Verzendadres (bijv. noreply@frades.be) |

---

## Bestandswijzigingen Samenvatting

| Bestand | Actie |
|---------|-------|
| `supabase/functions/send-customer-email/index.ts` | **Nieuw** - Centrale email functie |
| `supabase/functions/send-ride-reminders/index.ts` | **Nieuw** - Cron job voor herinneringen |
| `supabase/functions/stripe-webhook/index.ts` | Aanpassen - Email na betaling |
| `src/components/booking/BookingWizard.tsx` | Aanpassen - Email na boeking |
| `src/hooks/useCustomerRides.ts` | Aanpassen - Email na annulering |
| `src/hooks/useRidesAdmin.ts` | Aanpassen - Email na wijziging |
| `supabase/config.toml` | Aanpassen - Nieuwe functions toevoegen |
| **Database Migratie** | Nieuwe `email_logs` tabel + triggers |

---

## Setup Stappen voor Gebruiker

1. **Resend Account**
   - Ga naar https://resend.com en maak een account
   - Verifieer je domein: https://resend.com/domains (bijv. frades.be)
   - Maak een API key: https://resend.com/api-keys

2. **Secrets Toevoegen**
   - `RESEND_API_KEY` - Je Resend API sleutel
   - `RESEND_FROM_EMAIL` - Verzendadres (bijv. `FRADES <noreply@frades.be>`)

---

## Veiligheidsoverwegingen

- E-mails worden alleen verstuurd naar geverifieerde klant e-mailadressen
- Email logs worden bijgehouden voor audit trail
- Rate limiting via Resend (100 emails/dag op gratis plan)
- Geen gevoelige data in e-mail logs (alleen type + status)

