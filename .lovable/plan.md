

# Uitlogknop toevoegen aan het businessdashboard

## Probleem
Er is geen manier om uit te loggen vanuit het businessdashboard, noch op desktop (sidebar) noch op mobiel (bottom nav).

## Oplossing

### 1. Desktop: BusinessSidebar.tsx
Een "Uitloggen"-knop toevoegen in de `SidebarFooter`, onder de bestaande "Support"-link:
- Gebruik het `LogOut`-icoon van lucide-react
- Roep `signOut()` aan vanuit `useAuth()` en navigeer daarna naar `/auth`
- Styling consistent met de bestaande menu-items

### 2. Mobiel: BusinessLayout.tsx
In de mobiele weergave is er geen sidebar. De uitlogoptie wordt toegevoegd als een klein icoon-knopje in de mobiele header (naast de NotificationBell):
- Een compact `LogOut`-icoonknop rechts in de header-balk
- Bevestigingsdialoog is niet nodig -- direct uitloggen en redirect naar `/auth`

## Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/components/business/BusinessSidebar.tsx` | LogOut-knop toevoegen in SidebarFooter |
| `src/components/business/BusinessLayout.tsx` | LogOut-icoonknop toevoegen in mobiele header |

## Technisch

In beide gevallen:
```typescript
import { LogOut } from "lucide-react";
const { signOut } = useAuth();
const navigate = useNavigate();

const handleLogout = async () => {
  await signOut();
  navigate("/auth");
};
```

Sidebar: extra `SidebarMenuItem` onder "Support" met `onClick={handleLogout}`.
Mobiel: een `Button variant="ghost" size="icon"` naast de NotificationBell.
