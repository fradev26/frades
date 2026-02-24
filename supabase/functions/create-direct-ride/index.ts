import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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
}

// Generate a random password for auto-created accounts
const generateRandomPassword = (): string => {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnupqrstuvwxyz0123456789!@#$%^&*";
  let password = "";
  for (let i = 0; i < 16; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
};

// Check if user exists and create if not, returns user_id
const ensureUserExists = async (
  // deno-lint-ignore no-explicit-any
  supabaseAdmin: any,
  email: string,
  phone: string | null
): Promise<{ userId: string; isNewUser: boolean }> => {
  // Check if user exists
  const { data: existingUsers, error: listError } = await supabaseAdmin.auth.admin.listUsers();
  
  if (listError) {
    console.error("Error listing users:", listError);
    throw listError;
  }

  // deno-lint-ignore no-explicit-any
  const existingUser = existingUsers?.users?.find(
    (u: any) => u.email?.toLowerCase() === email.toLowerCase()
  );

  if (existingUser) {
    console.log("User already exists:", existingUser.id);
    return { userId: existingUser.id, isNewUser: false };
  }

  // Create new user with random password
  const randomPassword = generateRandomPassword();
  
  const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password: randomPassword,
    email_confirm: true, // Auto-confirm email
    user_metadata: {
      phone: phone,
    },
  });

  if (createError) {
    console.error("Error creating user:", createError);
    throw createError;
  }

  console.log("New user created:", newUser.user.id);

  // Send password reset email so user can set their own password
  const { error: resetError } = await supabaseAdmin.auth.admin.generateLink({
    type: "recovery",
    email,
  });

  if (resetError) {
    console.error("Error generating password reset link:", resetError);
    // Don't throw - user was created, they can request reset later
  }

  return { userId: newUser.user.id, isNewUser: true };
};

// Find an available driver for the given vehicle and time
const findAvailableDriver = async (
  // deno-lint-ignore no-explicit-any
  supabase: any,
  vehicleId: string,
  pickupTime: string
): Promise<string | null> => {
  const pickupDate = new Date(pickupTime);
  const dayOfWeek = pickupDate.getDay();
  const timeStr = pickupDate.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false }); // HH:MM in local time
  // Format date as YYYY-MM-DD using local date components (not UTC)
  const year = pickupDate.getFullYear();
  const month = String(pickupDate.getMonth() + 1).padStart(2, "0");
  const day = String(pickupDate.getDate()).padStart(2, "0");
  const dateStr = `${year}-${month}-${day}`;

  // Get drivers assigned to this vehicle
  const { data: drivers, error: driversError } = await supabase
    .from("drivers")
    .select("id")
    .eq("vehicle_id", vehicleId);

  if (driversError || !drivers || drivers.length === 0) {
    console.log("No drivers found for vehicle:", vehicleId);
    return null;
  }

  const driverIds = drivers.map((d: { id: string }) => d.id);

  // Get recurring availability for this day
  const { data: recurring, error: recurringError } = await supabase
    .from("driver_availability")
    .select("driver_id, start_time, end_time")
    .in("driver_id", driverIds)
    .eq("day_of_week", dayOfWeek)
    .eq("is_recurring", true)
    .eq("is_available", true);

  if (recurringError) {
    console.error("Error fetching recurring availability:", recurringError);
  }

  // Get exceptions for this specific date
  const { data: exceptions, error: exceptionsError } = await supabase
    .from("driver_availability")
    .select("driver_id, start_time, end_time, is_available")
    .in("driver_id", driverIds)
    .eq("specific_date", dateStr)
    .eq("is_recurring", false);

  if (exceptionsError) {
    console.error("Error fetching availability exceptions:", exceptionsError);
  }

  // Helper to check if time is within slot
  const isTimeInSlot = (time: string, start: string, end: string): boolean => {
    const timeMinutes = parseInt(time.split(":")[0]) * 60 + parseInt(time.split(":")[1]);
    const startMinutes = parseInt(start.split(":")[0]) * 60 + parseInt(start.split(":")[1]);
    let endMinutes = parseInt(end.split(":")[0]) * 60 + parseInt(end.split(":")[1]);
    if (end.startsWith("24:")) endMinutes = 24 * 60;
    return timeMinutes >= startMinutes && timeMinutes < endMinutes;
  };

  // Build set of available drivers
  const availableDriverIds = new Set<string>();

  (recurring || []).forEach((slot: { driver_id: string; start_time: string; end_time: string }) => {
    if (isTimeInSlot(timeStr, slot.start_time, slot.end_time)) {
      availableDriverIds.add(slot.driver_id);
    }
  });

  // Apply exceptions
  (exceptions || []).forEach((exc: { driver_id: string; start_time: string; end_time: string; is_available: boolean }) => {
    if (isTimeInSlot(timeStr, exc.start_time, exc.end_time)) {
      if (exc.is_available) {
        availableDriverIds.add(exc.driver_id);
      } else {
        availableDriverIds.delete(exc.driver_id);
      }
    }
  });

  // Return first available driver
  const availableDriver = driverIds.find((id: string) => availableDriverIds.has(id));
  console.log("Available driver found:", availableDriver || "none");
  return availableDriver || null;
};

// Rate limiting: max 5 requests per hour per IP
const rateLimitMap = new Map<string, number[]>();
const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour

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
    
    // Create client with user's auth token for user context
    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: { Authorization: req.headers.get("Authorization") || "" },
      },
    });

    // Create admin client for database operations
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    const body: DirectRideRequest = await req.json();
    console.log("Creating direct ride for:", body.customerEmail, "Payment method:", body.paymentMethod);

    // Validate required fields
    if (!body.pickupAddress || !body.pickupTime || !body.customerEmail) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get the authenticated user (optional - guests can also book)
    const { data: { user } } = await supabaseUser.auth.getUser();

    // Ensure user exists (create if guest)
    let customerId = user?.id || null;
    let isNewUser = false;

    if (!customerId && body.customerEmail) {
      try {
        const result = await ensureUserExists(supabaseAdmin, body.customerEmail, body.customerPhone);
        customerId = result.userId;
        isNewUser = result.isNewUser;
      } catch (userError) {
        console.error("Error ensuring user exists:", userError);
        // Continue without user - ride can still be created
      }
    }

    // For wallet payment: deduct from wallet
    let paymentStatus = "pending_payment";
    
    if (body.paymentMethod === "wallet" && body.walletAmountToUse > 0) {
      // Deduct from wallet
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

      // Update wallet balance
      await supabaseAdmin
        .from("wallet_balances")
        .upsert({
          user_id: customerId,
          balance: newBalance,
        });

      // Create wallet transaction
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

    // Auto-assign driver if vehicle is selected
    let assignedDriverId: string | null = null;
    if (body.vehicleId) {
      assignedDriverId = await findAvailableDriver(supabaseAdmin, body.vehicleId, body.pickupTime);
    }

    // Create the ride directly in the database
    // Status is "accepted" if a driver is assigned, otherwise "pending"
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
        vehicle_id: body.vehicleId,
        driver_id: assignedDriverId,
        price: body.price,
        estimated_distance_km: body.estimatedDistanceKm,
        estimated_duration_minutes: body.estimatedDurationMinutes,
        stops: body.stops || [],
        customer_id: customerId,
        customer_email: body.customerEmail,
        customer_phone: body.customerPhone,
        wallet_amount_used: body.walletAmountToUse || 0,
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

    // Send confirmation email with manage link (and account activation if new user)
    try {
      await supabaseAdmin.functions.invoke("send-customer-email", {
        body: {
          type: "booking_confirmation",
          ride_id: ride.id,
          additional_data: {
            is_new_account: isNewUser,
            access_token: ride.access_token,
          },
        },
      });
    } catch (emailError) {
      console.error("Failed to send confirmation email:", emailError);
      // Don't fail the request if email fails
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        rideId: ride.id,
        accessToken: ride.access_token,
        isNewUser,
        message: `Rit succesvol aangemaakt met ${body.paymentMethod}` 
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );
  } catch (error: unknown) {
    console.error("Error creating direct ride:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );
  }
});
