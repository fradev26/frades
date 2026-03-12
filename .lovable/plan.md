

## Plan: Kiosk Self-Service pagina optimaliseren

### Huidige situatie
De selfservice pagina is functioneel maar visueel basic: een smalle header met logo, generieke tekst "Boek hier uw chauffeur", en een standaard wizard in een kleine container. Niet geoptimaliseerd voor een kiosk-scherm (groot touchscreen, geen toetsenbord).

### Wijzigingen

#### 1. Header & Branding verbeteren (`SelfService.tsx`)
- Logo groter maken (h-8 naar h-12/h-14) voor zichtbaarheid op kiosk
- Slogan **"Your ride, done right."** toevoegen onder het logo in een elegante, lichtere stijl
- Subtekst "Boek hier uw chauffeur" behouden maar als secundaire tekst onder de slogan
- Header visueel versterken met meer padding en een subtiele gradient of schaduw

#### 2. Layout optimaliseren voor kiosk (`SelfService.tsx`)
- Wizard container breder maken (max-w-lg naar max-w-2xl) om de kiosk-breedte beter te benutten
- Content verticaal centreren in het beschikbare scherm
- Meer ademruimte rondom de wizard

#### 3. Wizard UX verbeteren (`SelfServiceWizard.tsx`)
- Step indicator visueel upgraden: grotere cirkels (w-10 h-10 naar w-12 h-12), duidelijkere labels, iconen toevoegen (MapPin, Car, CreditCard) in plaats van nummers
- Connector-lijn tussen stappen visueler maken
- Navigatieknoppen groter en meer touch-friendly (h-14 naar h-16)
- Actieve stap duidelijker highlighten met een schaaleffect

#### 4. Success scherm verbeteren (`SelfService.tsx`)
- Logo en slogan ook op het success-scherm tonen voor consistente branding
- Groter en duidelijker bevestigingsicoon
- Countdown-indicator toevoegen zodat gebruiker ziet wanneer het scherm reset

#### 5. Payment stap verfijnen (`KioskPaymentStep.tsx`)
- Input velden groter maken (h-12 naar h-14) voor touch
- Prijsweergave prominenter met grotere typografie
- "Veilige betaling via Stripe" tekst vervangen door een meer branded, neutrale tekst zoals "Veilige betaling"

### Bestanden die aangepast worden
- `src/pages/SelfService.tsx` -- header, layout, success scherm
- `src/components/selfservice/SelfServiceWizard.tsx` -- step indicator, navigatie
- `src/components/selfservice/KioskPaymentStep.tsx` -- input sizing, branding

