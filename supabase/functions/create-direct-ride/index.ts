import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { ensureUserExists, findAvailableDriver, getEffectiveDuration, calculateHubTravelTime, findBestVehicleAndDriver, calculateActualRouteTime } from "../_shared/booking-helpers.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface DirectRideRequest {
  pickupAddress: string;
  destinationAddress: string;
  pickupTime: string;
  pickupLat: number | null;
  pickupLng: number | null;
  dropoffLat: number | null;
  dropoffLng: number | null;
  bookingMode: string;
  hourlyDuration: number | null;
  vehicleId: string | null;
  price: number;
  estimatedDistanceKm: number | null;
  estimatedDurationMinutes: number | null;
  stops: unknown[] | null;
  customerEmail: string;
  customerPhone: string;
  walletAmountToUse: number;
  paymentMethod: "wallet" | "cash" | "invoice";
  flightNumber?: string;
  bookingDriverId?: string | null;
}

// Rate limiting: max 5 requests per hour per IP
const rateLimitMap = new Map<string, number[]>();
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const timestamps = (rateLimitMap.get(ip) || []).filter(t => now - t < RATE_LIMIT_WINDOW_MS);
  if (timestamps.length >= RATE_LIMIT_MAX) return false;
  timestamps.push(now);
  rateLimitMap.set(ip, timestamps);
  return true;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || 
                     req.headers.get("x-real-ip") || "unknown";
    
    if (!checkRateLimit(clientIp)) {
      return new Response(
        JSON.stringify({ error: "Te veel boekingen. Probeer het later opnieuw." }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    
    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: req.headers.get("Authorization") || "" } },
    });
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    const body: DirectRideRequest = await req.json();
    console.log("Creating direct ride for:", body.customerEmail, "Payment method:", body.paymentMethod);

    if (!body.pickupAddress || !body.pickupTime || !body.customerEmail) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: { user } } = await supabaseUser.auth.getUser();

    // Ensure user exists
    let customerId = user?.id || null;
    let isNewUser = false;

    if (!customerId && body.customerEmail) {
      try {
        const result = await ensureUserExists(supabaseAdmin, body.customerEmail, body.customerPhone);
        customerId = result.userId;
        isNewUser = result.isNewUser;
      } catch (userError) {
        console.error("Error ensuring user exists:", userError);
      }
    }

    // Wallet payment
    let paymentStatus = "pending_payment";
    
    if (body.paymentMethod === "wallet" && body.walletAmountToUse > 0) {
      const { data: wallet, error: walletFetchError } = await supabaseAdmin
        .from("wallet_balances")
        .select("balance")
        .eq("user_id", customerId)
        .single();

      if (walletFetchError && walletFetchError.code !== "PGRST116") {
        throw walletFetchError;
      }

      const currentBalance = wallet?.balance || 0;
      const newBalance = Math.max(0, currentBalance - body.walletAmountToUse);

      await supabaseAdmin
        .from("wallet_balances")
        .upsert({ user_id: customerId, balance: newBalance });

      await supabaseAdmin
        .from("wallet_transactions")
        .insert({
          user_id: customerId,
          type: "debit",
          amount: body.walletAmountToUse,
          description: `Ride payment: ${body.pickupAddress} → ${body.destinationAddress}`,
        });

      paymentStatus = "paid";
      console.log("Wallet deducted:", body.walletAmountToUse);
    }

    // Calculate actual route time using ORS/traffic
    let actualDistanceKm = body.estimatedDistanceKm;
    let actualDurationMin = body.estimatedDurationMinutes;

    if (body.bookingMode !== "hourly") {
      const stopCoords: { lat: number; lng: number }[] = [];
      if (Array.isArray(body.stops)) {
        for (const s of body.stops as { lat?: number; lng?: number }[]) {
          if (s.lat && s.lng) stopCoords.push({ lat: s.lat, lng: s.lng });
        }
      }
      const routeResult = await calculateActualRouteTime(
        body.pickupLat, body.pickupLng, body.dropoffLat, body.dropoffLng, body.pickupTime, stopCoords
      );
      if (routeResult) {
        actualDistanceKm = routeResult.distance_km;
        actualDurationMin = Math.max(routeResult.duration_minutes, actualDurationMin || 0);
        console.log(`Actual route: ${actualDistanceKm}km, ${actualDurationMin}min`);
      }
    }

    // Calculate effective duration for conflict check
    const effectiveDuration = getEffectiveDuration(
      actualDurationMin,
      body.bookingMode,
      body.hourlyDuration
    );

    // Calculate hub travel time (positioning)
    const travelTimeFromHub = await calculateHubTravelTime(
      supabaseAdmin, body.pickupLat, body.pickupLng
    );
    console.log("Hub travel time:", travelTimeFromHub, "min");

    // Auto-assign driver (now with conflict detection via calendar_entries)
    let assignedDriverId: string | null = null;
    let vehicleId = body.vehicleId;

    if (body.bookingDriverId) {
      // Driver explicitly booked the ride for himself (e.g. quick booking)
      assignedDriverId = body.bookingDriverId;
      console.log("Using bookingDriverId override:", assignedDriverId);
    } else if (vehicleId) {
      assignedDriverId = await findAvailableDriver(
        supabaseAdmin, vehicleId, body.pickupTime, effectiveDuration
      );
    } else {
      // No vehicle selected — auto-assign best vehicle + driver
      const best = await findBestVehicleAndDriver(
        supabaseAdmin, body.pickupTime, effectiveDuration, 1, body.pickupLat, body.pickupLng
      );
      if (best) {
        vehicleId = best.vehicleId;
        assignedDriverId = best.driverId;
        console.log(`Auto-assigned vehicle ${vehicleId} + driver ${assignedDriverId}`);
      }
    }

    const rideStatus = assignedDriverId ? "accepted" : "pending";
    
    const { data: ride, error: rideError } = await supabaseAdmin
      .from("rides")
      .insert({
        pickup_location: body.pickupAddress,
        dropoff_location: body.destinationAddress || body.pickupAddress,
        pickup_time: body.pickupTime,
        pickup_lat: body.pickupLat,
        pickup_lng: body.pickupLng,
        dropoff_lat: body.dropoffLat,
        dropoff_lng: body.dropoffLng,
        booking_mode: body.bookingMode,
        hourly_duration: body.hourlyDuration,
        vehicle_id: vehicleId,
        driver_id: assignedDriverId,
        price: body.price,
        estimated_distance_km: actualDistanceKm,
        estimated_duration_minutes: actualDurationMin,
        stops: body.stops || [],
        customer_id: customerId,
        customer_email: body.customerEmail,
        customer_phone: body.customerPhone,
        wallet_amount_used: body.walletAmountToUse || 0,
        travel_time_from_previous: travelTimeFromHub,
        payment_status: paymentStatus,
        payment_method: body.paymentMethod === "invoice" ? "invoice" : body.paymentMethod === "cash" ? "cash" : "stripe",
        status: rideStatus,
        flight_number: body.flightNumber || null,
      })
      .select()
      .single();

    if (rideError) {
      console.error("Error creating ride:", rideError);
      throw rideError;
    }

    console.log("Direct ride created:", ride.id, "Payment method:", body.paymentMethod, "isNewUser:", isNewUser);

    // Send confirmation email (non-blocking, with detailed error logging)
    try {
      const { data: emailResponse, error: emailInvokeError } = await supabaseAdmin.functions.invoke("send-customer-email", {
        body: {
          type: "booking_confirmation",
          ride_id: ride.id,
          additional_data: {
            is_new_account: isNewUser,
            access_token: ride.access_token,
          },
        },
      });

      if (emailInvokeError) {
        console.error("Email invocation error:", emailInvokeError.message, "Context:", emailInvokeError.context);
      } else {
        console.log("Email function invoked successfully:", JSON.stringify(emailResponse));
      }
    } catch (emailError) {
      console.error("Failed to invoke send-customer-email:", emailError instanceof Error ? emailError.message : emailError);
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        rideId: ride.id,
        accessToken: ride.access_token,
        isNewUser,
        message: `Rit succesvol aangemaakt met ${body.paymentMethod}` 
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error creating direct ride:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
