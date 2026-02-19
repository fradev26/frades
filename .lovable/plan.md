
# Fase 5b+: Business Portaal - Pagina's Beter Vullen

## Probleem
Alle business pagina's gebruiken restrictieve `max-w-2xl` of `max-w-3xl` containers, waardoor er op desktop veel witruimte/lege ruimte overblijft. De screenshot toont dit duidelijk: het profiel vult slechts ~50% van het scherm. Het dashboard heeft te weinig content en de cards zijn te compact.

---

## Per Pagina: Analyse en Aanpassingen

### 1. Business Dashboard (`/business`)
**Probleem:** Slechts 3 KPI-cards en 2 snelkoppelingen. Veel lege ruimte onder de fold.
**Oplossing:**
- Verwijder `max-w-5xl` beperking, laat content de volledige breedte vullen
- Voeg een vierde KPI-card toe: "Corporate Premium status" met progressiebalk (X/8 ritten)
- Voeg een sectie "Recente ritten" toe: de laatste 3-5 ritten als compacte rijen
- Voeg een derde quick action toe: "24/7 Support"
- Maak de welkomst-sectie visueel rijker met een subtiel achtergrondpatroon

### 2. Business Profiel (`/business/profile`)
**Probleem:** `max-w-2xl` maakt de pagina smal. Veel witruimte rechts (zie screenshot).
**Oplossing:**
- Verwijder `max-w-2xl`, gebruik een 2-koloms layout op desktop
- Linkerkolom: Bedrijfsgegevens formulier (bestaande card, maar breder)
- Rechterkolom: Premium status card + een "Account overzicht" card met e-mail, laatst ingelogd, totaal ritten
- Formuliervelden op 1 rij op desktop (grid-cols-2 blijft, maar de card neemt meer ruimte)

### 3. Business Boekingen (`/business/bookings`)
**Probleem:** `max-w-3xl` beperking. Ride cards gebruiken niet de volle breedte.
**Oplossing:**
- Verwijder `max-w-3xl`, gebruik volledige breedte
- Voeg een samenvattingsbalk toe boven de tabs met totaal aankomende/actieve/afgeronde ritten als inline badges
- Lege states rijker maken met een illustratieve tekst en CTA-knop "Boek uw eerste rit"

### 4. Business Facturatie (`/business/invoices`)
**Probleem:** `max-w-3xl` beperking. Factuurkaarten zijn compact.
**Oplossing:**
- Verwijder `max-w-3xl`, gebruik volledige breedte
- Maak de "Lopende maand" card een 2-koloms layout: links het bedrag + ritten, rechts de type-breakdown
- Factuurlijst als tabelformaat op desktop (kolommen: nummer, periode, bedrag, status, download)

### 5. Business Booking (`/business/book`)
**Probleem:** `max-w-2xl` beperking. Booking form is smal.
**Oplossing:**
- Verwijder `max-w-2xl`, gebruik `max-w-4xl`
- RideTypeSelector: op desktop 4 kolommen i.p.v. 2
- Voeg een zijpaneel toe met "Uw voordelen" (geen surge, maandfacturatie, vluchttracking)

### 6. Business Support (`/business/support`)
**Probleem:** `max-w-2xl` beperking. Slechts 3 contactkaarten.
**Oplossing:**
- Verwijder `max-w-2xl`
- Voeg een FAQ-sectie toe met 3-4 veelgestelde vragen als accordeon
- Voeg openingsuren/beschikbaarheid info toe

---

## Technische Details

### Gewijzigde bestanden
| Bestand | Wijziging |
|---------|-----------|
| `src/pages/business/BusinessDashboard.tsx` | Verwijder max-width, voeg KPI-card, recente ritten sectie, extra quick action toe |
| `src/pages/business/BusinessProfile.tsx` | 2-koloms layout, verwijder max-w-2xl, extra info cards |
| `src/pages/business/BusinessBookings.tsx` | Verwijder max-w-3xl, samenvattingsbalk, betere lege states |
| `src/pages/business/BusinessInvoices.tsx` | Verwijder max-w-3xl, 2-koloms summary, tabel voor facturen |
| `src/pages/business/BusinessBooking.tsx` | max-w-4xl, 4-koloms ride type selector, voordelen panel |
| `src/pages/business/BusinessSupport.tsx` | Verwijder max-w-2xl, FAQ sectie toevoegen |
| `src/components/business/RideTypeSelector.tsx` | Responsive grid: 4 kolommen op desktop |

### Geen database wijzigingen nodig
Alle data-hooks bestaan reeds. De wijzigingen zijn puur visueel/layout.
