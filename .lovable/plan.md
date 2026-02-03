
# Implementatieplan: Landingspagina & Service Pagina's

## Overzicht

Dit plan beschrijft de herinrichting van de landingspagina volgens de screenshots en het aanmaken van alle bijbehorende pagina's voor de footer links en service cards.

---

## 1. Nieuwe Componenten

### 1.1 ServiceCard Component
Nieuw component voor de service kaarten zoals in de screenshot:

```text
+---------------------------+
|           [NEW]           |  <-- Optionele badge (NEW / COMING SOON)
|                           |
|      +------------+       |
|      |   [ICON]   |       |  <-- Zwart icoon met wit icoon
|      +------------+       |
|                           |
|    Airport & Port         |  <-- Titel
|       Transfers           |
+---------------------------+
```

- Props: icon, title, badge (optional), link
- Styling: Witte/lichtgrijze achtergrond, afgeronde hoeken, hover effect

### 1.2 Footer Component
Uitgebreide footer component zoals in screenshot 2:

```text
+---------------------------------------------------------------+
|           TaxiFlow - Uw rit, op uw gemak.                     |
+---------------------------------------------------------------+
|  Services      |  Bedrijf     |  Juridisch     |  Boeken     |
|  - Boeken      |  - Over ons  |  - Voorwaarden |  [email]    |
|  - Transfers   |  - Vacatures |  - Cookies     |  [telefoon] |
|  - Prive       |  - Contact   |  - Privacy     |  24/7       |
|  - Horeca      |              |                |  [locatie]  |
|  - App         |              |                |             |
+---------------------------------------------------------------+
|         © 2026 TaxiFlow - Alle rechten voorbehouden           |
+---------------------------------------------------------------+
```

---

## 2. Nieuwe Pagina's

### 2.1 Service Pagina's (4 stuks)
| Pad | Pagina | Beschrijving |
|-----|--------|--------------|
| `/services/airport-transfers` | AirportTransfers.tsx | Luchthaven & haven transfers |
| `/services/private-chauffeur` | PrivateChauffeur.tsx | Privé chauffeur service |
| `/services/horeca-events` | HorecaEvents.tsx | Horeca & evenementen |
| `/services/mobile-app` | MobileApp.tsx | Mobiele app informatie |

### 2.2 Bedrijfspagina's (3 stuks)
| Pad | Pagina | Beschrijving |
|-----|--------|--------------|
| `/about` | About.tsx | Over ons pagina |
| `/jobs` | Jobs.tsx | Vacatures pagina |
| `/contact` | Contact.tsx | Contact formulier |

### 2.3 Juridische Pagina's (3 stuks)
| Pad | Pagina | Beschrijving |
|-----|--------|--------------|
| `/terms` | Terms.tsx | Algemene voorwaarden |
| `/cookies` | Cookies.tsx | Cookie beleid |
| `/privacy` | Privacy.tsx | Privacy beleid |

---

## 3. Aanpassingen Index.tsx

### Nieuwe Structuur Landingspagina

```text
+------------------------------------------+
|              HEADER (bestaand)           |
+------------------------------------------+
|                                          |
|           BOOKING FORM SECTION           |
|  - Promo banner (10% korting)            |
|  - BookingForm component (centraal)      |
|                                          |
+------------------------------------------+
|                                          |
|           ONZE DIENSTEN SECTIE           |
|  - Titel: "Onze Diensten"                |
|  - Ondertitel beschrijving               |
|  - 4 ServiceCards (grid 4 kolommen)      |
|    - Airport & Haven Transfers           |
|    - Privé Chauffeur                     |
|    - Horeca & Events [NEW badge]         |
|    - Digitale Boeking [COMING SOON]      |
|                                          |
+------------------------------------------+
|                                          |
|           UITGEBREIDE FOOTER             |
|  - Slogan                                |
|  - 4 kolommen met links                  |
|  - Copyright                             |
|                                          |
+------------------------------------------+
```

---

## 4. Bestanden Overzicht

### Nieuwe Bestanden
```text
src/
├── components/
│   ├── layout/
│   │   └── Footer.tsx (nieuw)
│   └── services/
│       └── ServiceCard.tsx (nieuw)
├── pages/
│   ├── services/
│   │   ├── AirportTransfers.tsx
│   │   ├── PrivateChauffeur.tsx
│   │   ├── HorecaEvents.tsx
│   │   └── MobileApp.tsx
│   ├── About.tsx
│   ├── Jobs.tsx
│   ├── Contact.tsx
│   ├── Terms.tsx
│   ├── Cookies.tsx
│   └── Privacy.tsx
```

### Aangepaste Bestanden
- `src/pages/Index.tsx` - Nieuwe layout met services sectie
- `src/App.tsx` - Nieuwe routes toevoegen

---

## 5. Implementatie Details

### 5.1 ServiceCard Styling
- Witte achtergrond met subtiele schaduw
- Zwarte ronde icoon container
- Badge in rechterbovenhoek (optioneel)
- Hover: lichte border versterking
- Klikbaar: navigeert naar service pagina

### 5.2 Footer Styling
- Lichtgrijze achtergrond (bg-gray-50)
- 4 kolommen grid (responsive)
- Links met hover effect
- Contact info met iconen (Mail, Phone, MapPin, Check)
- "24/7 beschikbaar" in groen

### 5.3 Service Pagina Template
Elke service pagina bevat:
- Header component
- Hero sectie met titel en beschrijving
- Features/voordelen lijst
- CTA naar booking
- Footer component

---

## 6. Routes Configuratie

Nieuwe routes in App.tsx:
```
/services/airport-transfers
/services/private-chauffeur
/services/horeca-events
/services/mobile-app
/about
/jobs
/contact
/terms
/cookies
/privacy
```

---

## 7. Iconen per Service

| Service | Lucide Icon |
|---------|-------------|
| Airport Transfers | Plane |
| Privé Chauffeur | Clock |
| Horeca & Events | PartyPopper |
| Digitale Boeking | Smartphone |
