
# Plan: Demomodus voor Betalingen

## Samenvatting
Dit plan voegt een demomodus toe voor betalingen, waarmee je handmatig de volledige boekingsflow kunt testen zonder echte Stripe transacties. De toggle wordt toegevoegd aan de admin instellingen pagina.

## Wat de demomodus doet

### Normale modus
```text
Klant boekt → Stripe Checkout → Webhook → Rit aangemaakt
```

### Demomodus
```text
Klant boekt → Direct rit aangemaakt → Redirect naar success pagina
```

## Visuele weergave Admin Instellingen

```text
┌─────────────────────────────────────────────────────────────────┐
│  Instellingen                                                   │
│  Beheer systeeminstellingen                                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  🔧 Ontwikkelaarsinstellingen                           │   │
│  ├─────────────────────────────────────────────────────────┤   │
│  │                                                         │   │
│  │  Demomodus betalingen              [━━━━●]  Actief     │   │
│  │  ─────────────────────────────────────────             │   │
│  │  Betalingen worden gesimuleerd. Ritten worden direct   │   │
│  │  aangemaakt zonder Stripe checkout.                    │   │
│  │                                                         │   │
│  │  ⚠️ LET OP: Schakel dit uit in productie!              │   │
│  │                                                         │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │  Bedrijfsgegevens                                       │   │
│  │  ...bestaande velden...                                 │   │
│  └─────────────────────────────────────────────────────────┘   │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

## Implementatie Aanpak

### 1. Database: Nieuwe tabel voor systeeminstellingen
Maak een `system_settings` tabel aan om configuratie-instellingen op te slaan:

| Kolom | Type | Beschrijving |
|-------|------|--------------|
| id | uuid | Primary key |
| key | text | Setting naam (bijv. "demo_mode_payments") |
| value | jsonb | Setting waarde |
| updated_at | timestamp | Laatst gewijzigd |
| updated_by | uuid | Admin die wijziging maakte |

### 2. Hook: useSystemSettings
Een nieuwe hook voor het ophalen en wijzigen van systeeminstellingen:
- `getSetting(key)`: Haalt een instelling op
- `setSetting(key, value)`: Wijzigt een instelling
- Real-time updates via React Query

### 3. AdminSettings.tsx uitbreiding
Voeg een nieuwe kaart toe bovenaan de pagina:
- Switch component voor demo mode toggle
- Visuele waarschuwing wanneer demo mode actief is
- Directe feedback bij wijzigen

### 4. BookingWizard.tsx aanpassing
Pas de `handleComplete` functie aan:
- Check eerst of demo mode actief is
- Zo ja: roep nieuwe `create-demo-ride` edge function aan
- Zo nee: gebruik bestaande Stripe checkout flow

### 5. Nieuwe Edge Function: create-demo-ride
Creëert direct een rit in de database zonder betalingsverwerking:
- Zelfde data structuur als normale ritten
- payment_status = "demo"
- payment_method = "demo"
- Stuurt dezelfde bevestigingsmail

## Bestanden die worden aangemaakt/aangepast

| Bestand | Actie | Beschrijving |
|---------|-------|--------------|
| `src/hooks/useSystemSettings.ts` | Nieuw | Hook voor systeeminstellingen |
| `src/pages/admin/AdminSettings.tsx` | Wijzigen | Demo mode toggle toevoegen |
| `src/components/booking/BookingWizard.tsx` | Wijzigen | Demo mode logica in checkout |
| `supabase/functions/create-demo-ride/index.ts` | Nieuw | Direct rit aanmaken |

## Database Migratie

```sql
-- Systeeminstellingen tabel
CREATE TABLE IF NOT EXISTS public.system_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value jsonb NOT NULL DEFAULT 'false',
  updated_at timestamp with time zone DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id)
);

-- RLS: Alleen admins kunnen lezen en schrijven
ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage settings"
  ON public.system_settings
  FOR ALL
  USING (is_admin());

-- Enum uitbreiding voor payment_method (als nodig)
ALTER TYPE payment_method ADD VALUE IF NOT EXISTS 'demo';

-- Initiële demo mode setting
INSERT INTO public.system_settings (key, value)
VALUES ('demo_mode_payments', 'false')
ON CONFLICT (key) DO NOTHING;
```

## Demo Mode Indicator

Wanneer demo mode actief is, toon een banner op de booking pagina:

```text
┌──────────────────────────────────────────────────┐
│ 🧪 DEMOMODUS - Betalingen worden gesimuleerd     │
└──────────────────────────────────────────────────┘
```

## Veiligheid

- Demo mode is **standaard uitgeschakeld**
- Alleen admins kunnen de instelling wijzigen
- Ritten aangemaakt in demo mode zijn duidelijk gemarkeerd (payment_status = "demo")
- Visuele waarschuwing op admin pagina's wanneer demo mode actief is

## Flow Diagram

```text
                    ┌─────────────────┐
                    │ Klant klikt     │
                    │ "Boeken"        │
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │ Check demo mode │
                    │ setting         │
                    └────────┬────────┘
                             │
              ┌──────────────┴──────────────┐
              │                             │
     ┌────────▼────────┐           ┌────────▼────────┐
     │ Demo Mode: AAN  │           │ Demo Mode: UIT  │
     └────────┬────────┘           └────────┬────────┘
              │                             │
     ┌────────▼────────┐           ┌────────▼────────┐
     │ create-demo-ride│           │ create-ride-    │
     │ edge function   │           │ checkout        │
     └────────┬────────┘           └────────┬────────┘
              │                             │
     ┌────────▼────────┐           ┌────────▼────────┐
     │ Rit direct      │           │ Stripe Checkout │
     │ aangemaakt      │           └────────┬────────┘
     └────────┬────────┘                    │
              │                    ┌────────▼────────┐
              │                    │ Webhook →       │
              │                    │ Rit aangemaakt  │
              │                    └────────┬────────┘
              │                             │
              └──────────────┬──────────────┘
                             │
                    ┌────────▼────────┐
                    │ Success pagina  │
                    │ + Bevestiging   │
                    └─────────────────┘
```

## Technische Details

### useSystemSettings hook
```text
- useQuery voor ophalen huidige settings
- useMutation voor wijzigen
- Invalidatie van cache na update
- Specifieke getter: useDemoModeEnabled()
```

### create-demo-ride Edge Function
```text
- Accepteert zelfde body als create-ride-checkout
- Valideert input
- Maakt rit aan met payment_status = "demo"
- Stuurt booking confirmation email
- Returnt { success: true, rideId: "..." }
```

### BookingWizard aanpassing
```text
const { data: demoMode } = useDemoModeEnabled();

const handleComplete = async () => {
  if (demoMode) {
    // Call create-demo-ride
    const { data } = await supabase.functions.invoke("create-demo-ride", { body: checkoutData });
    if (data?.success) {
      window.location.href = "/portal/activity?payment=success&demo=true";
    }
  } else {
    // Existing Stripe checkout flow
    const { data } = await supabase.functions.invoke("create-ride-checkout", { body: checkoutData });
    window.location.href = data.url;
  }
};
```
