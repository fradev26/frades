import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// ─── Airport detection ───
const AIRPORT_KEYWORDS = [
  "airport", "luchthaven", "zaventem", "brussels airport",
  "schiphol", "charleroi", "eindhoven airport", "luchthavenweg",
  "brussel-nationaal", "brussels national",
];

function isAirportLocation(address: string): boolean {
  const lower = address.toLowerCase();
  return AIRPORT_KEYWORDS.some((kw) => lower.includes(kw));
}

function isNightTime(pickupTime: Date): boolean {
  const hour = pickupTime.getHours();
  return hour >= 22 || hour < 6;
}

function isWeekend(pickupTime: Date): boolean {
  const day = pickupTime.getDay();
  return day === 0 || day === 6;
}

// ─── Haversine ───
function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── Zone positioning fee ───
interface ZoneResult {
  hubName: string | null;
  distanceToHub: number;
  zoneName: string | null;
  zoneNumber: number | null;
  positioningFee: number;
  minimumFare: number | null;
  requiresQuote: boolean;
}

function calculateZonePositioningFee(
  pickupLat: number | undefined,
  pickupLng: number | undefined,
  hubs: any[],
  tiers: any[]
): ZoneResult {
  const result: ZoneResult = {
    hubName: null,
    distanceToHub: 0,
    zoneName: null,
    zoneNumber: null,
    positioningFee: 0,
    minimumFare: null,
    requiresQuote: false,
  };

  if (pickupLat === undefined || pickupLng === undefined) return result;

  // Find nearest active hub
  let minDist = Infinity;
  let nearestHub: any = null;
  for (const hub of hubs) {
    if (!hub.is_active) continue;
    const d = haversine(pickupLat, pickupLng, Number(hub.lat), Number(hub.lng));
    if (d < minDist) {
      minDist = d;
      nearestHub = hub;
    }
  }
  if (!nearestHub) return result;

  result.hubName = nearestHub.name;
  result.distanceToHub = Math.round(minDist * 10) / 10;

  // Find zone tier
  const sorted = [...tiers].filter((t: any) => t.is_active).sort((a: any, b: any) => a.zone_number - b.zone_number);
  let tier: any = null;
  for (const t of sorted) {
    if (minDist >= t.min_distance_km && (t.max_distance_km === null || minDist < t.max_distance_km)) {
      tier = t;
      break;
    }
  }
  if (!tier && sorted.length > 0) tier = sorted[sorted.length - 1];
  if (!tier) return result;

  result.zoneName = tier.zone_name;
  result.zoneNumber = tier.zone_number;
  result.requiresQuote = tier.requires_quote;
  result.positioningFee = tier.positioning_fee ?? 0;
  result.minimumFare = tier.minimum_fare;

  return result;
}

// ─── Price calculation (route mode) ───
function calculateRoutePrice(
  distanceKm: number,
  durationMin: number,
  pricing: any,
  pickupTime: Date,
  pickupAddress: string,
  destinationAddress: string,
  zoneResult: ZoneResult,
  options: { isBusinessAccount?: boolean; isPremiumCorporate?: boolean } = {}
) {
  const basePrice = Number(pricing.base_price) || 5;
  const pricePerKm = Number(pricing.price_per_km) || 2.5;
  const pricePerMinute = Number(pricing.price_per_minute) || 0.5;
  const nightSurchargePercent = Number(pricing.night_surcharge_percent) || 25;
  const weekendSurchargePercent = Number(pricing.weekend_surcharge_percent) || 15;
  const airportSurchargeAmount = Number(pricing.airport_surcharge) || 10;

  const distancePrice = distanceKm * pricePerKm;
  const timePrice = durationMin * pricePerMinute;
  const zonePositioningFee = zoneResult.positioningFee;

  let subtotal = basePrice + distancePrice + timePrice + zonePositioningFee;
  const surchargesApplied: string[] = [];

  if (zoneResult.zoneName && zonePositioningFee > 0) {
    surchargesApplied.push(`${zoneResult.zoneName} (+€${zonePositioningFee.toFixed(0)})`);
  }

  let nightSurcharge = 0;
  if (isNightTime(pickupTime) && !options.isBusinessAccount) {
    nightSurcharge = subtotal * (nightSurchargePercent / 100);
    surchargesApplied.push(`Nachttoeslag (+${nightSurchargePercent}%)`);
  }

  let weekendSurcharge = 0;
  if (isWeekend(pickupTime) && !options.isBusinessAccount) {
    weekendSurcharge = subtotal * (weekendSurchargePercent / 100);
    surchargesApplied.push(`Weekendtoeslag (+${weekendSurchargePercent}%)`);
  }

  let airportSurcharge = 0;
  if (isAirportLocation(pickupAddress) || isAirportLocation(destinationAddress)) {
    airportSurcharge = airportSurchargeAmount;
    surchargesApplied.push(`Luchthaven (€${airportSurchargeAmount})`);
  }

  let totalPrice = subtotal + nightSurcharge + weekendSurcharge + airportSurcharge;

  // Minimum fare check
  let minimumFareApplied = false;
  if (zoneResult.minimumFare && zoneResult.minimumFare > 0 && totalPrice < zoneResult.minimumFare) {
    minimumFareApplied = true;
    totalPrice = zoneResult.minimumFare;
    surchargesApplied.push(`Minimum tarief (€${zoneResult.minimumFare.toFixed(2)})`);
  }

  return {
    basePrice: round(basePrice),
    distancePrice: round(distancePrice),
    timePrice: round(timePrice),
    nightSurcharge: round(nightSurcharge),
    weekendSurcharge: round(weekendSurcharge),
    airportSurcharge: round(airportSurcharge),
    zonePositioningFee: round(zonePositioningFee),
    totalPrice: round(totalPrice),
    surchargesApplied,
    zoneInfo: {
      hubName: zoneResult.hubName,
      distanceToHub: zoneResult.distanceToHub,
      zoneName: zoneResult.zoneName,
      zoneNumber: zoneResult.zoneNumber,
      positioningFee: zoneResult.positioningFee,
      requiresQuote: zoneResult.requiresQuote,
    },
    requiresQuote: zoneResult.requiresQuote,
    minimumFareApplied,
  };
}

// ─── Price calculation (hourly mode) ───
function calculateHourlyPriceServer(
  hours: number,
  pricing: any,
  isOwnVehicle: boolean,
  zoneResult: ZoneResult
) {
  const FULL_HOURLY_RATE = 150;
  const chauffeurOnlyRate = Number(pricing.hourly_rate) || 45;
  const hourlyRate = isOwnVehicle ? chauffeurOnlyRate : FULL_HOURLY_RATE;
  const baseTotal = hours * hourlyRate;
  const zonePositioningFee = zoneResult.positioningFee;
  const totalPrice = baseTotal + zonePositioningFee;
  const surchargesApplied: string[] = [];

  if (zoneResult.zoneName && zonePositioningFee > 0) {
    surchargesApplied.push(`${zoneResult.zoneName} (+€${zonePositioningFee.toFixed(0)})`);
  }

  return {
    basePrice: round(baseTotal),
    distancePrice: 0,
    timePrice: 0,
    nightSurcharge: 0,
    weekendSurcharge: 0,
    airportSurcharge: 0,
    zonePositioningFee: round(zonePositioningFee),
    totalPrice: round(totalPrice),
    surchargesApplied,
    zoneInfo: {
      hubName: zoneResult.hubName,
      distanceToHub: zoneResult.distanceToHub,
      zoneName: zoneResult.zoneName,
      zoneNumber: zoneResult.zoneNumber,
      positioningFee: zoneResult.positioningFee,
      requiresQuote: zoneResult.requiresQuote,
    },
    requiresQuote: zoneResult.requiresQuote,
    minimumFareApplied: false,
  };
}

function round(v: number): number {
  return Math.round(v * 100) / 100;
}

// ─── Main handler ───
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const {
      mode, // "route" | "hourly" | "airport"
      distanceKm,
      durationMin,
      pickupTime: pickupTimeStr,
      pickupAddress = "",
      destinationAddress = "",
      pickupLat,
      pickupLng,
      hourlyDuration,
      isOwnVehicle = false,
      customerId,
      // Airport mode fields
      airportBasePrice,
      airportDirection, // "to" | "from"
      isPremiumCorporate: isPremiumParam,
    } = body;

    // Validate required fields
    if (!mode || !["route", "hourly", "airport"].includes(mode)) {
      return new Response(
        JSON.stringify({ error: "mode is required (route, hourly, or airport)" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (mode === "route" && (!distanceKm || !durationMin)) {
      return new Response(
        JSON.stringify({ error: "distanceKm and durationMin are required for route mode" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (mode === "hourly" && !hourlyDuration) {
      return new Response(
        JSON.stringify({ error: "hourlyDuration is required for hourly mode" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create service-role client to read all config data
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Fetch pricing config, hubs, and zone tiers in parallel
    const [pricingRes, hubsRes, tiersRes] = await Promise.all([
      supabase.from("pricing_config").select("*").eq("is_active", true).single(),
      supabase.from("hub_locations").select("*").eq("is_active", true),
      supabase.from("zone_pricing_tiers").select("*").eq("is_active", true).order("zone_number"),
    ]);

    if (pricingRes.error && pricingRes.error.code !== "PGRST116") {
      throw new Error(`Failed to fetch pricing config: ${pricingRes.error.message}`);
    }

    const pricing = pricingRes.data;
    if (!pricing) {
      return new Response(
        JSON.stringify({ error: "No active pricing configuration found" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const hubs = hubsRes.data || [];
    const tiers = tiersRes.data || [];

    // Check if customer is a business account (skip surge/night/weekend surcharges)
    let isBusinessAccount = false;
    let isPremiumCorporate = false;
    if (customerId) {
      const [profileRes, premiumRes] = await Promise.all([
        supabase.from("profiles").select("is_business_account").eq("id", customerId).maybeSingle(),
        supabase.from("corporate_premium_status").select("is_premium").eq("user_id", customerId).maybeSingle(),
      ]);
      isBusinessAccount = profileRes.data?.is_business_account ?? false;
      isPremiumCorporate = premiumRes.data?.is_premium ?? false;
    }

    const pickupTime = pickupTimeStr ? new Date(pickupTimeStr) : new Date();

    // Calculate zone info
    const zoneResult = calculateZonePositioningFee(pickupLat, pickupLng, hubs, tiers);

    let result;
    if (mode === "airport") {
      // Airport mode: flat rate + direction multiplier + premium discount + zone positioning
      let price = Number(airportBasePrice) || 145;
      if (airportDirection === "from") price = price * 2.25;
      const isPremium = isPremiumParam ?? isPremiumCorporate;
      if (isPremium) price = price * 0.95;
      const zonePositioningFee = zoneResult.positioningFee;
      const totalPrice = round(price) + zonePositioningFee;
      const surchargesApplied: string[] = [];
      if (zoneResult.zoneName && zonePositioningFee > 0) {
        surchargesApplied.push(`${zoneResult.zoneName} (+€${zonePositioningFee.toFixed(0)})`);
      }
      result = {
        basePrice: round(price),
        distancePrice: 0,
        timePrice: 0,
        nightSurcharge: 0,
        weekendSurcharge: 0,
        airportSurcharge: 0,
        zonePositioningFee: round(zonePositioningFee),
        totalPrice: round(totalPrice),
        surchargesApplied,
        zoneInfo: {
          hubName: zoneResult.hubName,
          distanceToHub: zoneResult.distanceToHub,
          zoneName: zoneResult.zoneName,
          zoneNumber: zoneResult.zoneNumber,
          positioningFee: zoneResult.positioningFee,
          requiresQuote: zoneResult.requiresQuote,
        },
        requiresQuote: zoneResult.requiresQuote,
        minimumFareApplied: false,
      };
    } else if (mode === "hourly") {
      result = calculateHourlyPriceServer(hourlyDuration, pricing, isOwnVehicle, zoneResult);
    } else {
      result = calculateRoutePrice(
        Number(distanceKm),
        Number(durationMin),
        pricing,
        pickupTime,
        pickupAddress,
        destinationAddress,
        zoneResult,
        { isBusinessAccount, isPremiumCorporate }
      );
    }

    // Add business account info to response
    if (isBusinessAccount) {
      (result as any).isBusinessAccount = true;
      (result as any).isPremiumCorporate = isPremiumCorporate;
      (result as any).surchargesBlocked = ["surge", "nachttoeslag", "weekendtoeslag"];
    }

    // Also return the hourly_rate for display purposes (this is customer-facing, not sensitive)
    const publicTariffs = {
      hourlyRate: Number(pricing.hourly_rate) || 45,
      chauffeurOnlyRate: Number(pricing.hourly_rate) || 45,
      fullHourlyRate: 150,
    };

    return new Response(
      JSON.stringify({ ...result, publicTariffs }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Price calculation error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
