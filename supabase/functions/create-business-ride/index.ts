import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Verify user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Niet ingelogd");

    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!);
    const { data: { user }, error: authError } = await anonClient.auth.getUser(
      authHeader.replace("Bearer ", "")
    );
    if (authError || !user) throw new Error("Ongeldige sessie");

    // Verify business account
    const { data: profile } = await supabase
      .from("profiles")
      .select("is_business_account, full_name, email, phone")
      .eq("id", user.id)
      .single();

    if (!profile?.is_business_account) {
      throw new Error("Geen zakelijk account");
    }

    const body = await req.json();
    const {
      ride_type,
      pickup_location,
      dropoff_location,
      pickup_time,
      passengers,
      flight_number,
      airport_config_id,
      executive_config_id,
      region,
    } = body;

    let price = 95; // Default minimum
    let rideDropoff = dropoff_location || "";
    let notes = "";

    // Check corporate premium
    const { data: premiumData } = await supabase
      .from("corporate_premium_status")
      .select("is_premium")
      .eq("user_id", user.id)
      .maybeSingle();

    const isPremium = premiumData?.is_premium ?? false;
    let corporateDiscount = 0;

    // Calculate price based on ride type
    if (ride_type === "airport" && airport_config_id) {
      const { data: config } = await supabase
        .from("business_bookings_config")
        .select("*")
        .eq("id", airport_config_id)
        .single();

      if (!config) throw new Error("Luchthaventarief niet gevonden");

      price = config.price;
      rideDropoff = config.name;
      notes = `Luchthaven: ${config.name}`;
      if (flight_number) notes += ` | Vlucht: ${flight_number}`;

      // Premium discount: -5% airport
      if (isPremium) {
        corporateDiscount = price * 0.05;
        price = price * 0.95;
      }
    } else if (ride_type === "executive_half" || ride_type === "executive_full") {
      const configName = ride_type === "executive_half" ? "Halve Dag" : "Volledige Dag";
      const { data: config } = await supabase
        .from("business_bookings_config")
        .select("*")
        .eq("type", "executive_block")
        .eq("name", configName)
        .single();

      if (!config) throw new Error("Dagblok configuratie niet gevonden");

      price = config.price;
      rideDropoff = `Executive ${configName}`;
      notes = `Executive ${configName} (${config.max_hours}u incl.)`;
      if (region) notes += ` | Regio: ${region}`;
    } else {
      // City ride - minimum €95
      price = Math.max(95, price);
      
      // Night surcharge (22:00-06:00)
      const pickupHour = new Date(pickup_time).getHours();
      if (pickupHour >= 22 || pickupHour < 6) {
        if (!isPremium) {
          price = price * 1.25;
          notes = "Nachttoeslag toegepast";
        }
      }
    }

    // Enforce minimum €80
    if (price < 80) {
      throw new Error("Minimumtarief van toepassing. Ritten onder €80 zijn niet beschikbaar.");
    }

    // Create ride
    const { data: ride, error: rideError } = await supabase
      .from("rides")
      .insert({
        customer_id: user.id,
        customer_name: profile.full_name,
        customer_email: profile.email,
        customer_phone: profile.phone,
        pickup_location,
        dropoff_location: rideDropoff,
        pickup_time,
        price: Math.round(price * 100) / 100,
        payment_method: "invoice",
        payment_status: "invoiced",
        ride_type,
        corporate_discount_applied: corporateDiscount,
        flight_number: flight_number || null,
        notes: notes || null,
        status: "pending",
      })
      .select()
      .single();

    if (rideError) throw rideError;

    return new Response(JSON.stringify({ success: true, ride }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
