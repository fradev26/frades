// Pure utility for shift detection, rest periods, stats, and validation
// No React dependencies — reusable across features

export type GridState = Record<string, boolean>; // "dayOfWeek-hour" -> isAvailable

export interface Shift {
  dayOfWeek: number;
  startHour: number;
  endHour: number; // exclusive (e.g. 14 means shift ends at 14:00)
  endDayOfWeek?: number; // set when shift crosses midnight
  duration: number; // hours
}

export interface RestPeriod {
  afterShift: Shift;
  beforeShift: Shift;
  durationHours: number;
}

export type WarningType = "short_rest" | "long_shift" | "weekly_overtime";

export interface Warning {
  type: WarningType;
  message: string;
  severity: "red" | "orange" | "yellow";
  relatedShift?: Shift;
  relatedRest?: RestPeriod;
}

export interface DriverStats {
  totalHours: number;
  shiftCount: number;
  shortestRest: number | null; // null if only 1 shift
  longestRest: number | null;
  hoursPerDay: Record<number, number>; // dayOfWeek -> hours
  shifts: Shift[];
  restPeriods: RestPeriod[];
  warnings: Warning[];
}

// Day order for the week (Mon=1 through Sun=0)
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

const DAY_LABELS: Record<number, string> = {
  1: "Ma", 2: "Di", 3: "Wo", 4: "Do", 5: "Vr", 6: "Za", 0: "Zo",
};

// Thresholds
export const MIN_REST_HOURS = 11;
export const MAX_SHIFT_HOURS = 12;
export const MAX_WEEKLY_HOURS = 50;
export const DEFAULT_CAPACITY_HOURS = 45;

/**
 * Detect shifts from a grid state.
 * Consecutive selected hours on the same day = 1 shift.
 * Shifts crossing midnight (endHour=24 + next day startHour=0) are merged.
 */
export function detectShifts(grid: GridState): Shift[] {
  const rawShifts: Shift[] = [];

  for (const dayOfWeek of DAY_ORDER) {
    let startHour: number | null = null;

    for (let hour = 0; hour < 24; hour++) {
      const key = `${dayOfWeek}-${hour}`;
      const isOn = grid[key] === true;

      if (isOn && startHour === null) {
        startHour = hour;
      }

      if ((!isOn || hour === 23) && startHour !== null) {
        const endHour = isOn && hour === 23 ? 24 : hour;
        rawShifts.push({
          dayOfWeek,
          startHour,
          endHour,
          duration: endHour - startHour,
        });
        startHour = null;
      }
    }
  }

  return mergeCrossMidnightShifts(rawShifts);
}

/**
 * Merge shifts that cross the midnight boundary.
 * If shift A ends at 24:00 on day X and shift B starts at 00:00 on the next day, merge them.
 * Handles the Sunday→Monday wrap-around correctly.
 */
function mergeCrossMidnightShifts(shifts: Shift[]): Shift[] {
  if (shifts.length < 2) return shifts;

  // Sort by absolute week position
  const sorted = [...shifts].sort(
    (a, b) => absoluteHour(a.dayOfWeek, a.startHour) - absoluteHour(b.dayOfWeek, b.startHour)
  );

  const consumed = new Set<number>();

  // Pre-check: does the week wrap around (last shift Sun→Mon first shift)?
  const lastIdx = sorted.length - 1;
  const hasWrapAround =
    sorted[lastIdx].endHour === 24 &&
    sorted[0].startHour === 0 &&
    isNextDay(sorted[lastIdx].dayOfWeek, sorted[0].dayOfWeek);

  if (hasWrapAround) {
    // Mark index 0 consumed so it won't be emitted standalone
    consumed.add(0);
  }

  const merged: Shift[] = [];

  for (let i = 0; i < sorted.length; i++) {
    if (consumed.has(i)) continue;

    let current = { ...sorted[i] };

    // Determine which index to try merging with
    let nextIdx = i + 1;

    // For the last element, try wrap-around to index 0
    if (nextIdx >= sorted.length) {
      if (hasWrapAround) {
        // Merge with the already-consumed index 0
        const next = sorted[0];
        current = {
          dayOfWeek: current.dayOfWeek,
          startHour: current.startHour,
          endHour: next.endHour,
          endDayOfWeek: next.endDayOfWeek ?? next.dayOfWeek,
          duration: current.duration + next.duration,
        };
      }
    } else if (
      current.endHour === 24 &&
      !consumed.has(nextIdx) &&
      sorted[nextIdx].startHour === 0 &&
      isNextDay(current.dayOfWeek, sorted[nextIdx].dayOfWeek)
    ) {
      const next = sorted[nextIdx];
      consumed.add(nextIdx);
      current = {
        dayOfWeek: current.dayOfWeek,
        startHour: current.startHour,
        endHour: next.endHour,
        endDayOfWeek: next.endDayOfWeek ?? next.dayOfWeek,
        duration: current.duration + next.duration,
      };
    }

    merged.push(current);
  }

  return merged;
}

/** Check if dayB is the day immediately after dayA in DAY_ORDER */
function isNextDay(dayA: number, dayB: number): boolean {
  const idxA = DAY_ORDER.indexOf(dayA);
  const idxB = DAY_ORDER.indexOf(dayB);
  return idxB === (idxA + 1) % 7;
}

/**
 * Calculate absolute hour position in the week for ordering.
 * Monday 00:00 = 0, Sunday 23:00 = 167
 */
function absoluteHour(dayOfWeek: number, hour: number): number {
  const dayIndex = DAY_ORDER.indexOf(dayOfWeek);
  return dayIndex * 24 + hour;
}

/**
 * Calculate rest periods between consecutive shifts (including wrap-around Zo→Ma).
 */
export function calculateRestPeriods(shifts: Shift[]): RestPeriod[] {
  if (shifts.length < 2) return [];

  // Sort shifts by absolute position in week
  const sorted = [...shifts].sort(
    (a, b) => absoluteHour(a.dayOfWeek, a.startHour) - absoluteHour(b.dayOfWeek, b.startHour)
  );

  const restPeriods: RestPeriod[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i];
    const next = sorted[(i + 1) % sorted.length];

    const currentEndDay = current.endDayOfWeek ?? current.dayOfWeek;
    const currentEnd = absoluteHour(currentEndDay, current.endHour);
    let nextStart = absoluteHour(next.dayOfWeek, next.startHour);

    // Handle wrap-around (last shift to first shift of next week)
    if (i === sorted.length - 1) {
      nextStart += 7 * 24;
    }

    const restHours = nextStart - currentEnd;

    if (restHours > 0) {
      restPeriods.push({
        afterShift: current,
        beforeShift: next,
        durationHours: restHours,
      });
    }
  }

  return restPeriods;
}

/**
 * Generate warnings based on shifts and rest periods.
 */
export function generateWarnings(shifts: Shift[], restPeriods: RestPeriod[], totalHours: number): Warning[] {
  const warnings: Warning[] = [];

  // Long shifts
  for (const shift of shifts) {
    if (shift.duration > MAX_SHIFT_HOURS) {
      warnings.push({
        type: "long_shift",
        message: `Shift van ${shift.duration}u op ${DAY_LABELS[shift.dayOfWeek]} (max ${MAX_SHIFT_HOURS}u)`,
        severity: "orange",
        relatedShift: shift,
      });
    }
  }

  // Short rest periods
  for (const rest of restPeriods) {
    if (rest.durationHours < MIN_REST_HOURS) {
      warnings.push({
        type: "short_rest",
        message: `Slechts ${rest.durationHours}u rust tussen ${DAY_LABELS[rest.afterShift.dayOfWeek]} en ${DAY_LABELS[rest.beforeShift.dayOfWeek]} (min ${MIN_REST_HOURS}u)`,
        severity: "red",
        relatedRest: rest,
      });
    }
  }

  // Weekly overtime
  if (totalHours > MAX_WEEKLY_HOURS) {
    warnings.push({
      type: "weekly_overtime",
      message: `${totalHours}u gepland deze week (max ${MAX_WEEKLY_HOURS}u)`,
      severity: "yellow",
    });
  }

  return warnings;
}

/**
 * Full analysis of a driver's grid state.
 */
export function analyzeDriverGrid(grid: GridState): DriverStats {
  const shifts = detectShifts(grid);
  const restPeriods = calculateRestPeriods(shifts);

  // Count total hours directly from grid cells — this is the source of truth
  const totalHours = Object.values(grid).filter(Boolean).length;
  const shiftCount = shifts.length;

  const shortestRest = restPeriods.length > 0
    ? Math.min(...restPeriods.map((r) => r.durationHours))
    : null;
  const longestRest = restPeriods.length > 0
    ? Math.max(...restPeriods.map((r) => r.durationHours))
    : null;

  const hoursPerDay: Record<number, number> = {};
  for (const day of DAY_ORDER) {
    hoursPerDay[day] = 0;
  }
  // Count directly from grid for per-day accuracy
  for (const [key, value] of Object.entries(grid)) {
    if (!value) continue;
    const [dayStr] = key.split("-");
    const day = parseInt(dayStr, 10);
    hoursPerDay[day] = (hoursPerDay[day] || 0) + 1;
  }

  const warnings = generateWarnings(shifts, restPeriods, totalHours);

  return {
    totalHours,
    shiftCount,
    shortestRest,
    longestRest,
    hoursPerDay,
    shifts,
    restPeriods,
    warnings,
  };
}

/**
 * Find a shift that contains the given cell, accounting for cross-midnight shifts.
 */
function findShiftForCell(dayOfWeek: number, hour: number, shifts: Shift[]): Shift | null {
  return shifts.find((s) => {
    // Same-day shift (no endDayOfWeek or endDayOfWeek === dayOfWeek start part)
    if (!s.endDayOfWeek) {
      return s.dayOfWeek === dayOfWeek && hour >= s.startHour && hour < s.endHour;
    }
    // Cross-midnight shift: cell is on the start day (startHour..24)
    if (s.dayOfWeek === dayOfWeek && hour >= s.startHour) {
      return true;
    }
    // Cross-midnight shift: cell is on the end day (0..endHour)
    if (s.endDayOfWeek === dayOfWeek && hour < s.endHour) {
      return true;
    }
    return false;
  }) || null;
}

/**
 * Check if a specific cell is at a shift boundary with a short rest.
 */
export function getCellWarning(
  dayOfWeek: number,
  hour: number,
  shifts: Shift[],
  restPeriods: RestPeriod[]
): { borderColor: string; tooltip: string } | null {
  const shift = findShiftForCell(dayOfWeek, hour, shifts);
  if (!shift) return null;

  // Check if this is the first or last hour of a shift with a short rest
  const isFirstHour = hour === shift.startHour && dayOfWeek === shift.dayOfWeek;
  const endDay = shift.endDayOfWeek ?? shift.dayOfWeek;
  const isLastHour = hour === shift.endHour - 1 && dayOfWeek === endDay;

  // Check rest before this shift
  if (isFirstHour) {
    const restBefore = restPeriods.find((r) => r.beforeShift === shift);
    if (restBefore && restBefore.durationHours < MIN_REST_HOURS) {
      return {
        borderColor: "border-red-500",
        tooltip: `⚠️ Slechts ${restBefore.durationHours}u rust voor deze shift`,
      };
    }
  }

  // Check rest after this shift
  if (isLastHour) {
    const restAfter = restPeriods.find((r) => r.afterShift === shift);
    if (restAfter && restAfter.durationHours < MIN_REST_HOURS) {
      return {
        borderColor: "border-red-500",
        tooltip: `⚠️ Slechts ${restAfter.durationHours}u rust na deze shift`,
      };
    }
  }

  // Long shift warning
  if (shift.duration > MAX_SHIFT_HOURS) {
    return {
      borderColor: "border-orange-500",
      tooltip: `⚠️ Lange shift: ${shift.duration}u`,
    };
  }

  return null;
}

/**
 * Build a tooltip for a shift cell.
 */
export function getShiftTooltip(
  dayOfWeek: number,
  hour: number,
  shifts: Shift[],
  restPeriods: RestPeriod[]
): string | null {
  const shift = findShiftForCell(dayOfWeek, hour, shifts);
  if (!shift) return null;

  const startDay = DAY_LABELS[shift.dayOfWeek];
  const endDay = shift.endDayOfWeek != null ? DAY_LABELS[shift.endDayOfWeek] : null;
  const startStr = `${shift.startHour.toString().padStart(2, "0")}:00`;
  const endStr = `${shift.endHour.toString().padStart(2, "0")}:00`;
  let tip = endDay
    ? `Shift: ${startDay} ${startStr}–${endDay} ${endStr} (${shift.duration}u)`
    : `Shift: ${startStr}–${endStr} (${shift.duration}u)`;

  const restBefore = restPeriods.find((r) => r.beforeShift === shift);
  if (restBefore) {
    tip += ` | Rust ervoor: ${restBefore.durationHours}u`;
  }

  const restAfter = restPeriods.find((r) => r.afterShift === shift);
  if (restAfter) {
    tip += ` | Rust erna: ${restAfter.durationHours}u`;
  }

  return tip;
}

/**
 * Get the shift containing a given cell (for double-click selection).
 */
export function getShiftForCell(
  dayOfWeek: number,
  hour: number,
  shifts: Shift[]
): Shift | null {
  return findShiftForCell(dayOfWeek, hour, shifts);
}

/**
 * Generate suggestions for a set of drivers.
 */
export interface DriverAnalysis {
  driverId: string;
  driverName: string;
  stats: DriverStats;
}

export interface Suggestion {
  type: "capacity" | "rest" | "balance" | "combine";
  message: string;
  severity: "info" | "warning" | "error";
}

/**
 * Filter a driver's grid to exclude "purple" cells where ALL drivers are available.
 * Only personal (non-shared) hours remain for capacity calculations.
 */
export function filterPersonalGrid(
  driverId: string,
  grids: Record<string, GridState>,
  allDriverIds: string[]
): GridState {
  const driverGrid = grids[driverId] || {};
  if (allDriverIds.length <= 1) return driverGrid;

  const filtered: GridState = {};
  for (const [key, value] of Object.entries(driverGrid)) {
    if (!value) continue;
    const allHave = allDriverIds.every(id => grids[id]?.[key] === true);
    if (!allHave) {
      filtered[key] = true;
    }
  }
  return filtered;
}

export function generateSuggestions(analyses: DriverAnalysis[]): Suggestion[] {
  const suggestions: Suggestion[] = [];

  for (const { driverName, stats } of analyses) {
    // Short rest warnings
    for (const rest of stats.restPeriods) {
      if (rest.durationHours < MIN_REST_HOURS) {
        suggestions.push({
          type: "rest",
          message: `${driverName} heeft slechts ${rest.durationHours}u rust tussen ${DAY_LABELS[rest.afterShift.dayOfWeek]} en ${DAY_LABELS[rest.beforeShift.dayOfWeek]} — verplaats een shift`,
          severity: "error",
        });
      }
    }

    // Capacity warnings
    if (stats.totalHours > MAX_WEEKLY_HOURS) {
      suggestions.push({
        type: "capacity",
        message: `${driverName} overschrijdt het weekmaximum: ${stats.totalHours}u / ${MAX_WEEKLY_HOURS}u`,
        severity: "error",
      });
    }

    // Available capacity
    if (stats.totalHours < DEFAULT_CAPACITY_HOURS - 10) {
      const remaining = DEFAULT_CAPACITY_HOURS - stats.totalHours;
      suggestions.push({
        type: "capacity",
        message: `${driverName} heeft nog ${remaining}u capaciteit beschikbaar`,
        severity: "info",
      });
    }

    // Short shifts that could be combined
    const shortShiftDays = stats.shifts.filter((s) => s.duration <= 3);
    if (shortShiftDays.length >= 2) {
      suggestions.push({
        type: "combine",
        message: `${driverName} heeft ${shortShiftDays.length} korte shifts (≤3u) — overweeg te combineren`,
        severity: "warning",
      });
    }
  }

  // Balance check
  if (analyses.length >= 2) {
    const hours = analyses.map((a) => a.stats.totalHours);
    const maxH = Math.max(...hours);
    const minH = Math.min(...hours);
    if (maxH - minH > 15) {
      const maxDriver = analyses.find((a) => a.stats.totalHours === maxH);
      const minDriver = analyses.find((a) => a.stats.totalHours === minH);
      if (maxDriver && minDriver) {
        suggestions.push({
          type: "balance",
          message: `Uren ongebalanceerd: ${maxDriver.driverName} (${maxH}u) vs ${minDriver.driverName} (${minH}u) — verschil van ${maxH - minH}u`,
          severity: "warning",
        });
      }
    }
  }

  return suggestions;
}
