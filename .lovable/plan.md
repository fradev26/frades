

## Stripe PaymentElement layout aanpassen

De Stripe `PaymentElement` in de booking wizard toont betaalmethodes (Kaart, iDEAL, Bancontact, Klarna) momenteel als `"tabs"`. Dit wordt aangepast naar een **accordion layout** -- precies zoals in het screenshot met verticale opties en radio buttons.

### Wat verandert

- De Stripe betaalmethodes worden weergegeven als een verticale accordion met radio buttons in plaats van horizontale tabs
- Elke betaalmethode (Kaart, iDEAL, Bancontact, etc.) krijgt een eigen rij met icoon en label
- Geselecteerde methode klapt open en toont de invoervelden

### Technisch

Enkel een wijziging in `src/components/booking/steps/PaymentStep.tsx`:

De `PaymentElement` options worden aangepast van:
```typescript
layout: "tabs"
```
naar:
```typescript
layout: {
  type: "accordion",
  defaultCollapsed: false,
  radios: true,
  spacedAccordionItems: true,
}
```

Dit is een configuratie-wijziging van 1 regel -- er worden geen nieuwe bestanden aangemaakt.

