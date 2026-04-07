

## Upgrade Omzet Tab — Leaderboard, Week Comparison & Period Overview

### Overview

Transform the driver Earnings tab into a richer dashboard with:
1. A **leaderboard** showing all drivers ranked (reusing `useDriverLeaderboard`)
2. **Day/Week/Month period tabs** with enhanced KPI cards
3. **Week-over-week comparison** showing how the current week performs vs. the average week

### Changes

**File: `src/hooks/useDriverEarnings.ts`**

Extend the hook to also return:
- `previousPeriodEarnings` — earnings from the equivalent previous period (yesterday / last week / last month) for comparison
- `weeklyAverage` — average weekly earnings calculated from all completed rides in the last 8 weeks
- `weekComparisonPercent` — percentage difference between current week and average week (e.g. +12% or -8%)

Add a second query that fetches:
- All completed rides for the driver's vehicle in the last 8 weeks
- Groups them by ISO week number to calculate average weekly revenue and rides
- Returns `avgWeeklyRevenue`, `avgWeeklyRides`, and comparison percentage

**File: `src/components/driver/tabs/EarningsTab.tsx`**

Full redesign into sections:

1. **Period Tabs** (Vandaag / Deze week / Deze maand) — keep existing `Tabs` component

2. **KPI Cards Row** (3 cards, same grid but upgraded):
   - Total earnings with a small comparison badge (e.g. "↑12% vs gem. week" when on week view)
   - Rides count
   - Average per ride

3. **Week Performance Card** (visible on "week" tab):
   - A simple horizontal progress bar showing current week revenue vs. average week revenue
   - Text like "Deze week: €420 / Gemiddelde week: €380 (+10.5%)"
   - Green color when above average, red when below
   - Shows avg rides per week too

4. **Leaderboard Section** (always visible, below KPIs):
   - Reuse the `useDriverLeaderboard` hook with matching period
   - Simplified mobile-friendly list: rank medal, avatar+status dot, name, total revenue, rides count
   - Highlight the current driver's row with a subtle primary background
   - Period synced with the selected tab (today→week, week→month, month→month)

5. **Completed Rides List** — keep existing but in a collapsible section to save space

6. **Daily Receipt Upload** — keep at bottom

**File: `src/i18n/locales/nl/driver.json`** (+ en, fr, de)

Add keys:
- `earnings.leaderboard`: "Ranglijst"
- `earnings.weekComparison`: "Weekvergelijking"  
- `earnings.vsAverage`: "vs gemiddelde week"
- `earnings.aboveAverage`: "boven gemiddeld"
- `earnings.belowAverage`: "onder gemiddeld"
- `earnings.avgWeekRevenue`: "Gem. weekomzet"
- `earnings.avgWeekRides`: "Gem. ritten/week"
- `earnings.you`: "Jij"

### Technical Details

- `useDriverEarnings` adds a parallel query for the 8-week historical data using the same `vehicle_id` filter, grouping by `startOfWeek` to compute averages
- The leaderboard maps `useDriverLeaderboard(sortBy="revenue", period)` where period maps: today→"week", week→"month", month→"month"
- Current driver is highlighted by comparing `driver.id` against leaderboard entries
- The week comparison card uses a simple `div`-based progress bar (current vs avg) with conditional green/red coloring
- No new dependencies needed — all data from existing hooks

