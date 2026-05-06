import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { getOperationalWeekRange } from "@/lib/operationalTime";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Normalize a Belgian phone number to international format (+32...)
 * Accepts formats like:
 * - 0470 12 34 56
 * - 0470123456
 * - +32 470 12 34 56
 * - +32470123456
 * - 0032 470 12 34 56
 * - 00324 70123456
 */
export function normalizePhoneNumber(phoneNumber: string): string {
  if (!phoneNumber) return "";
  
  // Remove all non-digit characters except leading +
  let cleaned = phoneNumber.replace(/[^\d+]/g, '');
  
  // Handle different prefix formats
  if (cleaned.startsWith('00324')) {
    // 00324... -> +324...
    cleaned = '+32' + cleaned.substring(4);
  } else if (cleaned.startsWith('0032')) {
    // 0032... -> +32...
    cleaned = '+32' + cleaned.substring(4);
  } else if (cleaned.startsWith('+324')) {
    // Already correct format +324...
    // Keep as is
  } else if (cleaned.startsWith('+32')) {
    // +32 followed by 0 (incorrect but common) -> remove the 0
    if (cleaned.length > 3 && cleaned[3] === '0') {
      cleaned = '+32' + cleaned.substring(4);
    }
  } else if (cleaned.startsWith('04')) {
    // Belgian mobile starting with 04 -> +324
    cleaned = '+32' + cleaned.substring(1);
  } else if (cleaned.startsWith('0') && cleaned.length >= 9) {
    // Other Belgian numbers starting with 0
    cleaned = '+32' + cleaned.substring(1);
  }
  
  return cleaned;
}

/**
 * Format a normalized phone number for display
 * +32470123456 -> +32 470 12 34 56
 */
export function formatPhoneNumber(phoneNumber: string): string {
  const normalized = normalizePhoneNumber(phoneNumber);
  if (!normalized || normalized.length < 10) return phoneNumber;
  
  // Format Belgian mobile: +32 4XX XX XX XX
  if (normalized.startsWith('+324') && normalized.length === 12) {
    return `${normalized.slice(0, 3)} ${normalized.slice(3, 6)} ${normalized.slice(6, 8)} ${normalized.slice(8, 10)} ${normalized.slice(10)}`;
  }
  
  return normalized;
}

/**
 * Open navigation app with specified destination
 * On iOS: Opens Apple Maps
 * On Android/other: Opens Google Maps as fallback
 * 
 * @param address - The destination address or location
 * @param includeOrigin - If true, uses Google Maps direction mode (useful for "directions" scenario)
 */
/**
 * @deprecated Use `getOperationalWeekRange` from `@/lib/operationalTime`.
 * Kept as a thin alias so existing call sites keep working while we migrate.
 * Now returns the operational week (Mon 04:00 Brussels → next Mon 04:00 - 1ms).
 */
export function getBusinessWeekRange(now = new Date()) {
  // Lazy import to avoid circular deps with utils.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { getOperationalWeekRange } = require("@/lib/operationalTime");
  return getOperationalWeekRange(now);
}

export function openNavigationApp(address: string, includeOrigin: boolean = false): void {
  const encodedAddress = encodeURIComponent(address);
  const wazeUrl = `https://waze.com/ul?q=${encodedAddress}&navigate=yes`;
  window.open(wazeUrl, "_blank");
}
