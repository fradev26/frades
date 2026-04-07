

## Week Preview & Sub-tabs Plan

### Overview

1. **Add a compact weekly hours bar chart** to the shift indicator section on the Day Planning tab, showing the driver's personal work hours per day of the week (Mon-Sun) as small bars.
2. **Make the shift section clickable** — tapping it navigates to the Week tab.
3. **Split the Week tab into two sub-tabs** ("Weekplanning" and "Ritten") rendered as top-level `Tabs` inside the tab content, not in the bottom nav.

### Changes

**File: `src/components/driver/WeekPreviewChart.tsx` (NEW)**

A compact bar chart component that:
- Takes `driverId` and `vehicleId` as props
- Reuses the same availability data from `useNextDriverShift` logic (query `vehicle-drivers-availability`)
- Uses `filterPersonalGrid` and `analyzeDriverGrid` from `shiftDetection.ts` to get `hoursPerDay`
- Renders 7 small vertical bars (Mon-Sun) with day labels, max height ~40px
- Highlights today's bar in primary color, others in muted
- Shows total hours label (e.g. "32u/week")
- Clean, minimal design matching existing card style

**File: `src/components/driver/tabs/DayPlanningTab.tsx`**

- Replace the current shift `Alert` block (lines 137-163) with a new `Card` that contains:
  - The existing shift text info (current/next shift)
  - The new `WeekPreviewChart` below it
  - An `onClick` handler that calls a new `onNavigateToWeek` prop to switch to the week tab
  - A subtle chevron-right icon indicating it's tappable

- Add `onNavigateToWeek: () => void` to the component props

**File: `src/pages/Chauffeur.tsx`**

- Pass `onNavigateToWeek={() => setActiveTab("week")}` to `DayPlanningTab`

**File: `src/components/driver/tabs/WeekPlanningTab.tsx`**

- Wrap existing content in a `Tabs` component with two `TabsTrigger` items at the top:
  - **"Weekplanning"** — contains the `DriverAvailabilityGrid` (work hours grid) as primary content, no longer collapsible
  - **"Ritten"** — contains the existing `DriverScheduleView` (ride cards by day)
- Default to "Weekplanning" tab

**File: `src/i18n/locales/nl/driver.json`**

- Add keys: `schedule.weekPlanning: "Weekplanning"`, `schedule.rides: "Ritten"`, `schedule.weeklyHours: "{{hours}}u/week"`

### Technical Details

- The `WeekPreviewChart` uses pure div-based bars (no charting library needed) — each bar width is `flex-1`, height proportional to hours (max 24h = 100%)
- Data comes from the already-cached `vehicle-drivers-availability` query, so no extra network requests
- The week tab sub-tabs use the existing shadcn `Tabs` component, placed inside `WeekPlanningTab` above the card content

