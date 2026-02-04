import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

interface DemoRideRequest {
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
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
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

    // Check if demo mode is enabled
    const { data: demoSetting, error: settingError } = await supabaseAdmin
      .from("system_settings")
      .select("value")
      .eq("key", "demo_mode_payments")
      .single();

    if (settingError || demoSetting?.value !== true) {
      console.error("Demo mode is not enabled");
      return new Response(
        JSON.stringify({ error: "Demo mode is not enabled" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get the authenticated user (optional - guests can also book)
    const { data: { user } } = await supabaseUser.auth.getUser();

    const body: DemoRideRequest = await req.json();
    console.log("Creating demo ride for:", body.customerEmail);

    // Validate required fields
    if (!body.pickupAddress || !body.pickupTime || !body.customerEmail) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create the ride directly in the database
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
        price: body.price,
        estimated_distance_km: body.estimatedDistanceKm,
        estimated_duration_minutes: body.estimatedDurationMinutes,
        stops: body.stops || [],
        customer_id: user?.id || null,
        customer_email: body.customerEmail,
        customer_phone: body.customerPhone,
        wallet_amount_used: body.walletAmountToUse || 0,
        payment_status: "demo",
        payment_method: "stripe", // Use existing enum value, status indicates demo
        status: "pending",
      })
      .select()
      .single();

    if (rideError) {
      console.error("Error creating ride:", rideError);
      throw rideError;
    }

    console.log("Demo ride created:", ride.id);

    // Try to send confirmation email (non-blocking)
    try {
      await supabaseAdmin.functions.invoke("send-customer-email", {
        body: {
          type: "booking_confirmation",
          ride_id: ride.id,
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
        message: "Demo rit succesvol aangemaakt" 
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );
  } catch (error: unknown) {
    console.error("Error creating demo ride:", error);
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
