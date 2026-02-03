

# Plan: Zwarte Knoppen, Scroll-verberging en Klantenportaal

## Samenvatting
Dit plan implementeert drie belangrijke wijzigingen: zwarte knoppen met witte tekst voor de gehele applicatie (behalve WhatsApp), het verbergen van de "Boek een Rit" knop bij scrollen, en een nieuw klantenportaal menu dat verschijnt na inloggen - inclusief vier nieuwe pagina's.

---

## Onderdeel 1: Zwarte Knoppen

### Huidige situatie
- De `taxi` button variant gebruikt nu blauw (`bg-primary`)
- WhatsApp knop heeft een aparte groene styling met inline classes

### Wijzigingen
**Bestand: `src/components/ui/button.tsx`**
- Pas de `taxi` variant aan naar zwart met witte tekst:
  - Van: `bg-primary text-primary-foreground`
  - Naar: `bg-foreground text-background` (zwart met wit)

**Bestand: `src/pages/Index.tsx`**
- WhatsApp knop behoudt de huidige groene styling (geen wijziging nodig)

---

## Onderdeel 2: "Boek een Rit" Knop Verbergen bij Scrollen

### Aanpak
De "Boek een Rit" knop in de header moet verdwijnen zodra de gebruiker scrolt op de homepage.

**Bestand: `src/components/layout/Header.tsx`**
- Voeg scroll-detectie toe met `useState` en `useEffect`
- Detecteer of de gebruiker op de homepage is via `useLocation`
- Verberg de "Boek een Rit" knop conditioneel wanneer:
  - De gebruiker op "/" is EN
  - Er is gescrold (scrollY > 50px)

---

## Onderdeel 3: Klantenportaal Dropdown Menu

### Huidige situatie
- Na inloggen: gebruikersnaam + uitlog-knop zichtbaar
- "Inloggen" knop voor niet-ingelogde gebruikers

### Nieuwe situatie (na inloggen)
Een popover/dropdown menu met:
1. **Header**: Avatar icoon + gebruikersnaam (email prefix)
2. **Grid met 4 menu-items**:
   - Wallet (portemonnee icoon)
   - Activity (activiteit icoon)
   - Account (gebruiker icoon)
   - Preferences (instellingen icoon)
3. **Sign out knop** in rood onderaan

**Bestand: `src/components/layout/Header.tsx`**
- Importeer `Popover`, `PopoverTrigger`, `PopoverContent` van Radix
- Vervang de huidige ingelogde weergave door een hamburger-menu trigger
- Implementeer de popover met het exacte design uit de screenshot
- Elke menu-item linkt naar zijn respectieve pagina

---

## Onderdeel 4: Nieuwe Pagina's

### Vier nieuwe pagina's aanmaken:

**1. `src/pages/portal/Wallet.tsx`**
- Saldo-overzicht
- Betaalgeschiedenis
- Tegoed opladen sectie

**2. `src/pages/portal/Activity.tsx`**
- Lijst van recente/alle ritten
- Ritgeschiedenis met status

**3. `src/pages/portal/Account.tsx`**
- Persoonlijke gegevens bewerken
- E-mail en naam
- Wachtwoord wijzigen

**4. `src/pages/portal/Preferences.tsx`**
- Notificatie-instellingen
- Taal voorkeur
- App voorkeuren

### Routes toevoegen
**Bestand: `src/App.tsx`**
- Importeer de 4 nieuwe pagina's
- Voeg protected routes toe voor elk:
  - `/portal/wallet`
  - `/portal/activity`
  - `/portal/account`
  - `/portal/preferences`

---

## Technische Details

### Scroll-detectie implementatie
```text
+------------------+
|  Header.tsx      |
+------------------+
| useState: scrolled = false
| useEffect:
|   - addEventListener('scroll')
|   - Als scrollY > 50: setScrolled(true)
|   - Anders: setScrolled(false)
|   - cleanup: removeEventListener
+------------------+
```

### Popover Menu Structuur
```text
+-----------------------------------+
| [Avatar]  admin                   |
+-----------------------------------+
|  +--------+  +--------+           |
|  | Wallet |  |Activity|           |
|  +--------+  +--------+           |
|  +--------+  +--------+           |
|  |Account |  | Prefs  |           |
|  +--------+  +--------+           |
+-----------------------------------+
|         Sign out (rood)           |
+-----------------------------------+
```

### Nieuwe bestanden
- `src/pages/portal/Wallet.tsx`
- `src/pages/portal/Activity.tsx`
- `src/pages/portal/Account.tsx`
- `src/pages/portal/Preferences.tsx`

### Gewijzigde bestanden
- `src/components/ui/button.tsx` - taxi variant naar zwart
- `src/components/layout/Header.tsx` - scroll-detectie + portaal menu
- `src/App.tsx` - nieuwe routes

---

## Beveiliging
- Alle portal-pagina's worden beschermd met `ProtectedRoute`
- Alleen ingelogde gebruikers kunnen het portaal zien en benaderen

