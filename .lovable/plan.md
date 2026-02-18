

## i18n Plan -- Stapsgewijze aanpak

Dit plan vertaalt alle hardcoded tekst op de 4 servicepagina's en 3 kleine componenten naar de `services.json` (en `common.json` / `home.json`) namespace in 4 talen (NL, EN, FR, DE).

---

### Stap 1: services.json uitbreiden (4 talen)

Voeg vertaalkeys toe aan `src/i18n/locales/{nl,en,fr,de}/services.json` voor alle 4 servicepagina's.

**Nieuwe keys per pagina:**

**privateChauffeurPage.***
- `heroTitle`, `heroSubtitle`
- `pricingOurVehicle.title`, `pricingOurVehicle.price`, `pricingOurVehicle.unit`, `pricingOurVehicle.features` (array), `pricingOurVehicle.badge`
- `pricingOwnVehicle.title`, `pricingOwnVehicle.price`, `pricingOwnVehicle.unit`, `pricingOwnVehicle.features` (array)
- `from` (="Vanaf"/"From"/"A partir de"/"Ab")
- `bookNow`
- `features` (array van 4: flexibele uren, meerdere bestemmingen, ervaren chauffeurs, transparante prijzen)
- `cta.title`, `cta.subtitle`, `cta.button`

**airportTransfersPage.***
- `heroTitle`, `heroSubtitle`
- `features` (array van 4: flight tracking, wachttijd, bagage, cruise)
- `cta.title`, `cta.subtitle`, `cta.button`

**horecaEventsPage.***
- `heroTitle`, `heroSubtitle`, `heroSubtitle2`
- `whyTitle`, `whySubtitle`
- `features` (array van 3: gastgericht, evenementen, premium)
- `partnershipTitle`, `partnershipSubtitle`, `partnershipSubtitle2`
- `partnershipServices` (array van 6)
- `contactCard.title`, `contactCard.subtitle`

**mobileAppPage.***
- `heroTitle`, `heroSubtitle`
- `whatToExpectTitle`, `whatToExpectSubtitle`
- `features` (array van 4)
- `comingNextTitle`
- `upcomingFeatures` (array van 4)

---

### Stap 2: Servicepagina's refactoren

Per pagina: import `useTranslation('services')` en vervang alle hardcoded strings door `t()` calls.

**PrivateChauffeur.tsx**
- 25+ hardcoded NL strings vervangen
- Alle pricing card tekst, features, CTA

**AirportTransfers.tsx**
- 10+ hardcoded EN strings vervangen
- Hero, features, CTA

**HorecaEvents.tsx**
- 20+ hardcoded EN strings vervangen
- Hero, features, partnership services, contact card

**MobileApp.tsx**
- 15+ hardcoded EN strings vervangen
- Hero, features, upcoming features

---

### Stap 3: Kleine fixes

**Contact.tsx** (regel 60-63)
- Vervang hardcoded labels ("E-mail", "Telefoon", "Adres", "Bereikbaar") door bestaande keys uit `common.json`: `contact.email`, `contact.phone`, `contact.address`, `contact.availability`

**Jobs.tsx** (regel 132)
- Vervang hardcoded "Apply Now" door `pageData?.applyNow` (key bestaat al in alle 4 talen in `seo.json`)

**USPBadges.tsx** (regels 5-7)
- Voeg 3 keys toe aan `home.json` in 4 talen: `uspWifi`, `uspWater`, `uspFlightTracking`
- Vervang hardcoded NL labels

---

### Samenvatting bestanden

| Bestand | Actie |
|---|---|
| `locales/nl/services.json` | Uitbreiden met ~60 keys |
| `locales/en/services.json` | Uitbreiden met ~60 keys |
| `locales/fr/services.json` | Uitbreiden met ~60 keys |
| `locales/de/services.json` | Uitbreiden met ~60 keys |
| `locales/{nl,en,fr,de}/home.json` | 3 USP keys toevoegen |
| `PrivateChauffeur.tsx` | Refactor naar t() |
| `AirportTransfers.tsx` | Refactor naar t() |
| `HorecaEvents.tsx` | Refactor naar t() |
| `MobileApp.tsx` | Refactor naar t() |
| `Contact.tsx` | 4 labels vertalen |
| `Jobs.tsx` | 1 label fixen |
| `USPBadges.tsx` | 3 labels vertalen |

