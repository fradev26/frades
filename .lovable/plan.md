

## Footer verbergen in app-modus

### Aanpak

De footer wordt verborgen wanneer de app draait als native Capacitor-app, maar alle juridische en contactinformatie blijft bereikbaar via een "Juridisch & Contact" sectie in de mobiele menu's (zowel klant als business).

### Wijzigingen

#### 1. Nieuwe helper: `src/lib/platform.ts`
Een klein hulpbestand dat detecteert of de app in een native Capacitor-omgeving draait:
- Controleert `window.Capacitor?.isNativePlatform()` (automatisch beschikbaar via `@capacitor/core`)
- Exporteert `isNativeApp()` als herbruikbare functie
- Fallback: `VITE_APP_MODE !== 'full'` als extra signaal

#### 2. Footer component aanpassen (`src/components/layout/Footer.tsx`)
- Importeer `isNativeApp()` en render `null` wanneer de app native draait
- Op de website (browser) blijft de footer volledig zichtbaar en ongewijzigd

#### 3. Juridische links toevoegen aan klant-menu (`src/components/layout/MobileBottomNav.tsx`)
In het bestaande `menuSheet` (hamburger-menu voor ingelogde klanten) een "Juridisch" sectie toevoegen onder de bestaande navigatie-items:
- Algemene voorwaarden (`/terms`)
- Privacybeleid (`/privacy`)
- Cookiebeleid (`/cookies`)
- Contact (`/contact`)
- FAQ (`/faq`)

Dit wordt weergegeven als een aparte groep met een klein kopje, gescheiden door een border.

#### 4. Juridische links toevoegen aan business-menu (`src/components/business/BusinessLayout.tsx`)
Dezelfde juridische links toevoegen aan het mobiele hamburger-menu van het business-portaal, zodat ook zakelijke gebruikers in de app deze pagina's kunnen bereiken.

---

### Samenvatting bestanden

| Bestand | Wijziging |
|---|---|
| `src/lib/platform.ts` | **Nieuw** -- `isNativeApp()` helper |
| `src/components/layout/Footer.tsx` | Conditioneel `null` retourneren in native modus |
| `src/components/layout/MobileBottomNav.tsx` | Juridische links toevoegen aan klant hamburger-menu |
| `src/components/business/BusinessLayout.tsx` | Juridische links toevoegen aan business hamburger-menu |

### Resultaat
- **Website (browser)**: Geen verandering, footer blijft zichtbaar
- **Native app**: Footer verborgen, juridische info bereikbaar via het hamburgermenu
