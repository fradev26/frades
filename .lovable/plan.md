

## Plan: Stap 0 — Taalkeuzescherm voor kiosk

### Concept
Een fullscreen welkomstscherm dat als "attractiescherm" fungeert. Van meters afstand moet duidelijk zijn dat je hier een taxi kunt boeken. Groot logo, grote headline, en 4 grote taalknoppen (NL, EN, FR, DE) met vlaggen. Na taalkeuze wordt `i18n.changeLanguage()` aangeroepen en gaat de wizard verder.

### Wijzigingen

#### `src/pages/SelfService.tsx`
- Nieuwe state `selectedLanguage: string | null` — begint op `null`
- Wanneer `null`: toon fullscreen welkomstscherm (Stap 0)
- Welkomstscherm bevat:
  - Groot logo (h-20+) gecentreerd
  - Slogan "Your ride, done right." in elegante typografie
  - Grote, opvallende headline in 4 talen: **"Boek uw chauffeur / Book your chauffeur"** — zichtbaar van meters afstand (text-4xl/5xl)
  - 4 grote taalknoppen (ca. 160x80px) met vlag-emoji + taalnaam: 🇳🇱 Nederlands, 🇬🇧 English, 🇫🇷 Français, 🇩🇪 Deutsch
  - Subtiele animatie (pulse of fade) om aandacht te trekken
- Bij klik op taalknop: `i18n.changeLanguage(code)`, `setSelectedLanguage(code)` → wizard verschijnt
- `resetKiosk` reset ook `selectedLanguage` naar `null` zodat het attractiescherm terugkomt na idle/reset
- Header toont gekozen taal niet meer hardcoded Nederlands maar past mee aan

#### `src/components/selfservice/SelfServiceWizard.tsx`
- Geen wijzigingen nodig — de wizard start gewoon bij stap 1 zoals nu

### Bestanden
- `src/pages/SelfService.tsx` — welkomstscherm + taalkeuze + reset-logica

