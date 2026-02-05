import { HubLocation } from "@/hooks/useHubLocations";
import { ZonePricingTier } from "@/hooks/useZonePricingTiers";

// Haversine distance calculation between two coordinates
export function calculateHaversineDistance(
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

// Find the nearest hub to a given location
export function findNearestHub(
  pickupLat: number,
  pickupLng: number,
  hubs: HubLocation[]
): { hub: HubLocation; distanceKm: number } | null {
  if (!hubs.length) return null;
  
  let nearestHub: HubLocation | null = null;
  let minDistance = Infinity;
  
  for (const hub of hubs) {
    if (!hub.is_active) continue;
    
    const distance = calculateHaversineDistance(
      pickupLat,
      pickupLng,
      hub.lat,
      hub.lng
    );
    
    if (distance < minDistance) {
      minDistance = distance;
      nearestHub = hub;
    }
  }
  
  if (!nearestHub) return null;
  
  return {
    hub: nearestHub,
    distanceKm: Math.round(minDistance * 10) / 10, // Round to 1 decimal
  };
}

// Find the zone tier based on distance to nearest hub
export function findZoneTier(
  distanceKm: number,
  tiers: ZonePricingTier[]
): ZonePricingTier | null {
  if (!tiers.length) return null;
  
  // Sort by zone_number to ensure correct order
  const sortedTiers = [...tiers].sort((a, b) => a.zone_number - b.zone_number);
  
  for (const tier of sortedTiers) {
    if (!tier.is_active) continue;
    
    const minKm = tier.min_distance_km;
    const maxKm = tier.max_distance_km;
    
    // Check if distance falls within this zone
    if (distanceKm >= minKm && (maxKm === null || distanceKm < maxKm)) {
      return tier;
    }
  }
  
  // If no zone matches (e.g., beyond zone 5), return the last active zone
  const activeZones = sortedTiers.filter(t => t.is_active);
  return activeZones[activeZones.length - 1] || null;
}

// Calculate the zone positioning fee for a given pickup location
export interface ZoneCalculationResult {
  hub: HubLocation | null;
  distanceToHub: number;
  zone: ZonePricingTier | null;
  positioningFee: number;
  requiresQuote: boolean;
}

export function calculateZonePositioningFee(
  pickupLat: number | undefined,
  pickupLng: number | undefined,
  hubs: HubLocation[],
  tiers: ZonePricingTier[]
): ZoneCalculationResult {
  const result: ZoneCalculationResult = {
    hub: null,
    distanceToHub: 0,
    zone: null,
    positioningFee: 0,
    requiresQuote: false,
  };
  
  // If no coordinates, return default (no fee)
  if (pickupLat === undefined || pickupLng === undefined) {
    return result;
  }
  
  // Find nearest hub
  const nearestHubResult = findNearestHub(pickupLat, pickupLng, hubs);
  if (!nearestHubResult) return result;
  
  result.hub = nearestHubResult.hub;
  result.distanceToHub = nearestHubResult.distanceKm;
  
  // Find zone tier based on distance
  const zoneTier = findZoneTier(nearestHubResult.distanceKm, tiers);
  if (!zoneTier) return result;
  
  result.zone = zoneTier;
  result.requiresQuote = zoneTier.requires_quote;
  result.positioningFee = zoneTier.positioning_fee ?? 0;
  
  return result;
}

// Format the zone info for display
export function formatZoneInfo(result: ZoneCalculationResult): string {
  if (!result.hub || !result.zone) {
    return "Standaard zone";
  }
  
  if (result.requiresQuote) {
    return `${result.zone.zone_name} (offerte vereist)`;
  }
  
  return `${result.zone.zone_name} - ${result.distanceToHub.toFixed(1)}km vanaf ${result.hub.name}`;
}
