

## Betere gastnavigatie voor de FRADES app

### Probleem
"Over ons" en "Contact" zijn informatieve pagina's die niet direct bijdragen aan conversie. Voor een taxi-boekingsapp willen gasten vooral zien wat je aanbiedt en snel kunnen boeken.

### Nieuwe navigatie-items voor gasten

**Mobiel (bottom nav) - 4 items:**
1. **Home** (`/`) - Startpagina met booking wizard
2. **Services** (`/services/airport-transfers`) - Directe link naar jullie populairste dienst
3. **FAQ** (`/faq`) - Veelgestelde vragen beantwoorden twijfels
4. **Inloggen** (`/auth`) - Account aanmaken of inloggen

**Desktop (header) - 2 nav items + login knop:**
1. **Services** - Luchthaventransfers pagina (meest relevante dienst)
2. **FAQ** - Veelgestelde vragen

### Iconen
- Services: `Plane` icoon (past bij luchthaventransfers, jullie kernproduct)
- FAQ: `HelpCircle` icoon

### Technische wijzigingen

| Bestand | Wijziging |
|---------|-----------|
| `src/components/layout/MobileBottomNav.tsx` | Guest items wijzigen: `Info`/`Phone` vervangen door `Plane` (Services) en `HelpCircle` (FAQ) |
| `src/components/layout/Header.tsx` | Guest nav items wijzigen: "About Us"/"Contact" vervangen door "Services" en "FAQ" |
| Alle 4 `navigation.json` bestanden (en, nl, de, fr) | Nieuwe vertaalsleutels toevoegen: `services` en `faq` |

### Vertalingen

| Sleutel | EN | NL | DE | FR |
|---------|----|----|----|----|
| `services` | Services | Services | Services | Services |
| `faq` | FAQ | FAQ | FAQ | FAQ |

