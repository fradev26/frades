

## Stripe Embedded Payment op de site

In plaats van gebruikers door te sturen naar de externe Stripe Checkout pagina, wordt het betaalformulier direct in de booking wizard getoond. Gebruikers blijven op jullie site en vullen hun kaartgegevens in binnen stap 3 van de wizard.

### Wat verandert voor de gebruiker

- Bij stap 3 (Betaling) verschijnt direct een kaartinvoerveld onder de betalingsopties wanneer "Creditcard" is geselecteerd
- Geen redirect meer naar billing.stripe.com
- Betaling wordt afgerond met een "Bevestig & Betaal" knop, alles op de FRADES-site
- Na succesvolle betaling wordt de rit direct aangemaakt en de gebruiker doorgestuurd naar de activiteitenpagina
- iDEAL en Bancontact blijven beschikbaar via Stripe's Payment Element

### Wat verandert er niet

- Wallet, Cash en Factuur betalingen blijven identiek werken
- Opgeslagen kaarten blijven beschikbaar
- Wallet top-up kan via de bestaande Stripe Checkout flow blijven (dit is een losse actie)

---

### Technisch plan

**1. Nieuwe edge function: `create-ride-payment-intent`**

Een nieuwe backend function die:
- De ritgegevens ontvangt (pickup, bestemming, prijs, wallet-bedrag, etc.)
- De rit aanmaakt in de database met status `pending_payment`
- Een Stripe PaymentIntent aanmaakt voor het te betalen bedrag (prijs minus wallet)
- De `client_secret` teruggeeft aan de frontend

Dit combineert de logica van `create-ride-checkout` (ritdata) met `create-payment-intent` (PaymentIntent aanmaken).

**2. PaymentStep aanpassen**

Wanneer "Creditcard" is geselecteerd en er geen opgeslagen kaart wordt gebruikt:
- Stripe's `PaymentElement` tonen (ondersteunt kaart, iDEAL, Bancontact automatisch)
- Dit veld verschijnt inline in de wizard

**3. BookingWizard flow aanpassen**

Bij het klikken op "Bevestigen":
1. `create-ride-payment-intent` aanroepen -> krijg `client_secret` terug
2. Met `stripe.confirmPayment()` de betaling bevestigen via het ingevulde formulier
3. Bij succes: gebruiker doorsturen naar `/portal/activity?payment=success`
4. Bij fout: foutmelding tonen, gebruiker kan opnieuw proberen

Bij opgeslagen kaart:
1. `create-ride-payment-intent` aanroepen met `payment_method_id`
2. Direct `stripe.confirmPayment()` aanroepen met de opgeslagen kaart
3. Geen extra invoer nodig

**4. BookingWizard wrappen met Stripe Elements Provider**

De `BookingWizard` moet gewrapt worden in `<Elements stripe={stripePromise}>` zodat de Stripe hooks beschikbaar zijn in de PaymentStep.

**5. Bestanden die worden aangemaakt/aangepast**

| Bestand | Actie |
|---------|-------|
| `supabase/functions/create-ride-payment-intent/index.ts` | Nieuw - combineert rit aanmaken + PaymentIntent |
| `supabase/config.toml` | Toevoegen: config voor nieuwe function |
| `src/components/booking/steps/PaymentStep.tsx` | Aanpassen - Stripe PaymentElement toevoegen |
| `src/components/booking/BookingWizard.tsx` | Aanpassen - Elements wrapper + nieuwe confirm flow |

