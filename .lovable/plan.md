
# Plan: Chauffeurs Leaderboard in Dashboard

## Overzicht

Een visueel aantrekkelijke leaderboard toevoegen aan het admin dashboard die de beste chauffeurs rangschikt op basis van prestaties. De leaderboard toont ranking, naam, omzet, aantal ritten, rating en status.

---

## Functionaliteit

### Leaderboard Features
- Top 5-10 chauffeurs gerangschikt op prestatie
- Meerdere sorteeropties: Omzet, Ritten, Rating
- Periode filter: Deze Maand / Vorige Maand / Alle Tijd
- Visuele ranking met medailles (🥇🥈🥉) voor top 3
- Compacte kaart die past in het bestaande dashboard grid

### Metrics per Chauffeur
- **Positie**: Ranking nummer met medaille voor top 3
- **Naam**: Avatar met initialen + volledige naam
- **Omzet**: Totale omzet in geselecteerde periode
- **Ritten**: Aantal voltooide ritten
- **Rating**: Gemiddelde beoordeling met sterren
- **Status**: Online/Offline indicator

---

## UI Design

```text
┌─────────────────────────────────────────────────────────┐
│ 🏆 Chauffeur Leaderboard      [Omzet ▼] [Deze maand ▼] │
├─────────────────────────────────────────────────────────┤
│ 🥇  [JD] Jan Derksen         €2.450   32 ritten   ★4.9 │
│ 🥈  [PT] Piet Thomassen      €2.180   28 ritten   ★4.8 │
│ 🥉  [KV] Klaas Vermeer       €1.920   25 ritten   ★5.0 │
│  4  [LB] Lisa Bakker         €1.750   22 ritten   ★4.7 │
│  5  [MJ] Mark Jansen         €1.520   19 ritten   ★4.6 │
└─────────────────────────────────────────────────────────┘
```

---

## Technische Implementatie

### Nieuwe Bestanden

| Bestand | Beschrijving |
|---------|-------------|
| `src/components/admin/charts/DriverLeaderboard.tsx` | Leaderboard component |
| `src/hooks/useDriverLeaderboard.ts` | Data fetching hook met filters |

### Wijzigingen Bestaande Bestanden

| Bestand | Wijziging |
|---------|-----------|
| `src/components/admin/KPIDashboard.tsx` | Leaderboard toevoegen aan Row 3 (Drivers & Customers sectie) |
| `src/components/admin/charts/index.ts` | Export toevoegen |

---

## Data Query

De hook haalt per chauffeur op:
- `driver_id`, `full_name` uit drivers/profiles
- Aantal voltooide ritten (COUNT van rides met status=completed)
- Totale omzet (SUM van prices van voltooide ritten)
- Rating uit drivers tabel
- Status (online/offline/on_ride/break)

Query met periode filtering:

```sql
SELECT 
  d.id,
  d.status,
  d.rating,
  p.full_name,
  COUNT(r.id) as completed_rides,
  COALESCE(SUM(r.price), 0) as total_revenue
FROM drivers d
LEFT JOIN profiles p ON d.profile_id = p.id
LEFT JOIN rides r ON r.driver_id = d.id 
  AND r.status = 'completed'
  AND r.completed_at >= [period_start]
GROUP BY d.id, d.status, d.rating, p.full_name
ORDER BY [sort_column] DESC
LIMIT 10
```

---

## Component Specificaties

### DriverLeaderboard.tsx

```text
Props:
- initialSort: "revenue" | "rides" | "rating"
- initialPeriod: "month" | "lastMonth" | "all"

State:
- sortBy: huidige sorteer kolom
- period: huidige periode filter

Features:
- Dropdown voor sorteeropties
- Dropdown voor periode selectie
- Responsive tabel/lijst layout
- Avatar met initialen
- Kleur-gecodeerde status dots
- Medaille emoji's voor top 3
```

### useDriverLeaderboard.ts

```text
Parameters:
- sortBy: "revenue" | "rides" | "rating"
- period: "month" | "lastMonth" | "all"

Returns:
- data: LeaderboardEntry[]
- isLoading: boolean
- refetch: () => void

LeaderboardEntry:
- id: string
- name: string
- status: "online" | "offline" | "on_ride" | "break"
- rating: number
- totalRides: number
- totalRevenue: number
```

---

## Dashboard Integratie

De leaderboard wordt toegevoegd aan **Row 3** van het KPIDashboard, samen met de bestaande "Chauffeur Beschikbaarheid" en "Klant Groei" charts:

```text
Row 3 - Chauffeurs & Klanten (bijgewerkt)
┌────────────────────┬────────────────────┬────────────────────┐
│ Driver             │ 🏆 Leaderboard     │ Customer Growth    │
│ Availability       │    (NIEUW)         │ Chart              │
└────────────────────┴────────────────────┴────────────────────┘
```

Dit vervangt de WalletDistributionChart in Row 3, die kan verhuizen naar Row 4.

---

## Styling

- Past bij bestaande chart card styling
- Dezelfde kleuren voor status indicators als DriverAvailabilityPieChart
- Compact design voor dashboard view
- Hover states voor interactiviteit
- Trophy icoon (🏆) in header

---

## Implementatie Volgorde

1. **Hook**: `useDriverLeaderboard.ts` maken met query en filtering
2. **Component**: `DriverLeaderboard.tsx` maken met UI
3. **Export**: Toevoegen aan charts/index.ts
4. **Integratie**: Toevoegen aan KPIDashboard.tsx
5. **Layout**: Row 3 herordenen voor optimale plaatsing
