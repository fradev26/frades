import type { Tables } from "@/integrations/supabase/types";
import { HubLocation } from "@/hooks/useHubLocations";
import { ZonePricingTier } from "@/hooks/useZonePricingTiers";
import { calculateZonePositioningFee, ZoneCalculationResult } from "@/lib/zoneCalculations";

export type PricingConfig = Tables<"pricing_config">;
export type PricingZone = Tables<"pricing_zones">;

// Extended pricing config with all new fields
export interface ExtendedPricingConfig extends PricingConfig {
  // Operational costs - Variable
  fuel_cost_per_km: number;
  maintenance_cost_per_km: number;
  tire_wear_per_km: number;
  depreciation_per_km: number;
  // Operational costs - Fixed
  driver_cost_per_hour: number;
  insurance_cost_per_hour: number;
  platform_cost_per_hour: number;
  license_cost_per_hour: number;
  // Repositioning
  hq_location: { lat: number; lng: number } | null;
  empty_km_cost: number;
  base_new_ride_probability: number;
  // Surge
  min_surge_multiplier: number;
  max_surge_multiplier: number;
  surge_enabled: boolean;
  // Risk factors
  traffic_factor: number;
  weather_factor: number;
  event_factor: number;
  peak_hour_factor: number;
  // Profitability
  min_driver_revenue_per_hour: number;
  min_business_margin_percent: number;
  target_profit_per_ride: number;
  // NEW: ETA discount
  eta_discount_enabled: boolean;
  eta_discount_max_percent: number;
  // NEW: Directional airport surcharges
  airport_surcharge_to: number;
  airport_surcharge_from: number;
  // NEW: Waiting time
  free_waiting_minutes: number;
  waiting_price_per_minute: number;
}

export interface AdvancedPriceBreakdown {
  // Base components
  basePrice: number;
  distancePrice: number;
  timePrice: number;
  
  // Zone positioning fee
  zonePositioningFee: number;
  zoneInfo: ZoneCalculationResult | null;
  
  // NEW: Minimum fare
  minimumFareApplied: boolean;
  minimumFareAmount: number;
  priceBeforeMinimum: number;
  
  // Operational costs
  variableCosts: number;
  fixedCosts: number;
  totalOperationalCost: number;
  
  // Repositioning
  repositioningCost: number;
  deadMileagePercent: number;
  
  // NEW: ETA discount
  etaDiscountApplied: boolean;
  etaDiscountAmount: number;
  etaMinutes: number;
  
  // Multipliers applied
  zoneMultiplier: number;
  surgeMultiplier: number;
  riskMultiplier: number;
  combinedMultiplier: number;
  
  // Surcharges
  nightSurcharge: number;
  weekendSurcharge: number;
  airportSurcharge: number;
  peakHourSurcharge: number;
  totalSurcharges: number;
  surchargesApplied: string[];
  
  // NEW: Airport direction
  airportDirection: 'to' | 'from' | 'within' | null;
  
  // NEW: Waiting time
  waitingMinutes: number;
  waitingCost: number;
  freeWaitingMinutes: number;
  billableWaitingMinutes: number;
  
  // Final price
  subtotal: number;
  totalPrice: number;
  
  // Profitability analysis
  grossProfit: number;
  netProfit: number;
  businessMarginPercent: number;
  driverRevenuePerHour: number;
  meetsTargets: boolean;
  warnings: string[];
  
  // Quote required flag
  requiresQuote: boolean;
}

export interface AdvancedPriceParams {
  distanceKm: number;
  durationMin: number;
  pricing: ExtendedPricingConfig;
  pickupTime: Date;
  pickupAddress: string;
  destinationAddress: string;
  pickupLat?: number;
  pickupLng?: number;
  dropoffLat?: number;
  dropoffLng?: number;
  zones?: PricingZone[];
  currentSurgeMultiplier?: number;
  // New hub-based zone system
  hubs?: HubLocation[];
  zoneTiers?: ZonePricingTier[];
  // NEW: Optional waiting time (for completed rides)
  actualWaitingMinutes?: number;
  // NEW: Driver ETA in minutes (for ETA-based discount)
  driverEtaMinutes?: number;
}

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
  return day === 0 || day === 6;
}

export function isPeakHour(pickupTime: Date): boolean {
  const hour = pickupTime.getHours();
  const day = pickupTime.getDay();
  // Weekday peak hours: 7-9 AM and 5-7 PM
  if (day >= 1 && day <= 5) {
    return (hour >= 7 && hour < 9) || (hour >= 17 && hour < 19);
  }
  return false;
}

// Haversine distance calculation
export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Find zone for location
export function findZoneForLocation(
  lat: number,
  lng: number,
  zones: PricingZone[]
): PricingZone | null {
  for (const zone of zones) {
    if (zone.center_lat && zone.center_lng && zone.radius_km) {
      const distance = calculateDistanceKm(lat, lng, Number(zone.center_lat), Number(zone.center_lng));
      if (distance <= Number(zone.radius_km)) {
        return zone;
      }
    }
  }
  return null;
}

// Calculate repositioning cost
export function calculateRepositioningCost(
  dropoffLat: number | undefined,
  dropoffLng: number | undefined,
  hqLocation: { lat: number; lng: number } | null,
  emptyKmCost: number,
  newRideProbability: number
): number {
  if (!dropoffLat || !dropoffLng || !hqLocation) return 0;
  
  const distanceToHQ = calculateDistanceKm(
    dropoffLat,
    dropoffLng,
    hqLocation.lat,
    hqLocation.lng
  );
  
  return distanceToHQ * emptyKmCost * (1 - newRideProbability);
}

// Calculate dead mileage percentage
export function calculateDeadMileagePercent(
  rideDistanceKm: number,
  returnDistanceKm: number
): number {
  if (rideDistanceKm + returnDistanceKm === 0) return 0;
  return (returnDistanceKm / (rideDistanceKm + returnDistanceKm)) * 100;
}

// Calculate zone multiplier
export function getZoneMultiplier(
  lat: number | undefined,
  lng: number | undefined,
  zones: PricingZone[]
): { multiplier: number; zoneName: string | null } {
  if (!lat || !lng || !zones.length) return { multiplier: 1.0, zoneName: null };
  
  const zone = findZoneForLocation(lat, lng, zones);
  if (!zone) return { multiplier: 1.0, zoneName: null };
  
  // Calculate demand/supply ratio
  const demandSupplyRatio = Number(zone.demand_score) / Math.max(Number(zone.supply_score), 0.1);
  const baseMultiplier = Number(zone.multiplier);
  
  // Combine zone's base multiplier with demand/supply dynamics
  const finalMultiplier = baseMultiplier * Math.min(Math.max(demandSupplyRatio, 0.8), 1.5);
  
  return { 
    multiplier: Math.round(finalMultiplier * 100) / 100,
    zoneName: zone.name 
  };
}

// Calculate variable operational costs
export function calculateVariableCosts(
  distanceKm: number,
  pricing: ExtendedPricingConfig
): number {
  const fuelCost = distanceKm * (Number(pricing.fuel_cost_per_km) || 0);
  const maintenanceCost = distanceKm * (Number(pricing.maintenance_cost_per_km) || 0);
  const tireCost = distanceKm * (Number(pricing.tire_wear_per_km) || 0);
  const depreciationCost = distanceKm * (Number(pricing.depreciation_per_km) || 0);
  
  return fuelCost + maintenanceCost + tireCost + depreciationCost;
}

// Calculate fixed operational costs
export function calculateFixedCosts(
  durationMin: number,
  pricing: ExtendedPricingConfig
): number {
  const hours = durationMin / 60;
  const driverCost = hours * (Number(pricing.driver_cost_per_hour) || 0);
  const insuranceCost = hours * (Number(pricing.insurance_cost_per_hour) || 0);
  const platformCost = hours * (Number(pricing.platform_cost_per_hour) || 0);
  const licenseCost = hours * (Number(pricing.license_cost_per_hour) || 0);
  
  return driverCost + insuranceCost + platformCost + licenseCost;
}

// Calculate risk multiplier
export function calculateRiskMultiplier(
  pricing: ExtendedPricingConfig,
  pickupTime: Date
): number {
  let multiplier = 1.0;
  
  multiplier *= Number(pricing.traffic_factor) || 1.0;
  multiplier *= Number(pricing.weather_factor) || 1.0;
  multiplier *= Number(pricing.event_factor) || 1.0;
  
  if (isPeakHour(pickupTime)) {
    multiplier *= Number(pricing.peak_hour_factor) || 1.0;
  }
  
  return Math.round(multiplier * 100) / 100;
}

// Main advanced price calculation
export function calculateAdvancedPrice(params: AdvancedPriceParams): AdvancedPriceBreakdown {
  const { 
    distanceKm, 
    durationMin, 
    pricing, 
    pickupTime, 
    pickupAddress, 
    destinationAddress,
    pickupLat,
    pickupLng,
    dropoffLat,
    dropoffLng,
    zones = [],
    currentSurgeMultiplier = 1.0,
    hubs = [],
    zoneTiers = [],
    actualWaitingMinutes = 0,
    driverEtaMinutes,
  } = params;

  const warnings: string[] = [];
  const surchargesApplied: string[] = [];

  // Base price components
  const basePrice = Number(pricing.base_price) || 5;
  const pricePerKm = Number(pricing.price_per_km) || 2.5;
  const pricePerMinute = Number(pricing.price_per_minute) || 0.5;

  const distancePrice = distanceKm * pricePerKm;
  const timePrice = durationMin * pricePerMinute;

  // Zone positioning fee based on hub distance
  const zoneInfo = calculateZonePositioningFee(pickupLat, pickupLng, hubs, zoneTiers);
  let zonePositioningFee = zoneInfo.positioningFee;
  const requiresQuote = zoneInfo.requiresQuote;

  // NEW: ETA-based discount on positioning fee
  let etaDiscountApplied = false;
  let etaDiscountAmount = 0;
  const etaMinutes = driverEtaMinutes ?? 0;
  
  if (pricing.eta_discount_enabled && driverEtaMinutes !== undefined && zonePositioningFee > 0) {
    // Calculate expected positioning time based on zone distance (assume 1.5 min per km)
    const expectedPositioningTime = (zoneInfo.distanceToHub || 0) * 1.5;
    
    if (driverEtaMinutes < expectedPositioningTime && expectedPositioningTime > 0) {
      const discountPercent = ((expectedPositioningTime - driverEtaMinutes) / expectedPositioningTime) * 
        (Number(pricing.eta_discount_max_percent) || 50);
      etaDiscountAmount = zonePositioningFee * (discountPercent / 100);
      zonePositioningFee -= etaDiscountAmount;
      etaDiscountApplied = true;
      surchargesApplied.push(`ETA korting (-€${etaDiscountAmount.toFixed(2)})`);
    }
  }

  // Add zone info to surcharges display if applicable
  if (zoneInfo.zone && zonePositioningFee > 0) {
    surchargesApplied.push(`${zoneInfo.zone.zone_name} (+€${zonePositioningFee.toFixed(2)})`);
  }

  // NEW: Waiting time calculation
  const freeWaitingMinutes = Number(pricing.free_waiting_minutes) || 10;
  const waitingPricePerMin = Number(pricing.waiting_price_per_minute) || 0.75;
  const billableWaitingMinutes = Math.max(0, actualWaitingMinutes - freeWaitingMinutes);
  const waitingCost = billableWaitingMinutes * waitingPricePerMin;
  
  if (waitingCost > 0) {
    surchargesApplied.push(`Wachttijd ${billableWaitingMinutes}min (+€${waitingCost.toFixed(2)})`);
  }

  // Operational costs
  const variableCosts = calculateVariableCosts(distanceKm, pricing);
  const fixedCosts = calculateFixedCosts(durationMin, pricing);
  const totalOperationalCost = variableCosts + fixedCosts;

  // Repositioning (legacy HQ-based, kept for backwards compatibility)
  const hqLocation = pricing.hq_location as { lat: number; lng: number } | null;
  const repositioningCost = calculateRepositioningCost(
    dropoffLat,
    dropoffLng,
    hqLocation,
    Number(pricing.empty_km_cost) || 0,
    Number(pricing.base_new_ride_probability) || 0.3
  );

  // Dead mileage calculation
  let returnDistanceKm = 0;
  if (dropoffLat && dropoffLng && hqLocation) {
    returnDistanceKm = calculateDistanceKm(dropoffLat, dropoffLng, hqLocation.lat, hqLocation.lng);
  }
  const deadMileagePercent = calculateDeadMileagePercent(distanceKm, returnDistanceKm);

  // Zone multiplier
  const { multiplier: zoneMultiplier, zoneName } = getZoneMultiplier(pickupLat, pickupLng, zones);
  if (zoneName && zoneMultiplier !== 1.0) {
    surchargesApplied.push(`Zone ${zoneName} (×${zoneMultiplier.toFixed(2)})`);
  }

  // Surge multiplier
  let surgeMultiplier = 1.0;
  if (pricing.surge_enabled) {
    surgeMultiplier = Math.min(
      Math.max(currentSurgeMultiplier, Number(pricing.min_surge_multiplier) || 1.0),
      Number(pricing.max_surge_multiplier) || 2.5
    );
    if (surgeMultiplier > 1.0) {
      surchargesApplied.push(`Surge (×${surgeMultiplier.toFixed(2)})`);
    }
  }

  // Risk multiplier
  const riskMultiplier = calculateRiskMultiplier(pricing, pickupTime);
  if (riskMultiplier > 1.0) {
    surchargesApplied.push(`Risicofactor (×${riskMultiplier.toFixed(2)})`);
  }

  // Combined multiplier
  const combinedMultiplier = zoneMultiplier * surgeMultiplier * riskMultiplier;

  // Calculate subtotal before surcharges
  let subtotal = basePrice + distancePrice + timePrice + zonePositioningFee + repositioningCost + waitingCost;
  subtotal *= combinedMultiplier;

  // Surcharges
  const nightSurchargePercent = Number(pricing.night_surcharge_percent) || 0;
  const weekendSurchargePercent = Number(pricing.weekend_surcharge_percent) || 0;

  let nightSurcharge = 0;
  if (isNightTime(pickupTime) && nightSurchargePercent > 0) {
    nightSurcharge = subtotal * (nightSurchargePercent / 100);
    surchargesApplied.push(`Nachttoeslag (+${nightSurchargePercent}%)`);
  }

  let weekendSurcharge = 0;
  if (isWeekend(pickupTime) && weekendSurchargePercent > 0) {
    weekendSurcharge = subtotal * (weekendSurchargePercent / 100);
    surchargesApplied.push(`Weekendtoeslag (+${weekendSurchargePercent}%)`);
  }

  // NEW: Directional airport surcharge
  let airportSurcharge = 0;
  let airportDirection: 'to' | 'from' | 'within' | null = null;
  const pickupIsAirport = isAirportLocation(pickupAddress);
  const destIsAirport = isAirportLocation(destinationAddress);
  
  const airportSurchargeTo = Number(pricing.airport_surcharge_to) || Number(pricing.airport_surcharge) || 0;
  const airportSurchargeFrom = Number(pricing.airport_surcharge_from) || (Number(pricing.airport_surcharge) || 0) * 0.5;
  
  if (pickupIsAirport && destIsAirport) {
    // Within airport
    airportDirection = 'within';
    airportSurcharge = airportSurchargeFrom; // Use lower rate
    if (airportSurcharge > 0) {
      surchargesApplied.push(`Luchthaven intern (+€${airportSurcharge.toFixed(2)})`);
    }
  } else if (pickupIsAirport) {
    // From airport - lower surcharge (back-to-back opportunity)
    airportDirection = 'from';
    airportSurcharge = airportSurchargeFrom;
    if (airportSurcharge > 0) {
      surchargesApplied.push(`Vanaf luchthaven (+€${airportSurcharge.toFixed(2)})`);
    }
  } else if (destIsAirport) {
    // To airport - higher surcharge (dead mileage return)
    airportDirection = 'to';
    airportSurcharge = airportSurchargeTo;
    if (airportSurcharge > 0) {
      surchargesApplied.push(`Naar luchthaven (+€${airportSurcharge.toFixed(2)})`);
    }
  }

  let peakHourSurcharge = 0;
  // Peak hour already included in risk multiplier

  const totalSurcharges = nightSurcharge + weekendSurcharge + airportSurcharge + peakHourSurcharge;
  const priceBeforeMinimum = subtotal + totalSurcharges;

  // NEW: Minimum fare check
  let minimumFareApplied = false;
  let minimumFareAmount = 0;
  let totalPrice = priceBeforeMinimum;
  
  if (zoneInfo.zone?.minimum_fare && zoneInfo.zone.minimum_fare > 0) {
    minimumFareAmount = Number(zoneInfo.zone.minimum_fare);
    if (totalPrice < minimumFareAmount) {
      minimumFareApplied = true;
      totalPrice = minimumFareAmount;
      surchargesApplied.push(`Minimum tarief (€${minimumFareAmount.toFixed(2)})`);
    }
  }

  // Profitability analysis
  const grossProfit = totalPrice - totalOperationalCost;
  const netProfit = grossProfit - repositioningCost;
  const businessMarginPercent = totalPrice > 0 ? (netProfit / totalPrice) * 100 : 0;
  const driverRevenuePerHour = durationMin > 0 ? (grossProfit / durationMin) * 60 : 0;

  // Check targets
  const minDriverRevenue = Number(pricing.min_driver_revenue_per_hour) || 25;
  const minMargin = Number(pricing.min_business_margin_percent) || 20;
  const targetProfit = Number(pricing.target_profit_per_ride) || 15;

  let meetsTargets = true;

  if (driverRevenuePerHour < minDriverRevenue) {
    warnings.push(`Chauffeur €/uur (€${driverRevenuePerHour.toFixed(2)}) onder minimum (€${minDriverRevenue})`);
    meetsTargets = false;
  }

  if (businessMarginPercent < minMargin) {
    warnings.push(`Marge (${businessMarginPercent.toFixed(1)}%) onder minimum (${minMargin}%)`);
    meetsTargets = false;
  }

  if (netProfit < targetProfit) {
    warnings.push(`Winst (€${netProfit.toFixed(2)}) onder target (€${targetProfit})`);
    meetsTargets = false;
  }

  if (deadMileagePercent > 40) {
    warnings.push(`Hoge dead mileage (${deadMileagePercent.toFixed(1)}%)`);
  }

  return {
    basePrice: round(basePrice),
    distancePrice: round(distancePrice),
    timePrice: round(timePrice),
    zonePositioningFee: round(zonePositioningFee),
    zoneInfo,
    minimumFareApplied,
    minimumFareAmount: round(minimumFareAmount),
    priceBeforeMinimum: round(priceBeforeMinimum),
    variableCosts: round(variableCosts),
    fixedCosts: round(fixedCosts),
    totalOperationalCost: round(totalOperationalCost),
    repositioningCost: round(repositioningCost),
    deadMileagePercent: round(deadMileagePercent),
    etaDiscountApplied,
    etaDiscountAmount: round(etaDiscountAmount),
    etaMinutes,
    zoneMultiplier,
    surgeMultiplier,
    riskMultiplier,
    combinedMultiplier: round(combinedMultiplier),
    nightSurcharge: round(nightSurcharge),
    weekendSurcharge: round(weekendSurcharge),
    airportSurcharge: round(airportSurcharge),
    peakHourSurcharge: round(peakHourSurcharge),
    totalSurcharges: round(totalSurcharges),
    surchargesApplied,
    airportDirection,
    waitingMinutes: actualWaitingMinutes,
    waitingCost: round(waitingCost),
    freeWaitingMinutes,
    billableWaitingMinutes,
    subtotal: round(subtotal),
    totalPrice: round(totalPrice),
    grossProfit: round(grossProfit),
    netProfit: round(netProfit),
    businessMarginPercent: round(businessMarginPercent),
    driverRevenuePerHour: round(driverRevenuePerHour),
    meetsTargets,
    warnings,
    requiresQuote,
  };
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatPrice(price: number): string {
  return `€${price.toFixed(2).replace('.', ',')}`;
}

export function formatPercent(value: number): string {
  return `${value.toFixed(1).replace('.', ',')}%`;
}
