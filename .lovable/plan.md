

# Boekingsformulier beschikbaar voor niet-ingelogde gebruikers

## Huidige situatie

Het boekingsformulier werkt technisch al voor gasten — de backend (`create-ride-payment-intent`) maakt automatisch een account aan. Het probleem zit in de **PaymentStep UI**:

- Er worden 4 betaalopties getoond (Wallet, Kaart, Cash, Factuur), waarvan 3 uitgeschakeld zijn voor gasten
- De standaard betaalmethode is `null`, waardoor gasten handmatig "Kaart" moeten selecteren
- De uitgeschakelde opties (met "geen saldo", "eerst 1 rit voltooien", "alleen zakelijk") zijn verwarrend voor nieuwe bezoekers

## Oplossing

### 1. PaymentStep.tsx — Vereenvoudigd betalingsscherm voor gasten

- **Automatisch Stripe selecteren** als er geen gebruiker is ingelogd
- **Alleen relevante betaalopties tonen** voor gasten: enkel "Creditcard / Bancontact / iDEAL" (Stripe) + Apple Pay
- Wallet, Cash en Factuur verbergen voor niet-ingelogde gebruikers (niet "disabled" tonen, maar helemaal weglaten)

### 2. BookingWizard.tsx — Geen blokkering op niet-ingelogd

- Controleren dat de `handleComplete` flow correct werkt zonder `user` (dit is al het geval)
- De redirect na betaling aanpassen: gasten gaan naar een bevestigingspagina i.p.v. `/portal/activity`

## Technische details

### PaymentStep.tsx wijzigingen

```text
- Filter paymentOptions: als !user, toon alleen "stripe"
- useEffect: als !user en selectedPaymentMethod === null, auto-select "stripe"
- Apple Pay blijft beschikbaar voor gasten (werkt al)
```

### BookingWizard.tsx wijzigingen

```text
- Redirect URL na guest betaling: /portal/activity?payment=success 
  (werkt al, guest krijgt na account-activatie toegang)
- Geen wijzigingen nodig in handleComplete (backend handelt guest-flow af)
```

## Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/components/booking/steps/PaymentStep.tsx` | Betaalopties filteren voor gasten, auto-select Stripe |

