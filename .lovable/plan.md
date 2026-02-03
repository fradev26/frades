
# Plan: Ritten → Wagens → Chauffeurs Logica

## ✅ Status: GEÏMPLEMENTEERD

Dit plan is succesvol geïmplementeerd. De toewijzingslogica werkt nu als volgt:

1. **✅ Ritten worden toegewezen aan WAGENS** (via de kalender)
2. **✅ Chauffeurs worden toegewezen aan WAGENS** (vaste toewijzing)
3. **✅ Chauffeurs zien automatisch alle ritten van hun wagen** in de app

Dit creëert een duidelijke hiërarchie: Rit → Wagen → Chauffeur

---

## Huidige Situatie vs. Nieuwe Logica

| Onderdeel | Huidige Situatie | Nieuwe Logica |
|-----------|------------------|---------------|
| Rit toewijzing | Direct aan chauffeur EN wagen | Alleen aan wagen |
| Chauffeur ritten | Via `driver_id` op rides | Via `vehicle_id` + chauffeur-wagen koppeling |
| Chauffeur app | Mock data | Echte data via wagen-koppeling |
| Wagen-chauffeur | Optioneel (`vehicle_id` op drivers) | Verplichte koppeling voor actieve chauffeurs |

---

## Onderdeel 1: Database Aanpassingen

### Huidige Schema Analyse

```text
rides tabel:
├── driver_id (uuid, nullable)      ← WORDT VERWIJDERD
├── vehicle_id (uuid, nullable)     ← PRIMAIRE TOEWIJZING

drivers tabel:
├── vehicle_id (uuid, nullable)     ← KOPPELING MET WAGEN
├── profile_id (uuid)               ← KOPPELING MET PROFIEL
```

### Wijzigingen

**Geen schema-wijzigingen nodig!** Het huidige schema ondersteunt deze logica al:
- `rides.vehicle_id` → Rit aan wagen
- `drivers.vehicle_id` → Chauffeur aan wagen

We gebruiken `rides.driver_id` alleen nog voor historische tracking (wie heeft de rit uitgevoerd).

---

## Onderdeel 2: Admin Kalender Aanpassing

### Huidige Flow
```text
Admin ziet ritten → Kan chauffeur EN wagen toewijzen → Beide worden opgeslagen
```

### Nieuwe Flow
```text
Admin ziet ritten → Wijst alleen WAGEN toe → Chauffeur volgt automatisch
```

### UI Wijzigingen in AdminCalendar

Bij het bewerken van een rit:
1. Alleen wagen selectie tonen
2. Automatisch de gekoppelde chauffeur tonen (read-only)
3. Waarschuwing als wagen geen chauffeur heeft

```text
┌─────────────────────────────────────────────────────────┐
│ Rit Toewijzen                                           │
├─────────────────────────────────────────────────────────┤
│                                                         │
│ Wagen *                                                 │
│ ┌─────────────────────────────────────────────────────┐ │
│ │ T-XAS-686 - Toyota Corolla                        ▼│ │
│ └─────────────────────────────────────────────────────┘ │
│                                                         │
│ Chauffeur (automatisch)                                 │
│ ┌─────────────────────────────────────────────────────┐ │
│ │ 👤 Ahmed Hassan                                     │ │
│ └─────────────────────────────────────────────────────┘ │
│                                                         │
│ ⚠️ Let op: De chauffeur krijgt deze rit automatisch    │
│    in zijn app te zien.                                │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## Onderdeel 3: Chauffeur App Integratie

### Nieuwe Data Flow

```text
Chauffeur logt in
    │
    ▼
Systeem haalt driver record op
    │
    ▼
Check driver.vehicle_id
    │
    ├── Geen wagen? → "Geen wagen toegewezen" melding
    │
    └── Heeft wagen? → Haal alle ritten op waar vehicle_id = driver.vehicle_id
                       │
                       ▼
                   Toon ritten in app
```

### Nieuwe Hook: `useDriverRides`

```typescript
// src/hooks/useDriverRides.ts

interface UseDriverRidesResult {
  rides: RideWithDetails[];
  todayRides: RideWithDetails[];
  upcomingRides: RideWithDetails[];
  activeRide: RideWithDetails | null;
  isLoading: boolean;
  error: Error | null;
}

function useDriverRides(): UseDriverRidesResult {
  // 1. Haal current driver op via auth.uid()
  // 2. Check vehicle_id van driver
  // 3. Haal alle ritten op waar vehicle_id matcht
  // 4. Filter/sorteer voor vandaag, toekomst, actief
}
```

### Chauffeur Pagina Updates

De `/chauffeur` pagina wordt aangepast om:
1. Echte data te gebruiken i.p.v. mock data
2. Ritten te tonen gebaseerd op de toegewezen wagen
3. Status updates mogelijk te maken (accepteren, starten, voltooien)

---

## Onderdeel 4: Wagen-Chauffeur Beheer

### AdminDrivers Pagina

Duidelijker maken dat chauffeur-wagen koppeling essentieel is:

```text
┌────────────────────────────────────────────────────────────────┐
│ CHAUFFEUR: Ahmed Hassan                                        │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│ 👤 Ahmed Hassan                              STATUS: Online    │
│    ahmed@example.com                                           │
│    +32 496 12 34 56                                           │
│                                                                │
│ 🚗 Toegewezen Wagen                                           │
│    ┌──────────────────────────────────────────────────────┐   │
│    │ T-XAS-686 - Toyota Corolla (Zilver)                  │   │
│    │ 3 ritten vandaag • €145,50 omzet                     │   │
│    └──────────────────────────────────────────────────────┘   │
│                                                                │
│ ⚠️ Zonder wagen kan de chauffeur geen ritten ontvangen        │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

### AdminVehicles Pagina

Tonen welke chauffeur gekoppeld is aan elke wagen:

```text
┌────────────────────────────────────────────────────────────────┐
│ WAGEN: T-XAS-686                                               │
├────────────────────────────────────────────────────────────────┤
│                                                                │
│ 🚗 Toyota Corolla                          STATUS: In gebruik  │
│    Kenteken: T-XAS-686                                        │
│    4 stoelen • Zilver                                         │
│                                                                │
│ 👤 Gekoppelde Chauffeur                                       │
│    ┌──────────────────────────────────────────────────────┐   │
│    │ Ahmed Hassan • Online                                │   │
│    │ 156 ritten totaal • ⭐ 4.9                           │   │
│    └──────────────────────────────────────────────────────┘   │
│                                                                │
│ 📅 Vandaag: 3 ritten gepland                                  │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

---

## Onderdeel 5: RLS Policies Update

### Nieuwe Policy voor Chauffeur Ritten

Chauffeurs mogen ritten zien waar hun wagen is toegewezen:

```sql
-- Chauffeurs kunnen ritten zien van hun toegewezen wagen
CREATE POLICY "Drivers can view rides of their vehicle"
ON public.rides
FOR SELECT
USING (
  vehicle_id IN (
    SELECT vehicle_id FROM public.drivers 
    WHERE profile_id = auth.uid() 
    AND vehicle_id IS NOT NULL
  )
);
```

---

## Onderdeel 6: Conflictdetectie Aanpassing

De conflictdetectie moet nu per WAGEN werken i.p.v. per chauffeur:

```text
Huidige logica:  Conflicten detecteren voor chauffeur X
Nieuwe logica:   Conflicten detecteren voor wagen Y
```

Dit betekent:
- Groepeer ritten per `vehicle_id`
- Check reistijden tussen opeenvolgende ritten van dezelfde wagen
- Toon warnings in kalender per wagen

---

## Onderdeel 7: Bestanden die Worden Aangepast

| Bestand | Wijziging |
|---------|-----------|
| `src/hooks/useDriverRides.ts` | NIEUW - Hook voor chauffeur ritten via wagen |
| `src/pages/Chauffeur.tsx` | Echte data i.p.v. mock, status updates |
| `src/pages/admin/AdminCalendar.tsx` | Wagen-gebaseerde toewijzing |
| `src/pages/admin/AdminDrivers.tsx` | Wagen-koppeling prominenter |
| `src/pages/admin/AdminVehicles.tsx` | Chauffeur info tonen |
| `src/components/admin/RidesTable.tsx` | Filter op wagen toevoegen |
| `src/hooks/useConflictDetection.ts` | Per wagen i.p.v. per chauffeur |
| `src/hooks/useRidesAdmin.ts` | Wagen-filter toevoegen |

### Nieuwe Bestanden

| Bestand | Doel |
|---------|------|
| `src/hooks/useDriverRides.ts` | Ritten ophalen voor ingelogde chauffeur |
| `src/hooks/useCurrentDriver.ts` | Huidige chauffeur + wagen info |
| `src/components/admin/AssignVehicleDialog.tsx` | Dialoog voor wagen toewijzing |

---

## Onderdeel 8: Implementatie Volgorde

| Fase | Onderdeel | Beschrijving |
|------|-----------|--------------|
| 1 | RLS Policy | Nieuwe policy voor chauffeur ritten via wagen |
| 2 | `useCurrentDriver` hook | Huidige chauffeur + wagen ophalen |
| 3 | `useDriverRides` hook | Ritten ophalen via wagen-koppeling |
| 4 | Chauffeur pagina | Echte data integratie |
| 5 | AdminCalendar | Wagen-gebaseerde toewijzing UI |
| 6 | AdminVehicles | Chauffeur info tonen |
| 7 | AdminDrivers | Wagen-koppeling prominenter |
| 8 | Conflictdetectie | Aanpassen voor per-wagen logica |

---

## Technische Details

### Query voor Chauffeur Ritten

```typescript
// Stap 1: Haal chauffeur op met wagen
const { data: driver } = await supabase
  .from("drivers")
  .select("id, vehicle_id, profile:profiles(*)")
  .eq("profile_id", userId)
  .single();

// Stap 2: Haal ritten op voor die wagen
const { data: rides } = await supabase
  .from("rides")
  .select("*, vehicle:vehicles(*)")
  .eq("vehicle_id", driver.vehicle_id)
  .gte("pickup_time", todayStart)
  .order("pickup_time", { ascending: true });
```

### Driver Status in Header

De chauffeur app toont nu de wagen info in de header:

```text
Ahmed Hassan
Wagen: T-XAS-686 (Toyota Corolla)
```

---

## Voordelen van Deze Aanpak

1. **Eenvoudiger planning**: Admin wijst alleen wagens toe, chauffeurs volgen automatisch
2. **Flexibele wisseling**: Chauffeur wijzigen = alleen wagen-koppeling aanpassen
3. **Duidelijke verantwoordelijkheid**: Wagen is de "resource", chauffeur de "operator"
4. **Realtime updates**: Chauffeur ziet direct nieuwe ritten wanneer wagen wordt toegewezen
5. **Conflictdetectie op wagen-niveau**: Voorkomt dubbele boekingen per wagen
