

## Robuustheidsanalyse -- App-Readiness Rapport

### Huidige status: GOED, met verbeterpunten

De codebase is al goed opgezet voor app-ontwikkeling met Capacitor. Hieronder een overzicht van wat al goed is en wat verbeterd moet worden.

---

### Wat al goed is

- **Dual-app architectuur**: `VITE_APP_MODE` (customer/driver/full) met aparte Capacitor configs
- **Safe area support**: `viewport-fit=cover`, `pt-safe`/`pb-safe` CSS utilities, correct toegepast in headers en bottom navs
- **Keyboard handling**: `useKeyboardHeight` hook via Visual Viewport API
- **Overflow preventie**: `max-width: 100%; overflow-x: hidden` op html/body/#root
- **iOS zoom preventie**: `maximum-scale=1.0` in viewport meta
- **Auth systeem**: Robuust met rollen (admin/driver/customer/business), protected routes, session persistence
- **i18n**: 4 talen (NL, EN, FR, DE) volledig geimplementeerd
- **SEO**: Canonical URLs, hreflang, Open Graph, structured data, sitemap, robots.txt
- **Capacitor configs**: Klant (`com.frades.customer`) en Chauffeur (`com.frades.driver`) met StatusBar en SplashScreen plugins

---

### Gevonden problemen en verbeteringen

#### 1. KRITIEK: Geen Error Boundary
Er is geen React Error Boundary in de app. Een crash in eender welk component laat de hele app vastlopen met een wit scherm -- fataal voor native apps waar gebruikers geen browser-refresh hebben.

**Oplossing**: Een `ErrorBoundary` component toevoegen rondom de app in `App.tsx` met een gebruiksvriendelijk fallback-scherm en een "Opnieuw proberen" knop.

#### 2. KRITIEK: Geen code splitting / lazy loading
Alle 60+ pagina's worden in een enkele bundle geladen. Dit vertraagt de opstarttijd aanzienlijk, vooral op mobiele netwerken en bij native app cold starts.

**Oplossing**: `React.lazy()` + `Suspense` toevoegen voor alle pagina-routes. Dit splitst de bundle in kleinere chunks die on-demand geladen worden.

#### 3. BELANGRIJK: Driver header mist `pt-safe` padding
De chauffeur-pagina header (`Chauffeur.tsx` regel 68) gebruikt `sticky top-0` maar heeft geen `pt-safe` voor de iOS notch. Op iPhones zonder home-button overlapt de statusbalk de header-content.

**Oplossing**: Dezelfde twee-lagen structuur toepassen als in BusinessLayout: buitenste wrapper met `pt-safe`, binnenste container met de content.

#### 4. BELANGRIJK: Driver bottom nav mist `md:hidden`
De `DriverBottomNav` component toont zich op alle schermformaten. Op desktop/tablet is dit ongewenst.

**Oplossing**: `md:hidden` toevoegen aan de driver bottom nav wrapper.

#### 5. BELANGRIJK: Customer portal sub-pagina header mist `pt-safe`
In `MobileBottomNav.tsx` (regel 185-196), de niet-homepage header voor ingelogde klanten heeft geen `pt-safe` padding. Op iPhones overlapt de statusbalk de hamburgermenu-knop.

**Oplossing**: Dezelfde twee-lagen structuur toepassen met `pt-safe` op de wrapper.

#### 6. MEDIUM: Dubbel laden van Inter font
In `index.css` wordt het Inter font twee keer geimporteerd (regel 5 en 7), een keer met gewichten en een keer zonder. Dit vertraagt het laden.

**Oplossing**: De tweede, overbodige import verwijderen.

#### 7. MEDIUM: Business/FAQ sitemap ontbreekt
De sitemap bevat geen `/business/landing` pagina, die publiek toegankelijk is. Ook ontbreekt de FAQ-landingspagina op de business-routes.

**Oplossing**: `/business/landing` toevoegen aan de sitemap.

---

### Technische wijzigingen

#### Bestanden die worden aangemaakt:
- `src/components/ErrorBoundary.tsx` -- React Error Boundary component

#### Bestanden die worden gewijzigd:

| Bestand | Wijziging |
|---|---|
| `src/App.tsx` | Lazy loading imports + Suspense wrapper + ErrorBoundary wrapper |
| `src/pages/Chauffeur.tsx` | Header structuur: `pt-safe` toevoegen via twee-lagen patroon |
| `src/components/driver/DriverBottomNav.tsx` | `md:hidden` toevoegen aan nav |
| `src/components/layout/MobileBottomNav.tsx` | `pt-safe` toevoegen aan sub-pagina header |
| `src/index.css` | Dubbele Inter import verwijderen |
| `public/sitemap.xml` | `/business/landing` toevoegen |

---

### Samenvatting prioriteiten

| Prioriteit | Item | Impact |
|---|---|---|
| KRITIEK | Error Boundary | Voorkomt wit scherm crashes in native apps |
| KRITIEK | Code splitting | Snellere opstarttijd (van 1 grote bundle naar kleine chunks) |
| BELANGRIJK | Driver header pt-safe | Notch overlap op iPhone |
| BELANGRIJK | Driver bottom nav md:hidden | Desktop layout correctie |
| BELANGRIJK | Customer sub-pagina pt-safe | Notch overlap op iPhone |
| MEDIUM | Dubbele font import | Sneller laden |
| MEDIUM | Sitemap update | SEO voor business landing |

