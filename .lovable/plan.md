

## Plan: Snelle Rit Inplannen vanuit Chauffeur-App

### Doel
Een chauffeur die een telefoontje of SMS van een klant ontvangt, kan in max 3 taps een rit inplannen — zonder de volledige boekingswizard te doorlopen.

### UI Ontwerp

```text
┌─────────────────────────────────┐
│  [+] Rit Inplannen              │  ← FAB-knop op DayPlanningTab
└─────────────────────────────────┘
         ↓ opent Sheet (bottom drawer)
┌─────────────────────────────────┐
│  📞 Nieuwe Rit Inplannen        │
│                                 │
│  Klant naam          [________] │
│  Telefoon            [________] │
│                                 │
│  📍 Ophaaladres     [autocomplete] │
│  📍 Bestemmingsadres[autocomplete] │
│                                 │
│  📅 Datum & Tijd    [picker___] │
│  👥 Passagiers      [1] [2] [3] [4+] │
│                                 │
│  💬 Notities        [________] │
│                                 │
│  [     Rit Inplannen     ]      │
└─────────────────────────────────┘
```

### Wijzigingen

**1. Nieuw component: `src/components/driver/QuickBookRideSheet.tsx`**
- Sheet/drawer UI met formulier
- Hergebruikt `AddressAutocomplete` voor ophaal- en bestemmingsadres (met lat/lng)
- Datum/tijd picker met standaard "nu + 30 min"
- Klantnaam + telefoon velden
- Passagiersaantal selector (chips 1-4+)
- Optioneel notitieveld
- Submit roept `create-direct-ride` edge function aan met `paymentMethod: "cash"` en de chauffeur's eigen `vehicleId`
- Na succes: toast + sluit sheet + invalidate driver rides query

**2. Update: `src/components/driver/tabs/DayPlanningTab.tsx`**
- Voeg een prominente FAB-knop toe (Plus-icoon) naast de StreetRideMeter
- Of als alternatief: een compacte "Rit Inplannen" knop bovenaan de upcoming rides sectie
- Knop opent de `QuickBookRideSheet`

**3. Vertalingen: `src/i18n/locales/nl/driver.json` + `en/driver.json`**
- Nieuwe keys onder `quickBook`: titel, veldlabels, submit-knop, success/error toasts

### Technische Details

- **Edge function hergebruik**: `create-direct-ride` accepteert al alle benodigde velden (pickupAddress, destinationAddress, pickupTime, customerEmail/Phone, vehicleId, paymentMethod)
- De chauffeur's `vehicleId` wordt uit `driver.vehicle_id` gehaald zodat de rit direct aan zijn wagen gekoppeld wordt
- `customerEmail` is optioneel in de UI — als leeg wordt een placeholder email gegenereerd (bijv. `walk-in-{timestamp}@frades.be`)
- Prijs wordt niet berekend door de chauffeur — de edge function of admin bepaalt dit later. Standaard `price: 0` meesturen
- De rit krijgt status `accepted` direct (niet pending), want de chauffeur plant hem zelf in

### Bestanden
- **Nieuw**: `src/components/driver/QuickBookRideSheet.tsx`
- **Update**: `src/components/driver/tabs/DayPlanningTab.tsx`
- **Update**: `src/i18n/locales/nl/driver.json`
- **Update**: `src/i18n/locales/en/driver.json`

