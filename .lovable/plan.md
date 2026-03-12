

## Plan: `/restaurant` — iPad-geoptimaliseerde kiosk

### Wat
Een nieuwe route `/restaurant` die dezelfde functionaliteit biedt als `/selfservice`, maar geoptimaliseerd voor een iPad in liggende/platte weergave (tablet op tafel). Dezelfde logica: taalkeuzescherm → wizard → betaling → success → auto-reset.

### Aanpak
Hergebruik maximaal — maak een dunne wrapper-pagina die `SelfService` logica dupliceert maar met aangepaste styling voor tablet/flatlay gebruik.

### Wijzigingen

#### 1. `src/pages/Restaurant.tsx` — nieuw bestand
- Kopie van `SelfService.tsx` logica (states, idle timeout, reset, taalkeuzescherm, wizard)
- Aangepaste styling voor iPad/tablet flatlay:
  - Compactere padding en marges
  - Kleinere logo en headline (h-16 ipv h-24, text-4xl ipv text-7xl)
  - Taalknoppen in 4 kolommen (1 rij) ipv 2x2 grid
  - Wizard: `max-w-xl` ipv `max-w-2xl`, compactere header
  - Kleinere navigatieknoppen (`h-12` ipv `h-16`)
  - Payment success URL: `/restaurant?payment=success`
- Geen login-knop nodig (restaurant context)

#### 2. `src/App.tsx` — route toevoegen
- Lazy import voor `Restaurant`
- Route: `<Route path="/restaurant" element={<Restaurant />} />`

#### 3. `src/components/layout/MobileBottomNav.tsx` — verbergen
- Voeg `/restaurant` toe aan de routes waar de bottom nav verborgen wordt

### Bestanden
- `src/pages/Restaurant.tsx` — nieuw
- `src/App.tsx` — route toevoegen
- `src/components/layout/MobileBottomNav.tsx` — restaurant route uitsluiten

