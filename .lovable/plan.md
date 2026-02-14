
## Stripe layout terugzetten + Apple Pay toevoegen

### Wat verandert

- De Stripe `PaymentElement` layout wordt teruggezet van accordion naar **tabs** (de originele horizontale weergave)
- Er wordt een **Express Checkout Element** toegevoegd boven het betaalformulier, waarmee Apple Pay (en Google Pay) als aparte snelknop beschikbaar wordt
- Gebruikers op Apple-apparaten zien een Apple Pay knop; op Android-apparaten verschijnt Google Pay

### Technisch

Enkel `src/components/booking/steps/PaymentStep.tsx` wordt aangepast:

1. **PaymentElement layout** terug naar `"tabs"`
2. **ExpressCheckoutElement** importeren uit `@stripe/react-stripe-js` en tonen boven het PaymentElement wanneer een `clientSecret` beschikbaar is
3. De `onConfirm` callback van het ExpressCheckoutElement koppelen aan de bestaande betalingsbevestiging (dezelfde flow als de normale Stripe betaling)

```
[Stripe betaalopties sectie]

+----------------------------------+
| [Apple Pay knop]                 |  <-- ExpressCheckoutElement (alleen zichtbaar als Apple Pay beschikbaar is)
+----------------------------------+
|  Of betaal met                   |
+----------------------------------+
| Kaart | iDEAL | Bancontact | ... |  <-- PaymentElement met tabs layout
|  [kaartvelden]                   |
+----------------------------------+
```

Geen nieuwe bestanden of edge functions nodig -- alleen een UI-wijziging in PaymentStep.
