

## Aanpak: 3 Losse Apps (Driver, Klant, Business)

### Huidige situatie

Er is al een solide basis aanwezig:
- **`VITE_APP_MODE`** env var stuurt welke routes geladen worden (`customer`, `driver`, `full`)
- **Conditional lazy loading** in `App.tsx` sluit ongebruikte pagina's uit van de bundel
- **Aparte Capacitor configs** voor `com.frades.customer` en `com.frades.driver`
- De `isCustomerApp()` / `isDriverApp()` helpers in `src/config/appMode.ts`

### Wat ontbreekt: Business als derde modus

De business-pagina's zitten nu gebundeld in de `customerPages` groep. Er is geen aparte `business` modus.

### Aanbevolen aanpak

**Eén codebase, drie build-profielen** — geen aparte repositories nodig. Elke app is een Vite build met een andere `VITE_APP_MODE`.

```text
┌─────────────────────────────────────────┐
│           Eén React codebase            │
├──────────┬──────────┬───────────────────┤
│ MODE=    │ MODE=    │ MODE=             │
│ customer │ driver   │ business          │
├──────────┼──────────┼───────────────────┤
│ Homepage │ /chauff  │ /business/*       │
│ Booking  │ Ritten   │ AI Dashboard      │
│ Portal   │ Omzet    │ Boekingen         │
│ Wallet   │ Profiel  │ Facturatie        │
│ Services │          │ Team              │
│ Admin    │          │                   │
└──────────┴──────────┴───────────────────┘
  Capacitor    Capacitor    Capacitor/PWA
  iOS/Android  iOS/Android  iOS/Android
```

### Wijzigingen

#### 1. `src/config/appMode.ts` — Nieuwe modus toevoegen
- `AppMode` uitbreiden met `'business'`
- Nieuwe helper `isBusinessApp()` die `true` retourneert voor `business` en `full`
- `isCustomerApp()` retourneert `false` voor `business` modus

#### 2. `src/App.tsx` — Business routes afsplitsen
- Business-pagina's verplaatsen van `customerPages` naar een apart `businessPages` blok dat alleen laadt als `isBusinessApp()` true is
- Nieuwe `BusinessRoutes` component naast de bestaande `CustomerRoutes`
- Root route `/` redirect naar `/business` wanneer `MODE=business`

#### 3. `capacitor.business.config.ts` — Nieuw Capacitor config
- `appId: 'com.frades.business'`
- `appName: 'Frades Business'`

#### 4. `package.json` — Build scripts per modus
Drie build-commando's toevoegen:
```
"build:customer": "VITE_APP_MODE=customer vite build"
"build:driver":   "VITE_APP_MODE=driver vite build"
"build:business": "VITE_APP_MODE=business vite build"
```

#### 5. Business-specifieke navigatie
- De `BusinessLayout` bevat al een volledig hamburgermenu en sidebar — dit werkt standalone
- Auth redirect na login: wanneer `MODE=business`, redirect naar `/business` i.p.v. `/`

#### 6. `src/components/auth/AuthForm.tsx` — Mode-aware redirect
- Na succesvolle login: check `getAppMode()` om naar de juiste landing page te sturen

### Bestanden

1. `src/config/appMode.ts` — `business` modus + `isBusinessApp()` helper
2. `src/App.tsx` — `businessPages` groep, `BusinessRoutes`, root redirect
3. `capacitor.business.config.ts` — nieuw bestand
4. `package.json` — build scripts
5. `src/components/auth/AuthForm.tsx` — mode-aware redirect na login
6. `src/pages/Auth.tsx` — mode-aware redirect als al ingelogd

### Resultaat
- **Driver app**: `VITE_APP_MODE=driver` → alleen `/chauffeur` + `/auth`
- **Customer app**: `VITE_APP_MODE=customer` → alles behalve business-specifieke routes
- **Business app**: `VITE_APP_MODE=business` → alleen `/business/*` + `/auth` + juridische pagina's
- **Web (full)**: `VITE_APP_MODE=full` → alle routes (huidige gedrag, ongewijzigd)

