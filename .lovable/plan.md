

## Plan: Minimum boekingstijd 1u30 vooraf

Boekingen mogen pas geldig zijn als de ophaaltijd minstens 90 minuten in de toekomst ligt. Dit wordt op twee plekken afgedwongen.

### Wijzigingen

#### 1. `BookingContext.tsx` — `canProceedToStep2()` uitbreiden
- Na de bestaande checks (adres, datum, tijd), bereken `pickupDateTime` en vergelijk met `now + 90 min`
- Return `false` als de pickup te vroeg is

#### 2. `RouteTimeStep.tsx` — Visuele foutmelding tonen
- Voeg een check toe die berekent of de geselecteerde datum+tijd < now + 90 min
- Toon een waarschuwingsbericht onder het tijdveld: "Boekingen moeten minstens 1u30 op voorhand geplaatst worden"
- i18n key toevoegen in alle 4 taalbestanden (`booking.json`)

#### 3. `SelfServiceWizard.tsx` — Zelfde validatie
- De kiosk gebruikt dezelfde `BookingContext`, dus de `canProceedToStep2()` check werkt automatisch

#### 4. `EditRideDialog.tsx` — Zelfde 90-min check bij opslaan
- Bij "Save Changes" valideren dat de nieuwe pickup-tijd >= now + 90 min

#### 5. i18n bestanden (`nl/booking.json`, `en/booking.json`, `fr/booking.json`, `de/booking.json`)
- Nieuwe key `minLeadTimeWarning`: "Boekingen moeten minstens 1u30 op voorhand geplaatst worden" (+ vertalingen)

### Bestanden
1. `src/components/booking/BookingContext.tsx` — canProceedToStep2 aanpassen
2. `src/components/booking/steps/RouteTimeStep.tsx` — waarschuwing tonen
3. `src/components/rides/EditRideDialog.tsx` — validatie bij save
4. `src/i18n/locales/nl/booking.json` + `en/` + `fr/` + `de/` — nieuwe key

