

## Upgrade Chauffeur KPI Dashboard

### Current State
The page has 4 basic KPI cards (avg revenue, avg rating, total rides, top performer), filters, and a data table. Data comes from `useDriverLeaderboard` which already provides revenue splits, hours worked, and €/hour. The `useDriverUtilization` hook exists but is unused here — it provides shift hours, active ride hours, and utilization percentage.

### Plan

**1. Enhanced KPI Summary Row (6 cards)**

Replace the current 4 cards with a richer top row using the existing `StatsCard` component (consistent with the main dashboard):
- **Totaal Omzet** — sum of all driver revenue, with FRADES/Extern split as subtitle
- **Totaal Ritten** — combined ride count
- **Gem. Rating** — average rating with star icon
- **Gem. €/uur** — average revenue per hour
- **Gem. Bezettingsgraad** — from `useDriverUtilization` data (avg utilization %)
- **Actieve Chauffeurs** — count of online/on_ride drivers

Grid: `grid-cols-2 md:grid-cols-3 lg:grid-cols-6`

**2. Visual Charts Row (new section)**

Add a row with 2-3 compact charts below the KPI cards:
- **Revenue Distribution Bar** — horizontal bars per driver showing FRADES vs Extern split (simple div-based, no chart library)
- **Rating Overview** — small visual showing rating distribution across drivers (how many 4.5+, 4.0-4.5, etc.)

**3. Cleaner Table Design**

- Add rank medals (🥇🥈🥉) for top 3 matching the leaderboard style
- Add avatar initials + status dot per driver (reuse pattern from `DriverLeaderboard`)
- Add utilization % column from `useDriverUtilization`
- Subtle row hover and alternating background
- Wrap in a Card with a proper header + description

**4. Additional Period Filter**

- Add "Deze week" period option for more granular filtering

### Files to Change

- **`src/pages/admin/AdminDriverPerformance.tsx`** — Full redesign: new KPI row with `StatsCard`, charts section, upgraded table with avatars/medals/utilization
- **`src/hooks/useDriverLeaderboard.ts`** — Add `"week"` to `Period` type, add date filter for current week

### Technical Details

- Reuse `StatsCard` component from admin for consistent KPI card styling
- Import and merge `useDriverUtilization` data into the table by matching `driver_id`
- Revenue distribution bars: pure divs with percentage widths, green for FRADES, blue for Extern
- No new dependencies needed

