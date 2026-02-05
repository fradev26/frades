

# Plan: Mobile-First Navigatie Optimalisatie

## Huidige Situatie

De mobiele navigatie is momenteel als volgt geïmplementeerd:

```text
┌─────────────────────────────────────────┐
│  INGELOGDE GEBRUIKERS                   │
│                                          │
│  Header: Logo + Avatar (uitloggen)       │
│  Bottom: Boeken | Wallet | Activiteit | │
│          Account | Voorkeuren            │
├─────────────────────────────────────────┤
│  GASTGEBRUIKERS                          │
│                                          │
│  Header: Logo + "Inloggen" knop          │
│  Bottom: GEEN NAVIGATIE                  │
└─────────────────────────────────────────┘
```

**Waarom zie je de tabs niet meer?**
- De `MobileBottomNav` component checkt `if (!user) return null`
- Als je uitlogt of niet bent ingelogd, verdwijnen de tabs

---

## Voorgestelde Oplossing

### Optie A: Bottom Nav voor Iedereen (Aanbevolen)

Gastgebruikers krijgen een aangepaste bottom nav:

```text
┌─────────────────────────────────────────┐
│  GASTGEBRUIKER - MOBIEL                 │
│                                          │
│    ┌───────┐ ┌───────┐ ┌───────┐        │
│    │ 🏠    │ │ 🚗    │ │ 🔐    │        │
│    │ Home  │ │ Boek  │ │ Login │        │
│    └───────┘ └───────┘ └───────┘        │
│                                          │
└─────────────────────────────────────────┘

┌─────────────────────────────────────────┐
│  INGELOGDE GEBRUIKER - MOBIEL           │
│                                          │
│  ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐│
│  │ 🏠  │ │ 💳  │ │ 📊  │ │ 👤  │ │ ⚙️  ││
│  │Home │ │Wallet│ │Activ│ │Acct │ │Vkeur││
│  └─────┘ └─────┘ └─────┘ └─────┘ └─────┘│
│                                          │
└─────────────────────────────────────────┘
```

### Optie B: Status Quo

Houd het huidige gedrag (alleen ingelogde gebruikers zien bottom tabs).

---

## Gedetailleerd Implementatieplan (Optie A)

### Fase 1: MobileBottomNav Uitbreiden

**Bestand:** `src/components/layout/MobileBottomNav.tsx`

1. **Verwijder de `!user` check** zodat de component altijd rendert
2. **Conditionele nav items** gebaseerd op login-status:

```typescript
const getNavItems = () => {
  if (!user) {
    // Gastgebruiker: Minimale navigatie
    return [
      { icon: Home, label: "Home", path: "/" },
      { icon: Car, label: "Boeken", path: "/", highlight: true },
      { icon: LogIn, label: "Inloggen", path: "/auth" },
    ];
  }
  
  // Ingelogde gebruiker: Volledige navigatie
  return [
    { icon: Home, label: "Home", path: "/" },
    { icon: Wallet, label: "Wallet", path: "/portal/wallet" },
    { icon: Activity, label: "Activiteit", path: "/portal/activity" },
    { icon: User, label: "Account", path: "/portal/account" },
    { icon: Settings, label: "Voorkeuren", path: "/portal/preferences" },
  ];
};
```

### Fase 2: Visual Enhancement

1. **Highlight effect** voor de "Boeken" tab (primaire CTA)
2. **Safe area padding** voor iOS-apparaten
3. **Haptic feedback** met css transition states

### Fase 3: Header Optimalisatie

**Bestand:** `src/components/layout/Header.tsx`

1. **Mobiele header vereenvoudigen** - alleen logo + eventueel menu voor speciale rollen
2. **Duplicatie voorkomen** - login-knop verplaatst naar bottom nav

### Fase 4: Pagina Padding

**Bestanden:** Alle pagina's

1. **Bottom padding toevoegen** (`pb-20 md:pb-0`) aan alle pagina's voor de bottom nav
2. **Footer aanpassen** zodat content niet achter de nav verdwijnt

---

## Technische Wijzigingen

| Bestand | Wijziging |
|---------|-----------|
| `src/components/layout/MobileBottomNav.tsx` | Conditionele nav items, altijd renderen |
| `src/components/layout/Header.tsx` | Mobiele login-knop optioneel verbergen |
| `src/pages/Index.tsx` | Bottom padding voor alle gebruikers |
| `src/pages/*.tsx` | Bottom padding toevoegen waar nodig |

---

## Visuele Preview

**Gastgebruiker op homepagina:**
```text
┌────────────────────────────────┐
│  [FRADES logo]                 │
├────────────────────────────────┤
│                                │
│   Your ride, done right.       │
│                                │
│   [Booking Wizard]             │
│                                │
│   [Diensten...]                │
│                                │
├────────────────────────────────┤
│  🏠      🚗        🔐          │
│  Home   Boeken    Inloggen     │
└────────────────────────────────┘
```

---

## Verwachte Impact

| Aspect | Verbetering |
|--------|-------------|
| Conversie | Persistente "Boeken" CTA verhoogt booking starts |
| UX | App-achtige ervaring voor alle gebruikers |
| Toegankelijkheid | Consistente navigatie ongeacht login-status |

