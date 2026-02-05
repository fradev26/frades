import type { Tables } from "@/integrations/supabase/types";
import { HubLocation } from "@/hooks/useHubLocations";
import { ZonePricingTier } from "@/hooks/useZonePricingTiers";
import { calculateZonePositioningFee, ZoneCalculationResult } from "@/lib/zoneCalculations";

export type PricingConfig = Tables<"pricing_config">;

const AIRPORT_KEYWORDS = [
  'airport', 'luchthaven', 'zaventem', 'brussels airport',
  'schiphol', 'charleroi', 'eindhoven airport', 'luchthavenweg',
  'brussel-nationaal', 'brussels national'
];

export function isAirportLocation(address: string): boolean {
  const lower = address.toLowerCase();
  return AIRPORT_KEYWORDS.some(keyword => lower.includes(keyword));
}

export function isNightTime(pickupTime: Date): boolean {
  const hour = pickupTime.getHours();
  return hour >= 22 || hour < 6;
}

export function isWeekend(pickupTime: Date): boolean {
  const day = pickupTime.getDay();
  return day === 0 || day === 6; // Sunday = 0, Saturday = 6
}

export interface PriceCalculationParams {
  distanceKm: number;
  durationMin: number;
  pricing: PricingConfig;
  pickupTime: Date;
  pickupAddress: string;
  destinationAddress: string;
  // Zone-based pricing (optional)
  pickupLat?: number;
  pickupLng?: number;
  hubs?: HubLocation[];
  zoneTiers?: ZonePricingTier[];
}

export interface PriceBreakdown {
  basePrice: number;
  distancePrice: number;
  timePrice: number;
  nightSurcharge: number;
  weekendSurcharge: number;
  airportSurcharge: number;
  zonePositioningFee: number;
  totalPrice: number;
  surchargesApplied: string[];
  zoneInfo: ZoneCalculationResult | null;
  requiresQuote: boolean;
}

export function calculatePrice(params: PriceCalculationParams): PriceBreakdown {
  const { 
    distanceKm, 
    durationMin, 
    pricing, 
    pickupTime, 
    pickupAddress, 
    destinationAddress,
    pickupLat,
    pickupLng,
    hubs = [],
    zoneTiers = [],
  } = params;
  
  const basePrice = Number(pricing.base_price) || 5;
  const pricePerKm = Number(pricing.price_per_km) || 2.5;
  const pricePerMinute = Number(pricing.price_per_minute) || 0.5;
  const nightSurchargePercent = Number(pricing.night_surcharge_percent) || 25;
  const weekendSurchargePercent = Number(pricing.weekend_surcharge_percent) || 15;
  const airportSurchargeAmount = Number(pricing.airport_surcharge) || 10;
  
  // Base components
  const distancePrice = distanceKm * pricePerKm;
  const timePrice = durationMin * pricePerMinute;
  
  // Zone positioning fee
  const zoneInfo = calculateZonePositioningFee(pickupLat, pickupLng, hubs, zoneTiers);
  const zonePositioningFee = zoneInfo.positioningFee;
  const requiresQuote = zoneInfo.requiresQuote;
  
  let subtotal = basePrice + distancePrice + timePrice + zonePositioningFee;
  const surchargesApplied: string[] = [];
  
  // Zone info display
  if (zoneInfo.zone && zonePositioningFee > 0) {
    surchargesApplied.push(`${zoneInfo.zone.zone_name} (+€${zonePositioningFee.toFixed(0)})`);
  }
  
  // Night surcharge
  let nightSurcharge = 0;
  if (isNightTime(pickupTime)) {
    nightSurcharge = subtotal * (nightSurchargePercent / 100);
    surchargesApplied.push(`Nachttoeslag (+${nightSurchargePercent}%)`);
  }
  
  // Weekend surcharge
  let weekendSurcharge = 0;
  if (isWeekend(pickupTime)) {
    weekendSurcharge = subtotal * (weekendSurchargePercent / 100);
    surchargesApplied.push(`Weekendtoeslag (+${weekendSurchargePercent}%)`);
  }
  
  // Airport surcharge
  let airportSurcharge = 0;
  const isAirport = isAirportLocation(pickupAddress) || isAirportLocation(destinationAddress);
  if (isAirport) {
    airportSurcharge = airportSurchargeAmount;
    surchargesApplied.push(`Luchthaven (€${airportSurchargeAmount})`);
  }
  
  const totalPrice = subtotal + nightSurcharge + weekendSurcharge + airportSurcharge;
  
  return {
    basePrice: Math.round(basePrice * 100) / 100,
    distancePrice: Math.round(distancePrice * 100) / 100,
    timePrice: Math.round(timePrice * 100) / 100,
    nightSurcharge: Math.round(nightSurcharge * 100) / 100,
    weekendSurcharge: Math.round(weekendSurcharge * 100) / 100,
    airportSurcharge: Math.round(airportSurcharge * 100) / 100,
    zonePositioningFee: Math.round(zonePositioningFee * 100) / 100,
    totalPrice: Math.round(totalPrice * 100) / 100,
    surchargesApplied,
    zoneInfo,
    requiresQuote,
  };
}

export interface HourlyPriceParams {
  hours: number;
  pricing: PricingConfig;
  pickupTime: Date;
  pickupAddress: string;
  // Zone-based pricing (optional)
  pickupLat?: number;
  pickupLng?: number;
  hubs?: HubLocation[];
  zoneTiers?: ZonePricingTier[];
}

export function calculateHourlyPrice(params: HourlyPriceParams): PriceBreakdown {
  const { 
    hours, 
    pricing, 
    pickupTime, 
    pickupAddress,
    pickupLat,
    pickupLng,
    hubs = [],
    zoneTiers = [],
  } = params;
  
  const hourlyRate = Number(pricing.hourly_rate) || 45;
  const nightSurchargePercent = Number(pricing.night_surcharge_percent) || 25;
  const weekendSurchargePercent = Number(pricing.weekend_surcharge_percent) || 15;
  const airportSurchargeAmount = Number(pricing.airport_surcharge) || 10;
  
  const basePrice = hours * hourlyRate;
  const surchargesApplied: string[] = [];
  
  // Zone positioning fee
  const zoneInfo = calculateZonePositioningFee(pickupLat, pickupLng, hubs, zoneTiers);
  const zonePositioningFee = zoneInfo.positioningFee;
  const requiresQuote = zoneInfo.requiresQuote;
  
  let subtotal = basePrice + zonePositioningFee;
  
  // Zone info display
  if (zoneInfo.zone && zonePositioningFee > 0) {
    surchargesApplied.push(`${zoneInfo.zone.zone_name} (+€${zonePositioningFee.toFixed(0)})`);
  }
  
  // Night surcharge
  let nightSurcharge = 0;
  if (isNightTime(pickupTime)) {
    nightSurcharge = subtotal * (nightSurchargePercent / 100);
    surchargesApplied.push(`Nachttoeslag (+${nightSurchargePercent}%)`);
  }
  
  // Weekend surcharge
  let weekendSurcharge = 0;
  if (isWeekend(pickupTime)) {
    weekendSurcharge = subtotal * (weekendSurchargePercent / 100);
    surchargesApplied.push(`Weekendtoeslag (+${weekendSurchargePercent}%)`);
  }
  
  // Airport surcharge
  let airportSurcharge = 0;
  if (isAirportLocation(pickupAddress)) {
    airportSurcharge = airportSurchargeAmount;
    surchargesApplied.push(`Luchthaven (€${airportSurchargeAmount})`);
  }
  
  const totalPrice = subtotal + nightSurcharge + weekendSurcharge + airportSurcharge;
  
  return {
    basePrice: Math.round(basePrice * 100) / 100,
    distancePrice: 0,
    timePrice: 0,
    nightSurcharge: Math.round(nightSurcharge * 100) / 100,
    weekendSurcharge: Math.round(weekendSurcharge * 100) / 100,
    airportSurcharge: Math.round(airportSurcharge * 100) / 100,
    zonePositioningFee: Math.round(zonePositioningFee * 100) / 100,
    totalPrice: Math.round(totalPrice * 100) / 100,
    surchargesApplied,
    zoneInfo,
    requiresQuote,
  };
}

export function formatPrice(price: number): string {
  return `€${price.toFixed(2).replace('.', ',')}`;
}
