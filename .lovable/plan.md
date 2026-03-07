

## Probleem

In `full` modus (web) wordt `MobileBottomNav` altijd gerenderd. Een ingelogde chauffeur op `/` ziet het volledige klantmenu omdat de check op regel 55 alleen kijkt naar `!isBusinessAccount`, niet naar de `driver` rol. De nav verbergt zich pas op `/chauffeur/*`, maar de driver zit eerst op `/`.

## Twee samenhangende issues

1. **MobileBottomNav toont klantmenu aan drivers** — de `isLoggedInCustomer` check negeert de driver-rol
2. **Drivers landen op `/` in full mode** — ze moeten automatisch doorgestuurd worden naar `/chauffeur`

## Plan

### 1. MobileBottomNav: driver-rol uitsluiten

In `src/components/layout/MobileBottomNav.tsx`, pas de check aan:

```typescript
// Huidig (fout):
const isLoggedInCustomer = user && !isBusinessAccount;

// Nieuw:
const { isDriver } = useAuth(); // al gedestructureerd bovenaan
const isLoggedInCustomer = user && !isBusinessAccount && !isDriver;
```

Dit zorgt ervoor dat drivers nooit het klantmenu zien, ook niet op `/`.

### 2. Auto-redirect drivers naar `/chauffeur` op de homepage

In `src/pages/Index.tsx` (of in `App.tsx` bij de `/` route), voeg een redirect toe zodat als `isDriver && !isCustomer`, de gebruiker direct naar `/chauffeur` gaat. Beste plek: in `Index.tsx` bovenaan met een `useEffect` of een vroege return met `<Navigate>`.

```typescript
const { isDriver, isCustomer, isLoading } = useAuth();

if (!isLoading && isDriver && !isCustomer) {
  return <Navigate to="/chauffeur" replace />;
}
```

### Bestanden die wijzigen

| Bestand | Wijziging |
|---------|-----------|
| `src/components/layout/MobileBottomNav.tsx` | `isDriver` toevoegen aan uitsluiting |
| `src/pages/Index.tsx` | Auto-redirect voor driver-rol |

### Resultaat

- Drivers worden direct doorgestuurd naar `/chauffeur` bij het openen van `/`
- Het klantmenu verschijnt nooit voor gebruikers met de driver-rol
- Klanten en business-gebruikers blijven ongewijzigd functioneren

