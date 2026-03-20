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

function isPeakHour(pickupTime: Date): boolean {
  const hour = pickupTime.getHours();
  const day = pickupTime.getDay();
  if (day >= 1 && day <= 5) {
    return (hour >= 7 && hour < 9) || (hour >= 17 && hour < 19);
  }
  return false;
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

// ─── ETA discount on positioning fee ───
function applyEtaDiscount(
  zonePositioningFee: number,
  distanceToHub: number,
  driverEtaMinutes: number | undefined,
  pricing: any
): { fee: number; discountAmount: number; applied: boolean } {
  if (!pricing.eta_discount_enabled || driverEtaMinutes === undefined || zonePositioningFee <= 0) {
    return { fee: zonePositioningFee, discountAmount: 0, applied: false };
  }
  const expectedPositioningTime = (distanceToHub || 0) * 1.5; // 1.5 min per km
  if (driverEtaMinutes >= expectedPositioningTime || expectedPositioningTime <= 0) {
    return { fee: zonePositioningFee, discountAmount: 0, applied: false };
  }
  const maxPercent = Number(pricing.eta_discount_max_percent) || 50;
  const discountPercent = ((expectedPositioningTime - driverEtaMinutes) / expectedPositioningTime) * maxPercent;
  const discountAmount = zonePositioningFee * (discountPercent / 100);
  return { fee: zonePositioningFee - discountAmount, discountAmount, applied: true };
}

// ─── Waiting time calculation ───
function calculateWaitingCost(
  actualWaitingMinutes: number,
  freeMinutes: number,
  pricePerMinute: number
): { billableMinutes: number; cost: number } {
  // Per begonnen kwartier: round up to next 15-minute block
  const overFree = Math.max(0, actualWaitingMinutes - freeMinutes);
  if (overFree === 0) return { billableMinutes: 0, cost: 0 };
  const billableQuarters = Math.ceil(overFree / 15);
  const billableMinutes = billableQuarters * 15;
  const cost = billableMinutes * pricePerMinute;
  return { billableMinutes, cost };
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
  options: {
    isBusinessAccount?: boolean;
    driverEtaMinutes?: number;
    actualWaitingMinutes?: number;
  } = {}
) {
  const basePrice = Number(pricing.base_price) || 5;
  const pricePerKm = Number(pricing.price_per_km) || 2.5;
  const pricePerMinute = Number(pricing.price_per_minute) || 0.5;
  const nightSurchargePercent = Number(pricing.night_surcharge_percent) || 25;
  const weekendSurchargePercent = Number(pricing.weekend_surcharge_percent) || 15;

  const distancePrice = distanceKm * pricePerKm;
  const timePrice = durationMin * pricePerMinute;
  
  // Zone positioning with optional ETA discount
  const etaResult = applyEtaDiscount(
    zoneResult.positioningFee,
    zoneResult.distanceToHub,
    options.driverEtaMinutes,
    pricing
  );
  const zonePositioningFee = etaResult.fee;

  let subtotal = basePrice + distancePrice + timePrice + zonePositioningFee;
  const surchargesApplied: string[] = [];

  if (etaResult.applied) {
    surchargesApplied.push(`ETA korting (-€${etaResult.discountAmount.toFixed(2)})`);
  }
  if (zoneResult.zoneName && zonePositioningFee > 0) {
    surchargesApplied.push(`${zoneResult.zoneName} (+€${zonePositioningFee.toFixed(0)})`);
  }

  // Directional airport surcharge
  let airportSurcharge = 0;
  let airportDirection: string | null = null;
  const pickupIsAirport = isAirportLocation(pickupAddress);
  const destIsAirport = isAirportLocation(destinationAddress);
  const airportSurchargeTo = Number(pricing.airport_surcharge_to) || Number(pricing.airport_surcharge) || 0;
  const airportSurchargeFrom = Number(pricing.airport_surcharge_from) || (Number(pricing.airport_surcharge) || 0) * 0.5;

  if (pickupIsAirport && destIsAirport) {
    airportDirection = 'within';
    airportSurcharge = airportSurchargeFrom;
    if (airportSurcharge > 0) surchargesApplied.push(`Luchthaven intern (+€${airportSurcharge.toFixed(2)})`);
  } else if (pickupIsAirport) {
    airportDirection = 'from';
    airportSurcharge = airportSurchargeFrom;
    if (airportSurcharge > 0) surchargesApplied.push(`Vanaf luchthaven (+€${airportSurcharge.toFixed(2)})`);
  } else if (destIsAirport) {
    airportDirection = 'to';
    airportSurcharge = airportSurchargeTo;
    if (airportSurcharge > 0) surchargesApplied.push(`Naar luchthaven (+€${airportSurcharge.toFixed(2)})`);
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

  let peakHourSurcharge = 0;
  const peakFactor = Number(pricing.peak_hour_factor) || 1;
  if (isPeakHour(pickupTime) && peakFactor > 1 && !options.isBusinessAccount) {
    peakHourSurcharge = subtotal * (peakFactor - 1);
    surchargesApplied.push(`Spitsuur (×${peakFactor.toFixed(2)})`);
  }

  // Waiting time
  const isAirportRide = pickupIsAirport || destIsAirport;
  const freeWaiting = isAirportRide
    ? (Number(pricing.airport_free_waiting_minutes) ?? 30)
    : (Number(pricing.free_waiting_minutes) ?? 15);
  const waitingPricePerMin = Number(pricing.waiting_price_per_minute) || 0.75;
  const waiting = calculateWaitingCost(
    options.actualWaitingMinutes || 0,
    freeWaiting,
    waitingPricePerMin
  );
  if (waiting.cost > 0) {
    surchargesApplied.push(`Wachttijd ${waiting.billableMinutes}min (+€${waiting.cost.toFixed(2)})`);
  }

  let totalPrice = subtotal + nightSurcharge + weekendSurcharge + airportSurcharge + peakHourSurcharge + waiting.cost;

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
    peakHourSurcharge: round(peakHourSurcharge),
    zonePositioningFee: round(zonePositioningFee),
    etaDiscountApplied: etaResult.applied,
    etaDiscountAmount: round(etaResult.discountAmount),
    waitingCost: round(waiting.cost),
    waitingBillableMinutes: waiting.billableMinutes,
    freeWaitingMinutes: freeWaiting,
    airportDirection,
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
// Uses business_bookings_config for block pricing when available
function calculateHourlyPriceServer(
  hours: number,
  pricing: any,
  isOwnVehicle: boolean,
  zoneResult: ZoneResult,
  hourlyBlocks: any[],
  options: {
    driverEtaMinutes?: number;
    pickupTime?: Date;
    isBusinessAccount?: boolean;
  } = {}
) {
  const chauffeurOnlyRate = Number(pricing.hourly_rate) || 45;
  const surchargesApplied: string[] = [];
  let baseTotal: number;
  let extraHourRate: number | null = null;
  let blockUsed: string | null = null;

  if (!isOwnVehicle && hourlyBlocks.length > 0) {
    // Find matching block from business_bookings_config
    const sortedBlocks = [...hourlyBlocks]
      .filter(b => b.type === 'hourly' && b.is_active)
      .sort((a, b) => (a.max_hours || 0) - (b.max_hours || 0));
    
    // Find best matching block (smallest block that fits)
    let matched = sortedBlocks.find(b => b.max_hours && b.max_hours >= hours);
    if (!matched && sortedBlocks.length > 0) {
      // Use largest block + extra hours
      matched = sortedBlocks[sortedBlocks.length - 1];
    }
    
    if (matched) {
      const blockHours = matched.max_hours || hours;
      baseTotal = Number(matched.price);
      extraHourRate = Number(matched.extra_hour_rate) || 85;
      blockUsed = matched.name;
      
      if (hours > blockHours) {
        const extraHours = hours - blockHours;
        baseTotal += extraHours * extraHourRate;
        surchargesApplied.push(`Blok ${blockUsed} (€${Number(matched.price).toFixed(0)}) + ${extraHours}u extra (€${(extraHours * extraHourRate).toFixed(0)})`);
      } else {
        surchargesApplied.push(`Blok ${blockUsed} (${blockHours}u)`);
      }
    } else {
      // Fallback to simple rate
      const FULL_HOURLY_RATE = 150;
      baseTotal = hours * FULL_HOURLY_RATE;
    }
  } else {
    // Own vehicle = chauffeur only rate
    baseTotal = hours * chauffeurOnlyRate;
    surchargesApplied.push(`Chauffeur only (${hours}u × €${chauffeurOnlyRate})`);
  }

  // Zone positioning with optional ETA discount
  const etaResult = applyEtaDiscount(
    zoneResult.positioningFee,
    zoneResult.distanceToHub,
    options.driverEtaMinutes,
    pricing
  );
  const zonePositioningFee = etaResult.fee;

  if (etaResult.applied) {
    surchargesApplied.push(`ETA korting (-€${etaResult.discountAmount.toFixed(2)})`);
  }
  if (zoneResult.zoneName && zonePositioningFee > 0) {
    surchargesApplied.push(`${zoneResult.zoneName} (+€${zonePositioningFee.toFixed(0)})`);
  }

  let totalPrice = baseTotal + zonePositioningFee;

  // Night/weekend surcharges for non-business
  let nightSurcharge = 0;
  let weekendSurcharge = 0;
  if (options.pickupTime && !options.isBusinessAccount) {
    const nightPercent = Number(pricing.night_surcharge_percent) || 0;
    const weekendPercent = Number(pricing.weekend_surcharge_percent) || 0;
    if (isNightTime(options.pickupTime) && nightPercent > 0) {
      nightSurcharge = baseTotal * (nightPercent / 100);
      surchargesApplied.push(`Nachttoeslag (+${nightPercent}%)`);
      totalPrice += nightSurcharge;
    }
    if (isWeekend(options.pickupTime) && weekendPercent > 0) {
      weekendSurcharge = baseTotal * (weekendPercent / 100);
      surchargesApplied.push(`Weekendtoeslag (+${weekendPercent}%)`);
      totalPrice += weekendSurcharge;
    }
  }

  return {
    basePrice: round(baseTotal),
    distancePrice: 0,
    timePrice: 0,
    nightSurcharge: round(nightSurcharge),
    weekendSurcharge: round(weekendSurcharge),
    airportSurcharge: 0,
    peakHourSurcharge: 0,
    zonePositioningFee: round(zonePositioningFee),
    etaDiscountApplied: etaResult.applied,
    etaDiscountAmount: round(etaResult.discountAmount),
    waitingCost: 0,
    waitingBillableMinutes: 0,
    freeWaitingMinutes: 0,
    airportDirection: null,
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
    hourlyBlockUsed: blockUsed,
    extraHourRate,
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
      // Optional: driver ETA for positioning discount
      driverEtaMinutes,
      // Optional: actual waiting time for completed ride recalculation
      actualWaitingMinutes,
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

    // Fetch pricing config, hubs, zone tiers, and hourly blocks in parallel
    const [pricingRes, hubsRes, tiersRes, hourlyBlocksRes] = await Promise.all([
      supabase.from("pricing_config").select("*").eq("is_active", true).single(),
      supabase.from("hub_locations").select("*").eq("is_active", true),
      supabase.from("zone_pricing_tiers").select("*").eq("is_active", true).order("zone_number"),
      supabase.from("business_bookings_config").select("*").eq("type", "hourly").eq("is_active", true).order("price"),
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
    const hourlyBlocks = hourlyBlocksRes.data || [];

    // Check if customer is a business account
    let isBusinessAccount = false;
    if (customerId) {
      const profileRes = await supabase.from("profiles").select("is_business_account").eq("id", customerId).maybeSingle();
      isBusinessAccount = profileRes.data?.is_business_account ?? false;
    }

    const pickupTime = pickupTimeStr ? new Date(pickupTimeStr) : new Date();

    // Calculate zone info
    const zoneResult = calculateZonePositioningFee(pickupLat, pickupLng, hubs, tiers);

    let result;
    if (mode === "airport") {
      // Airport mode: flat rate with directional surcharge + zone positioning
      let price = Number(airportBasePrice) || 145;
      
      // Apply directional multiplier: 2.25x for pickup FROM airport
      if (airportDirection === "from") {
        price = price * 2.25;
      }

      // Apply directional airport surcharge from config
      const surchargeTo = Number(pricing.airport_surcharge_to) || Number(pricing.airport_surcharge) || 0;
      const surchargeFrom = Number(pricing.airport_surcharge_from) || 0;
      const dirSurcharge = airportDirection === "from" ? surchargeFrom : surchargeTo;
      
      // ETA discount on positioning
      const etaResult = applyEtaDiscount(
        zoneResult.positioningFee,
        zoneResult.distanceToHub,
        driverEtaMinutes,
        pricing
      );
      const zonePositioningFee = etaResult.fee;
      const totalPrice = round(price + dirSurcharge + zonePositioningFee);
      const surchargesApplied: string[] = [];
      
      if (airportDirection === "from") {
        surchargesApplied.push("Ophalen luchthaven (×2,25)");
      }
      if (dirSurcharge > 0) {
        surchargesApplied.push(`Luchthaven toeslag (+€${dirSurcharge.toFixed(2)})`);
      }
      if (etaResult.applied) {
        surchargesApplied.push(`ETA korting (-€${etaResult.discountAmount.toFixed(2)})`);
      }
      if (zoneResult.zoneName && zonePositioningFee > 0) {
        surchargesApplied.push(`${zoneResult.zoneName} (+€${zonePositioningFee.toFixed(0)})`);
      }

      // Waiting time for airport (uses airport_free_waiting_minutes)
      const airportFreeWaiting = Number(pricing.airport_free_waiting_minutes) ?? 30;
      const waitingPricePerMin = Number(pricing.waiting_price_per_minute) || 0.75;
      const waiting = calculateWaitingCost(actualWaitingMinutes || 0, airportFreeWaiting, waitingPricePerMin);
      if (waiting.cost > 0) {
        surchargesApplied.push(`Wachttijd ${waiting.billableMinutes}min (+€${waiting.cost.toFixed(2)})`);
      }

      result = {
        basePrice: round(price),
        distancePrice: 0,
        timePrice: 0,
        nightSurcharge: 0,
        weekendSurcharge: 0,
        airportSurcharge: round(dirSurcharge),
        peakHourSurcharge: 0,
        zonePositioningFee: round(zonePositioningFee),
        etaDiscountApplied: etaResult.applied,
        etaDiscountAmount: round(etaResult.discountAmount),
        waitingCost: round(waiting.cost),
        waitingBillableMinutes: waiting.billableMinutes,
        freeWaitingMinutes: airportFreeWaiting,
        airportDirection: airportDirection || "to",
        totalPrice: round(totalPrice + waiting.cost),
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
      result = calculateHourlyPriceServer(
        hourlyDuration,
        pricing,
        isOwnVehicle,
        zoneResult,
        hourlyBlocks,
        { driverEtaMinutes, pickupTime, isBusinessAccount }
      );
    } else {
      result = calculateRoutePrice(
        Number(distanceKm),
        Number(durationMin),
        pricing,
        pickupTime,
        pickupAddress,
        destinationAddress,
        zoneResult,
        { isBusinessAccount, driverEtaMinutes, actualWaitingMinutes }
      );
    }

    // Add business account info to response
    if (isBusinessAccount) {
      (result as any).isBusinessAccount = true;
      (result as any).surchargesBlocked = ["surge", "nachttoeslag", "weekendtoeslag"];
    }

    // ─── Customer discount ───
    let discountApplied = false;
    let discountAmount = 0;
    let discountReason: string | null = null;
    let discountType: string | null = null;
    let discountValue: number | null = null;

    if (customerId) {
      const now = new Date().toISOString();
      const { data: discounts } = await supabase
        .from("customer_discounts")
        .select("*")
        .eq("customer_id", customerId)
        .eq("is_active", true)
        .lte("valid_from", now)
        .order("discount_value", { ascending: false });

      if (discounts && discounts.length > 0) {
        // Find first valid discount (not expired, not maxed out)
        const validDiscount = discounts.find((d: any) => {
          if (d.valid_until && new Date(d.valid_until) < new Date()) return false;
          if (d.max_uses !== null && d.times_used >= d.max_uses) return false;
          return true;
        });

        if (validDiscount) {
          if (validDiscount.discount_type === "percentage") {
            discountAmount = round(result.totalPrice * (Number(validDiscount.discount_value) / 100));
          } else {
            discountAmount = round(Math.min(Number(validDiscount.discount_value), result.totalPrice));
          }
          result.totalPrice = round(result.totalPrice - discountAmount);
          discountApplied = true;
          discountReason = validDiscount.reason;
          discountType = validDiscount.discount_type;
          discountValue = Number(validDiscount.discount_value);
          result.surchargesApplied.push(
            validDiscount.discount_type === "percentage"
              ? `Korting -${validDiscount.discount_value}%`
              : `Korting -€${discountAmount.toFixed(2)}`
          );

          // Increment times_used (fire and forget)
          supabase
            .from("customer_discounts")
            .update({ times_used: (validDiscount.times_used || 0) + 1 })
            .eq("id", validDiscount.id)
            .then(() => {});
        }
      }
    }

    // Return public tariffs for display
    const publicTariffs = {
      hourlyRate: Number(pricing.hourly_rate) || 45,
      chauffeurOnlyRate: Number(pricing.hourly_rate) || 45,
      fullHourlyRate: 150,
    };

    // Apply 6% VAT
    const VAT_RATE = 0.06;
    const totalPriceExclVat = result.totalPrice;
    const vatAmount = round(totalPriceExclVat * VAT_RATE);
    const totalPriceInclVat = round(totalPriceExclVat + vatAmount);
    result.totalPrice = totalPriceInclVat;

    return new Response(
      JSON.stringify({
        ...result,
        publicTariffs,
        vatRate: 6,
        vatAmount,
        totalPriceExclVat,
        discountApplied,
        discountAmount,
        discountReason,
        discountType,
        discountValue,
      }),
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
