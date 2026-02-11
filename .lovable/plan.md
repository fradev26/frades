

## Plan: Capacitor Dual-App Setup (Klanten + Chauffeurs)

We starten met de technische basis zodat je beide apps lokaal kunt draaien en testen. Apple Developer certificaten voegen we later toe wanneer je klaar bent voor publicatie.

### Wat we nu bouwen

**1. Capacitor installatie en configuratie**
- Capacitor packages installeren (`@capacitor/core`, `@capacitor/cli`, `@capacitor/ios`, `@capacitor/android`)
- Twee aparte configuratiebestanden aanmaken:
  - `capacitor.customer.config.ts` (App ID: `com.frades.customer`, naam: "FRADES")
  - `capacitor.driver.config.ts` (App ID: `com.frades.driver`, naam: "FRADES Chauffeur")
- Beide configuraties wijzen naar de Lovable preview URL voor hot-reload tijdens ontwikkeling

**2. App-specifieke routing**
- Een omgevingsvariabele `VITE_APP_MODE` toevoegen (`customer` of `driver`)
- In `App.tsx` de routes filteren op basis van de app-modus:
  - **Klanten-app**: Home, Booking, Portal, Wallet, Tracking, Auth
  - **Chauffeurs-app**: Chauffeur dashboard, Auth (alleen chauffeur-login)
- Gedeelde componenten (auth, chat, UI) blijven beschikbaar voor beide

**3. Build scripts**
- `package.json` scripts toevoegen:
  - `build:customer` - bouwt de klanten-versie
  - `build:driver` - bouwt de chauffeurs-versie
  - `cap:sync:customer` - synct naar iOS/Android met klanten-config
  - `cap:sync:driver` - synct naar iOS/Android met chauffeurs-config

**4. App-iconen en splash screens (placeholder)**
- Placeholder-iconen plaatsen voor beide apps (kunnen later vervangen worden door definitieve designs)

### Wat je later toevoegt (wanneer je de Apple gegevens hebt)
- Distribution Certificate en Provisioning Profiles
- Push Notification keys (.p8)
- App Store Connect entries
- Definitieve app-iconen en screenshots

### Hoe je lokaal test (na implementatie)
1. Export naar GitHub en clone lokaal
2. `npm install`
3. `npx cap add ios` en/of `npx cap add android`
4. `npm run build:customer` of `npm run build:driver`
5. `npx cap sync`
6. `npx cap run ios` (vereist Mac + Xcode) of `npx cap run android`

### Technische details

Bestanden die worden aangemaakt/gewijzigd:
- `capacitor.customer.config.ts` (nieuw)
- `capacitor.driver.config.ts` (nieuw)
- `src/App.tsx` (routing splitsen op app-modus)
- `package.json` (dependencies + scripts)
- `src/config/appMode.ts` (nieuw - helper voor app-modus detectie)

