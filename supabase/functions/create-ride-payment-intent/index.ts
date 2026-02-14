import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";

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

// Generate a random password for auto-created accounts
const generateRandomPassword = (): string => {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
  let password = "";
  for (let i = 0; i < 16; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
};

// Check if user exists and create if not
const ensureUserExists = async (
  // deno-lint-ignore no-explicit-any
  supabase: any,
  email: string,
  phone: string | null
): Promise<{ userId: string; isNewUser: boolean }> => {
  const { data: existingUsers, error: listError } = await supabase.auth.admin.listUsers();
  if (listError) throw listError;

  // deno-lint-ignore no-explicit-any
  const existingUser = existingUsers?.users?.find(
    (u: any) => u.email?.toLowerCase() === email.toLowerCase()
  );

  if (existingUser) {
    return { userId: existingUser.id, isNewUser: false };
  }

  const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
    email,
    password: generateRandomPassword(),
    email_confirm: true,
    user_metadata: { phone },
  });

  if (createError) throw createError;

  // Send password reset so user can set own password
  await supabase.auth.admin.generateLink({ type: "recovery", email }).catch(() => {});

  return { userId: newUser.user.id, isNewUser: true };
};

// Find available driver for vehicle at given time
const findAvailableDriver = async (
  // deno-lint-ignore no-explicit-any
  supabaseClient: any,
  vehicleId: string,
  pickupTime: string
): Promise<string | null> => {
  const pickupDate = new Date(pickupTime);
  const dayOfWeek = pickupDate.getDay();
  const timeStr = pickupDate.toTimeString().substring(0, 5);
  const dateStr = pickupDate.toISOString().split("T")[0];

  const { data: drivers } = await supabaseClient
    .from("drivers")
    .select("id")
    .eq("vehicle_id", vehicleId);

  if (!drivers || drivers.length === 0) return null;

  const driverIds = drivers.map((d: { id: string }) => d.id);

  const { data: recurring } = await supabaseClient
    .from("driver_availability")
    .select("driver_id, start_time, end_time")
    .in("driver_id", driverIds)
    .eq("day_of_week", dayOfWeek)
    .eq("is_recurring", true)
    .eq("is_available", true);

  const { data: exceptions } = await supabaseClient
    .from("driver_availability")
    .select("driver_id, start_time, end_time, is_available")
    .in("driver_id", driverIds)
    .eq("specific_date", dateStr)
    .eq("is_recurring", false);

  const isTimeInSlot = (time: string, start: string, end: string): boolean => {
    const t = parseInt(time.split(":")[0]) * 60 + parseInt(time.split(":")[1]);
    const s = parseInt(start.split(":")[0]) * 60 + parseInt(start.split(":")[1]);
    let e = parseInt(end.split(":")[0]) * 60 + parseInt(end.split(":")[1]);
    if (end.startsWith("24:")) e = 24 * 60;
    return t >= s && t < e;
  };

  const available = new Set<string>();
  (recurring || []).forEach((slot: { driver_id: string; start_time: string; end_time: string }) => {
    if (isTimeInSlot(timeStr, slot.start_time, slot.end_time)) available.add(slot.driver_id);
  });
  (exceptions || []).forEach((exc: { driver_id: string; start_time: string; end_time: string; is_available: boolean }) => {
    if (isTimeInSlot(timeStr, exc.start_time, exc.end_time)) {
      if (exc.is_available) available.add(exc.driver_id);
      else available.delete(exc.driver_id);
    }
  });

  return driverIds.find((id: string) => available.has(id)) || null;
};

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

    // Auth client (user context)
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: req.headers.get("Authorization") || "" } },
    });

    // Admin client
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Get authenticated user (optional - guests can also book)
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

    // Auto-assign driver
    let assignedDriverId: string | null = null;
    if (body.vehicleId) {
      assignedDriverId = await findAvailableDriver(supabaseAdmin, body.vehicleId, body.pickupTime);
    }

    const rideStatus = assignedDriverId ? "accepted" : "pending";

    // Create ride in DB with pending_payment status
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
      vehicle_id: body.vehicleId,
      driver_id: assignedDriverId,
      price: body.price,
      estimated_distance_km: body.estimatedDistanceKm,
      estimated_duration_minutes: body.estimatedDurationMinutes,
      stops: body.stops || [],
      flight_number: body.flightNumber,
      payment_method: "stripe" as const,
      wallet_amount_used: walletAmount,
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
    const paymentIntentParams: Stripe.PaymentIntentCreateParams = {
      amount: Math.round(stripeAmount * 100),
      currency: "eur",
      customer: stripeCustomerId,
      metadata: {
        type: "ride_payment",
        ride_id: ride.id,
        user_id: customerId || "",
        wallet_amount_used: walletAmount.toString(),
      },
      automatic_payment_methods: { enabled: true },
    };

    if (body.paymentMethodId) {
      paymentIntentParams.payment_method = body.paymentMethodId;
    }

    const paymentIntent = await stripe.paymentIntents.create(paymentIntentParams);

    // Store payment intent ID on ride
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
