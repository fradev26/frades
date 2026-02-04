
# Plan: Mobile App-Like Navigation

## Huidige Situatie

- Mobile: Hamburger menu voor alle gebruikers
- Portal items (Wallet, Activity, Account, Preferences) zitten in een dropdown
- Login knop toont "Inloggen" als tekst

## Gewenste Situatie

### Niet ingelogd (Mobile)
- Geen hamburger menu
- Alleen een login icon-button (User of LogIn icon)
- Clean, minimal header

### Ingelogd (Mobile)
- Bottom navigation bar met portal tabs (app-like)
- Icons: Wallet, Activity, User (Account), Settings (Preferences)
- Active state highlighting
- Header blijft eenvoudig (logo + eventueel hamburger voor admin/driver links)

---

## Technische Implementatie

### Bestand: `src/components/layout/MobileBottomNav.tsx` (NIEUW)

Nieuwe component voor de bottom navigation:

```typescript
- Fixed aan de onderkant van het scherm
- 4 tabs: Wallet, Activity, Account, Preferences
- Active state gebaseerd op huidige route
- Alleen zichtbaar op mobile (md:hidden)
- Alleen zichtbaar wanneer ingelogd
```

### Bestand: `src/components/layout/Header.tsx`

Wijzigingen voor mobile view:

| Conditie | Gedrag |
|----------|--------|
| Niet ingelogd + Mobile | Geen hamburger, alleen LogIn icon button |
| Ingelogd + Mobile | Hamburger alleen voor Admin/Chauffeur links (indien van toepassing) |
| Desktop | Geen wijzigingen |

### Bestand: `src/App.tsx` of layout

- MobileBottomNav toevoegen aan de app layout
- Padding-bottom toevoegen aan main content wanneer bottom nav zichtbaar is

---

## Component Structuur

### MobileBottomNav

```
┌─────────────────────────────────────────┐
│  🏠     📊     👤     ⚙️               │
│ Wallet Activity Account Preferences     │
└─────────────────────────────────────────┘
```

- Icons: Wallet, Activity, User, Settings (van lucide-react)
- Compact labels onder de icons
- Highlight active tab met primary color
- Safe area padding voor moderne telefoons

---

## Visueel Ontwerp

### Bottom Navigation Bar
- Achtergrond: `bg-background`
- Border-top: `border-t border-border`
- Hoogte: ~64px + safe-area
- Icons: 24x24px
- Labels: text-xs
- Active: `text-primary`, inactive: `text-muted-foreground`

### Login Button (niet ingelogd)
- Icon-only: `LogIn` of `User` icon
- Variant: `taxi` (consistent met huidige styling)
- Size: `icon`

---

## Bestanden die worden aangepast

| Bestand | Wijziging |
|---------|-----------|
| `src/components/layout/MobileBottomNav.tsx` | Nieuw component |
| `src/components/layout/Header.tsx` | Vereenvoudigde mobile nav |
| `src/pages/Index.tsx` | Bottom nav integratie |
| `src/pages/portal/*.tsx` | Padding-bottom voor content |

---

## Routing

De bottom nav linkt naar:
- `/portal/wallet` - Wallet icon
- `/portal/activity` - Activity icon  
- `/portal/account` - User icon
- `/portal/preferences` - Settings icon

---

## Prioriteit

1. **Hoog**: Header aanpassen (login icon, geen hamburger voor guests)
2. **Hoog**: MobileBottomNav component maken
3. **Medium**: Integratie in layout
4. **Laag**: Polish en animaties
