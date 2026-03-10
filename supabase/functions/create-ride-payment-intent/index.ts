import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";
import { ensureUserExists, findAvailableDriver, getEffectiveDuration, calculateHubTravelTime, findBestVehicleAndDriver, calculateActualRouteTime } from "../_shared/booking-helpers.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface RidePaymentIntentRequest {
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
  flightNumber: string | null;
  paymentMethodId: string | null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("Stripe secret key not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: req.headers.get("Authorization") || "" } },
    });
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    const { data: { user } } = await supabase.auth.getUser();
    const body: RidePaymentIntentRequest = await req.json();
    console.log("Creating ride payment intent for:", body.customerEmail);

    const stripe = new Stripe(stripeKey, {
      apiVersion: "2023-10-16",
      httpClient: Stripe.createFetchHttpClient(),
    });

    // Calculate Stripe amount
    const walletAmount = body.walletAmountToUse || 0;
    const stripeAmount = Math.max(0, body.price - walletAmount);

    if (stripeAmount <= 0) {
      return new Response(
        JSON.stringify({ error: "Use create-direct-ride for wallet-only payments" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Ensure user exists
    let customerId = user?.id || null;
    let isNewUser = false;

    if (!customerId && body.customerEmail) {
      try {
        const result = await ensureUserExists(supabaseAdmin, body.customerEmail, body.customerPhone || null);
        customerId = result.userId;
        isNewUser = result.isNewUser;
      } catch (err) {
        console.error("Error ensuring user exists:", err);
      }
    }

    // Calculate effective duration for conflict check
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

    if (vehicleId) {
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

    // Create ride in DB
    const rideData = {
      customer_id: customerId,
      customer_email: body.customerEmail,
      customer_phone: body.customerPhone || null,
      pickup_location: body.pickupAddress,
      dropoff_location: body.destinationAddress || body.pickupAddress,
      pickup_time: body.pickupTime,
      pickup_lat: body.pickupLat,
      pickup_lng: body.pickupLng,
      dropoff_lat: body.dropoffLat,
      dropoff_lng: body.dropoffLng,
      booking_mode: body.bookingMode || "route",
      hourly_duration: body.hourlyDuration,
      vehicle_id: vehicleId,
      driver_id: assignedDriverId,
      price: body.price,
      estimated_distance_km: actualDistanceKm,
      estimated_duration_minutes: actualDurationMin,
      stops: body.stops || [],
      flight_number: body.flightNumber,
      payment_method: "stripe" as const,
      wallet_amount_used: walletAmount,
      travel_time_from_previous: travelTimeFromHub,
      status: rideStatus as "pending" | "accepted",
      payment_status: "pending_payment",
    };

    const { data: ride, error: rideError } = await supabaseAdmin
      .from("rides")
      .insert([rideData])
      .select()
      .single();

    if (rideError) {
      console.error("Error creating ride:", rideError);
      throw new Error("Could not create ride");
    }

    console.log("Ride created:", ride.id, "status:", rideStatus);

    // Get or create Stripe customer
    let stripeCustomerId: string | undefined;
    const customerEmail = body.customerEmail;

    if (customerId) {
      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("stripe_customer_id, full_name")
        .eq("id", customerId)
        .single();

      stripeCustomerId = profile?.stripe_customer_id || undefined;

      if (!stripeCustomerId) {
        const customer = await stripe.customers.create({
          email: customerEmail,
          name: profile?.full_name || undefined,
          metadata: { supabase_user_id: customerId },
        });
        stripeCustomerId = customer.id;
        await supabaseAdmin
          .from("profiles")
          .update({ stripe_customer_id: stripeCustomerId })
          .eq("id", customerId);
      }
    }

    // Create PaymentIntent
    // BTW is already included in the price (6%). We handle tax ourselves
    // to prevent double taxation — do NOT enable automatic_tax on Stripe.
    const VAT_RATE = 0.06;
    const stripeAmountExclVat = Math.round((stripeAmount / (1 + VAT_RATE)) * 100) / 100;
    const stripeVatAmount = Math.round((stripeAmount - stripeAmountExclVat) * 100) / 100;

    const paymentIntentParams: Stripe.PaymentIntentCreateParams = {
      amount: Math.round(stripeAmount * 100),
      currency: "eur",
      customer: stripeCustomerId,
      metadata: {
        type: "ride_payment",
        ride_id: ride.id,
        user_id: customerId || "",
        wallet_amount_used: walletAmount.toString(),
        tax_amount_cents: Math.round(stripeVatAmount * 100).toString(),
        tax_rate_percent: "6",
        tax_type: "vat",
        amount_excl_tax_cents: Math.round(stripeAmountExclVat * 100).toString(),
      },
      automatic_payment_methods: { enabled: true },
    };

    if (body.paymentMethodId) {
      paymentIntentParams.payment_method = body.paymentMethodId;
    }

    const paymentIntent = await stripe.paymentIntents.create(paymentIntentParams);

    await supabaseAdmin
      .from("rides")
      .update({ stripe_payment_intent_id: paymentIntent.id })
      .eq("id", ride.id);

    console.log(`PaymentIntent ${paymentIntent.id} created for ride ${ride.id}, amount: €${stripeAmount}`);

    return new Response(
      JSON.stringify({
        client_secret: paymentIntent.client_secret,
        payment_intent_id: paymentIntent.id,
        ride_id: ride.id,
        amount: stripeAmount,
        wallet_amount_used: walletAmount,
        is_new_user: isNewUser,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: unknown) {
    console.error("Error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
