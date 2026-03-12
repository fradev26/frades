

## Visuele optimalisatie Kiosk Self-Service

### Bevindingen uit test
- Header branding werkt goed: groot logo, slogan, subtekst
- Step indicator toont iconen met labels en scale-effect op actieve stap
- Autocomplete & layout werken correct op kiosk-formaat
- **Taal mismatch**: RouteTimeStep toont Engelse tekst ("Book your ride") terwijl kiosk Nederlands moet zijn — taal moet geforceerd worden op NL
- Step indicator connector-lijnen zijn dun en subtiel; kunnen visueler

### Wijzigingen

#### 1. Taal forceren op NL (`SelfService.tsx`)
- Bij mount `i18n.changeLanguage('nl')` aanroepen zodat alle gedeelde componenten (RouteTimeStep, VehicleStep) ook Nederlands tonen
- Dit is essentieel voor een Belgische kiosk

#### 2. Step indicator visueel versterken (`SelfServiceWizard.tsx`)
- Connector-lijn dikker maken (h-0.5 → h-1) en subtiele animatie toevoegen
- Voltooide stappen: vinkje (Check icoon) tonen i.p.v. het oorspronkelijke icoon, consistent met de booking wizard
- Actieve stap: subtiele pulse/ring animatie toevoegen voor extra aandacht
- Icoon-cirkel iets groter op kiosk (w-12 h-12 → w-14 h-14) voor betere touch-zichtbaarheid

#### 3. Navigatieknoppen visueel verbeteren (`SelfServiceWizard.tsx`)
- "Bevestig & Betaal" knop extra opvallend maken met een gradient of accent-kleur
- "Annuleer" knop subtieler (ghost variant i.p.v. outline) om per ongeluk aanklikken te voorkomen

#### 4. Content spacing verfijnen
- Meer verticale ruimte tussen step indicator en content
- Step content area iets hoger minimum (min-h-[360px] → min-h-[400px])

### Bestanden
- `src/pages/SelfService.tsx` — taal forceren
- `src/components/selfservice/SelfServiceWizard.tsx` — step indicator, navigatie, spacing
