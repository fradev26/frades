
## Status

**Fase 1-3 voltooid** ✅
- i18next, react-i18next, i18next-browser-languagedetector geïnstalleerd
- i18n configuratie aangemaakt (`src/i18n/index.ts`)
- Vertaalbestanden aangemaakt voor NL, EN, FR, DE (common, navigation, booking, auth)
- LanguageSwitcher component aangemaakt
- Header component geïntegreerd met i18n

**Volgende stappen:**
- Vertalen van overige componenten (Footer, MobileBottomNav, AuthForm, booking wizard, etc.)

---

# Plan: Meertalige Ondersteuning (NL, EN, FR, DE)

## Samenvatting

Dit plan implementeert een volledig i18n (internationalisatie) systeem waarmee alle gebruikersgerichte teksten vertaald kunnen worden naar Nederlands, Engels, Frans en Duits.

---

## Huidige Situatie

| Aspect | Status |
|--------|--------|
| Huidige talen | Mix van Nederlands en Engels |
| i18n library | ✅ react-i18next geïnstalleerd |
| Taalwisseling | ✅ LanguageSwitcher component |
| Vertalingen | Deels gemigreerd |

---

## Technische Aanpak

### Gekozen library: `react-i18next`

| Alternatief | Reden voor/tegen |
|-------------|------------------|
| **react-i18next** ✅ | Industriestandaard, grote community, lazy loading, namespace support |
| react-intl | Complexer, minder populair |
| Handmatig | Niet schaalbaar |

---

## Nieuwe Bestanden

### Mappenstructuur

```text
src/
├── i18n/
│   ├── index.ts                 # i18n configuratie
│   └── locales/
│       ├── nl/
│       │   ├── common.json      # Algemene termen
│       │   ├── navigation.json  # Header, footer, menu
│       │   ├── booking.json     # Booking wizard
│       │   ├── services.json    # Dienstenpagina's
│       │   ├── auth.json        # Login/registratie
│       │   ├── portal.json      # Klantportaal
│       │   └── legal.json       # Terms, privacy, cookies
│       ├── en/
│       │   └── ... (zelfde structuur)
│       ├── fr/
│       │   └── ...
│       └── de/
│           └── ...
└── components/
    └── layout/
        └── LanguageSwitcher.tsx # Nieuwe component
```

---

## Implementatie Details

### 1. i18n Configuratie

```typescript
// src/i18n/index.ts
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

i18n.use(initReactI18next).init({
  lng: 'nl',           // Standaardtaal
  fallbackLng: 'nl',
  supportedLngs: ['nl', 'en', 'fr', 'de'],
  ns: ['common', 'navigation', 'booking', 'services', 'auth', 'portal', 'legal'],
  defaultNS: 'common',
  interpolation: { escapeValue: false },
});
```

### 2. Voorbeeld Vertaalbestand

```json
// src/i18n/locales/nl/navigation.json
{
  "bookRide": "Boek een rit",
  "login": "Inloggen",
  "logout": "Uitloggen",
  "services": "Services",
  "company": "Bedrijf",
  "legal": "Juridisch",
  "aboutUs": "Over ons",
  "contact": "Contact",
  "careers": "Vacatures"
}

// src/i18n/locales/en/navigation.json
{
  "bookRide": "Book a Ride",
  "login": "Login",
  "logout": "Logout",
  ...
}
```

### 3. Taalwisselaar Component

```typescript
// src/components/layout/LanguageSwitcher.tsx
const languages = [
  { code: 'nl', label: 'NL', flag: '🇳🇱' },
  { code: 'en', label: 'EN', flag: '🇬🇧' },
  { code: 'fr', label: 'FR', flag: '🇫🇷' },
  { code: 'de', label: 'DE', flag: '🇩🇪' },
];
```

### 4. Gebruik in Componenten

```typescript
// Vóór
<h1>Onze Diensten</h1>

// Na
import { useTranslation } from 'react-i18next';
const { t } = useTranslation('services');
<h1>{t('ourServices')}</h1>
```

---

## Te Vertalen Pagina's & Componenten

### Klantgerichte Pagina's

| Pagina | Namespace |
|--------|-----------|
| Homepage (`Index.tsx`) | `common`, `booking` |
| About (`About.tsx`) | `services` |
| Contact (`Contact.tsx`) | `common` |
| Services (4 pagina's) | `services` |
| Auth (`Auth.tsx`) | `auth` |
| Terms, Privacy, Cookies | `legal` |
| Jobs | `common` |

### Booking Wizard

| Component | Namespace |
|-----------|-----------|
| `BookingModeToggle.tsx` | `booking` |
| `RouteTimeStep.tsx` | `booking` |
| `VehicleStep.tsx` | `booking` |
| `PaymentStep.tsx` | `booking` |
| `QuoteRequestDialog.tsx` | `booking` |

### Layout Componenten

| Component | Namespace |
|-----------|-----------|
| `Header.tsx` | `navigation` |
| `Footer.tsx` | `navigation` |
| `MobileBottomNav.tsx` | `navigation` |

### Portal Pagina's

| Pagina | Namespace |
|--------|-----------|
| Account | `portal` |
| Activity | `portal` |
| Wallet | `portal` |
| Preferences | `portal` |

---

## Taalvoorkeur Opslag

| Methode | Implementatie |
|---------|---------------|
| Browser localStorage | `i18n-lng` key |
| URL parameter | `?lang=en` (optioneel) |
| User preference | In `profiles` tabel (ingelogde gebruikers) |

---

## Fasering

| Fase | Onderdeel | Geschatte vertaalregels |
|------|-----------|-------------------------|
| 1 | Library setup + configuratie | - |
| 2 | Taalwisselaar component | - |
| 3 | Navigation namespace | ~50 regels |
| 4 | Common namespace | ~100 regels |
| 5 | Booking namespace | ~150 regels |
| 6 | Services namespace | ~200 regels |
| 7 | Auth namespace | ~50 regels |
| 8 | Portal namespace | ~100 regels |
| 9 | Legal namespace | ~500 regels |

**Totaal: ~1150 vertaalregels × 4 talen**

---

## UI/UX Integratie

### Taalwisselaar Locatie

- **Header** (desktop): Rechtsboven, naast login button
- **Footer**: Onder contactgegevens
- **Mobile**: In hamburger menu of preferences

### Visueel Ontwerp

```text
┌────────────────────────────────────┐
│  🇳🇱 NL ▼                           │
│  ├── 🇳🇱 Nederlands                 │
│  ├── 🇬🇧 English                    │
│  ├── 🇫🇷 Français                   │
│  └── 🇩🇪 Deutsch                    │
└────────────────────────────────────┘
```

---

## Dependencies

```json
{
  "i18next": "^24.x",
  "react-i18next": "^15.x",
  "i18next-browser-languagedetector": "^8.x"
}
```

---

## Scope Afbakening

### Wel Vertalen

- Alle klantgerichte UI teksten
- Foutmeldingen en toasts
- Form labels en placeholders
- Button teksten
- Page titles en meta descriptions

### Niet Vertalen (Admin)

- Admin dashboard (blijft Nederlands)
- Driver dashboard (blijft Nederlands)
- Database content (zone names, vehicle names)

---

## Voordelen

| Aspect | Verbetering |
|--------|-------------|
| Bereik | Toegankelijk voor FR/DE klanten |
| SEO | Betere vindbaarheid in andere talen |
| Professionaliteit | Gepolijste internationale uitstraling |
| Schaalbaarheid | Eenvoudig nieuwe talen toevoegen |

