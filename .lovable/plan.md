

## Plan: Safe area borders (notch/home indicator) fixen voor alle pagina's

### Probleem
In standalone PWA-modus met `black-translucent` status bar style rendert content achter de notch en home indicator. Sommige pagina's hebben al `pt-safe`/`pb-safe`, maar de **Header** component (gebruikt door guest pages, admin, landing pages) en de **Auth** pagina missen dit.

### Huidige status
| Component | `pt-safe` | `pb-safe` |
|-----------|-----------|-----------|
| Header (guest/admin) | Nee | n.v.t. |
| Auth pagina | Nee | Nee |
| MobileBottomNav (guest) | n.v.t. | Ja |
| MobileBottomNav (logged-in) | Ja | n.v.t. |
| Chauffeur header | Ja | n.v.t. |
| DriverBottomNav | n.v.t. | Ja |
| BusinessLayout | Ja | n.v.t. |

### Wijzigingen

**1. `src/components/layout/Header.tsx`** — `pt-safe` toevoegen
- De header is `fixed top-0` en dekt de volle breedte — voeg `pt-safe` toe zodat de header-inhoud onder de notch begint
- Dit lost het probleem op voor alle pagina's die Header gebruiken (Index, admin, about, FAQ, services, etc.)

**2. `src/pages/Auth.tsx`** — `pt-safe` toevoegen aan de header
- Auth pagina gebruikt geen globale Header component, heeft eigen `<header>` — voeg `pt-safe` toe
- Voeg ook `pb-safe` toe aan de footer

**3. `src/pages/NotFound.tsx`** — Gebruikt Header, wordt automatisch gefixt

**4. `src/components/admin/AdminLayout.tsx`** — Gebruikt Header, wordt automatisch gefixt

### Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/components/layout/Header.tsx` | `pt-safe` toevoegen aan de `<header>` element |
| `src/pages/Auth.tsx` | `pt-safe` op header, `pb-safe` op footer |

Twee kleine wijzigingen die alle pagina's dekken.

