

# Plan: Driver App Optimalisatie & UX Update

## Samenvatting

Dit plan optimaliseert de volledige chauffeur-applicatie met ontbrekende functionaliteiten, verbeterde UX, en een mobiel-geoptimaliseerd design waarbij geen componenten overlappen.

---

## Huidige Problemen

Op basis van de screenshot en code-analyse:

| Probleem | Impact |
|----------|--------|
| Header te vol | "Chauffeur Portal" tekst overlapt met knoppen op kleine schermen |
| Geen status toggle | Chauffeur kan niet Online/Offline schakelen |
| Geen mobiele navigatie | Driver app heeft geen bottom nav voor chauffeurs |
| Beperkt verdiensten-overzicht | Alleen "vandaag verdiend" - geen historiek |
| Geen profielpagina | Chauffeur kan eigen gegevens niet bekijken |
| Geen i18n | Alle teksten hardcoded in het Nederlands |
| Planningsview te klein | 7-kolommen grid onbruikbaar op mobiel |

---

## Oplossingen

### 1. Driver Bottom Navigation

Dedicated navigatiebalk voor chauffeurs, vergelijkbaar met klanten-navigatie.

```text
┌──────────────────────────────────────────────────────────────┐
│  [Dashboard]   [Planning]   [Verdiensten]   [Profiel]         │
│     🏠            📅           💰             👤              │
└──────────────────────────────────────────────────────────────┘
```

**Wijziging: `MobileBottomNav.tsx`**
- Detecteer driver routes (`/chauffeur/*`)
- Toon driver-specifieke navigatie-items
- Verberg op admin routes

### 2. Status Toggle (Online/Offline)

Prominente schakelaar bovenaan de dashboard.

```text
┌─────────────────────────────────────────┐
│  🟢 Online     ⚪ Offline    ☕ Pauze    │
│  ═══════════════════════                │
└─────────────────────────────────────────┘
```

**Nieuwe component: `DriverStatusToggle.tsx`**
- 3-state toggle (online, offline, break)
- Kleuraanduiding per status
- Real-time update naar database

### 3. Header Vereenvoudiging

De header wordt compacter en mobielvriendelijk.

**Wijziging: `Chauffeur.tsx` header**
- Verwijder "Chauffeur Portal" tekst
- Verplaats chauffeursnaam naar profiel-pagina
- Behoud alleen: Logo + Statusbadge + Logout

### 4. Verdiensten Dashboard

Nieuw scherm met uitgebreid overzicht.

**Nieuwe pagina: `DriverEarnings.tsx`**
- Vandaag / Deze Week / Deze Maand tabs
- Grafiek met dagelijkse verdiensten
- Lijst voltooide ritten met bedragen

**Nieuwe hook: `useDriverEarnings.ts`**
- Haalt verdiensten op per periode
- Groepering per dag/week/maand

### 5. Driver Profiel Pagina

Nieuw scherm voor persoonlijke gegevens.

**Nieuwe pagina: `DriverProfile.tsx`**
- Naam, telefoon, email (read-only)
- Voertuig informatie (kenteken, model, kleur)
- Beoordeling (sterren + aantal ritten)
- Rijbewijs nummer

### 6. Mobiele Planning View

De 7-kolommen grid is onbruikbaar op telefoons.

**Wijziging: `DriverScheduleView.tsx`**
- Desktop: 7-kolommen grid (huidige)
- Mobiel: Lijst-weergave met dag-accordion
- Automatische detectie via responsive breakpoints

### 7. Internationalisatie (i18n)

Alle teksten migreren naar vertaalbestanden.

**Nieuw: `src/i18n/locales/[nl|en|fr|de]/driver.json`**
- Dashboard labels
- Status teksten
- Rit statussen
- Navigatie items

---

## Technische Details

### Nieuwe Bestanden

| Bestand | Beschrijving |
|---------|--------------|
| `src/pages/driver/DriverEarnings.tsx` | Verdiensten overzicht |
| `src/pages/driver/DriverProfile.tsx` | Profiel & voertuig info |
| `src/components/driver/DriverStatusToggle.tsx` | Online/Offline toggle |
| `src/components/driver/DriverBottomNav.tsx` | Mobiele navigatie voor drivers |
| `src/hooks/useDriverEarnings.ts` | Hook voor verdiensten queries |
| `src/i18n/locales/*/driver.json` | Vertalingen (NL, EN, FR, DE) |

### Aangepaste Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/App.tsx` | Nieuwe routes toevoegen |
| `src/pages/Chauffeur.tsx` | Header vereenvoudigen, status toggle toevoegen |
| `src/components/layout/MobileBottomNav.tsx` | Driver navigatie integreren |
| `src/components/driver/DriverScheduleView.tsx` | Responsive mobiele view |
| `src/components/rides/RideCard.tsx` | Contactknoppen toevoegen |

### Routes Toevoegen

```typescript
// App.tsx nieuwe routes
<Route path="/chauffeur/earnings" element={<DriverEarnings />} />
<Route path="/chauffeur/profile" element={<DriverProfile />} />
```

---

## UI/UX Verbeteringen

### Spacing & Overlap Fixes

```typescript
// Chauffeur.tsx - Prevent header overlap
<main className="container mx-auto px-4 py-6 pb-24">
  {/* pb-24 voor ruimte onder bottom nav */}
</main>
```

### Status Indicatoren

| Status | Kleur | Icoon |
|--------|-------|-------|
| Online | Groen | 🟢 |
| Offline | Grijs | ⚪ |
| Onderweg | Blauw | 🔵 |
| Pauze | Oranje | 🟠 |

### Responsive Breakpoints

```css
/* Planning grid */
@media (max-width: 768px) {
  /* Mobiel: Lijst view ipv grid */
}

@media (min-width: 769px) {
  /* Desktop: 7-kolommen grid */
}
```

---

## Implementatie Stappen

| # | Stap | Prioriteit |
|---|------|------------|
| 1 | Driver i18n translations toevoegen | Hoog |
| 2 | DriverStatusToggle component maken | Hoog |
| 3 | DriverBottomNav implementeren | Hoog |
| 4 | Chauffeur.tsx header refactoren | Hoog |
| 5 | DriverScheduleView responsive maken | Medium |
| 6 | DriverEarnings pagina maken | Medium |
| 7 | DriverProfile pagina maken | Medium |
| 8 | Routes toevoegen aan App.tsx | Medium |
| 9 | RideCard contactknoppen | Laag |

---

## Verwachte Resultaten

| Aspect | Verbetering |
|--------|-------------|
| UX | Geen overlappende componenten meer |
| Functionaliteit | Volledige driver workflow |
| Mobiel | Native-achtige navigatie |
| Internationaal | Ondersteuning voor 4 talen |
| Performance | Lazy loading nieuwe pagina's |

