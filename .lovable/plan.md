
# Fase 5b: Business Routing Optimalisatie

## Gevonden Problemen (Kritische Analyse)

### 1. Geen navigatielink naar Business Dashboard
Business gebruikers die inloggen en op de homepage terechtkomen hebben **geen enkele zichtbare link** naar `/business`. Niet in de Header, niet in de MobileBottomNav. Ze moeten de URL handmatig kennen.

### 2. Geen bescherming op business routes
De `/business/*` routes zijn beschermd met `requiredRole="customer"`, maar **iedere klant** (ook niet-zakelijk) kan `/business` bezoeken. Er is geen `is_business_account` check.

### 3. Race condition bij login redirect
In `Auth.tsx` wordt `isLoading` op `false` gezet **voordat** de rollen geladen zijn (via `setTimeout` in `useAuth`). Hierdoor kan de redirect logica vuren zonder te weten of de gebruiker admin/driver is. De `checkingProfile` state lost dit deels op, maar het blijft fragiel.

### 4. E-mail bevestiging redirect
Bij registratie wijst `emailRedirectTo` naar `/` (homepage). Zakelijke gebruikers komen na e-mail verificatie op de homepage terecht in plaats van op `/business`.

### 5. MobileBottomNav toont altijd consumer navigatie
Zakelijke gebruikers op mobiel zien Home/Activity/Wallet/Account -- geen link naar hun Business Dashboard.

---

## Oplossingsplan

### Stap 1: `isBusinessAccount` toevoegen aan AuthContext
- In `useAuth.tsx`: na het ophalen van rollen, ook `profiles.is_business_account` opvragen
- Nieuwe property `isBusinessAccount: boolean` beschikbaar maken in de context
- Dit elimineert losse profile-queries verspreid over componenten

### Stap 2: Business route bescherming
- Nieuwe wrapper `BusinessRoute` component (of een prop op `ProtectedRoute`) die checkt op `isBusinessAccount`
- Niet-zakelijke klanten die `/business` bezoeken worden doorgestuurd naar `/`

### Stap 3: Login redirect verbeteren
- In `Auth.tsx`: wacht op zowel rollen ALS profiel data voordat redirect wordt uitgevoerd
- Business gebruikers gaan naar `/business`, niet naar `/`
- Race condition oplossen door `isBusinessAccount` uit context te gebruiken i.p.v. een aparte query

### Stap 4: Header navigatie aanpassen
- Desktop: toon "Business" link in de navigatiebalk wanneer `isBusinessAccount === true`
- Desktop user-menu: voeg "Business Dashboard" toe als snelkoppeling
- Business gebruikers op `/business/*` pagina's zien geen dubbele Header (BusinessLayout heeft eigen sidebar)

### Stap 5: MobileBottomNav aanpassen
- Business gebruikers zien een aangepaste bottom nav met: Dashboard, Boekingen, Facturatie, Profiel
- Verberg de standaard consumer navigatie wanneer `isBusinessAccount === true` OF wanneer pad begint met `/business`

### Stap 6: Email redirect fix
- `emailRedirectTo` dynamisch instellen: als `isBusiness === true` bij registratie, redirect naar `/business`

---

## Technische Details

### Gewijzigde bestanden
| Bestand | Wijziging |
|---------|-----------|
| `src/hooks/useAuth.tsx` | `isBusinessAccount` property toevoegen, profile query integreren |
| `src/components/auth/ProtectedRoute.tsx` | `requiredRole="business"` support toevoegen |
| `src/pages/Auth.tsx` | Redirect logica vereenvoudigen met `isBusinessAccount` uit context |
| `src/components/layout/Header.tsx` | "Business" link tonen voor zakelijke gebruikers |
| `src/components/layout/MobileBottomNav.tsx` | Business-specifieke navigatie items |
| `src/App.tsx` | Business routes beschermen met `requiredRole="business"` |

### Geen database wijzigingen nodig
Het veld `is_business_account` bestaat al in de `profiles` tabel.
