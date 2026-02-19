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
      airport_direction, // "to" or "from"
      pickup_lat,
      pickup_lng,
      dropoff_lat,
      dropoff_lng,
      estimated_distance_km,
      estimated_duration_minutes,
      calculated_price,
      // Hourly booking fields
      hourly_hours,
      hourly_price,
      // Complex ride fields
      stops,
      is_return_trip,
      return_wait_minutes,
      return_wait_cost,
      special_notes,
    } = body;

    let price = 95; // Default minimum
    let rideDropoff = dropoff_location || "";
    let notes = special_notes || "";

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

      const isPickup = airport_direction === "from";
      rideDropoff = config.name;
      notes = `Luchthaven: ${config.name} (${isPickup ? "ophalen" : "afzetten"})`;
      if (flight_number) notes += ` | Vlucht: ${flight_number}`;

      // Use server-calculated price (includes zone positioning) if available
      if (calculated_price && calculated_price >= 80) {
        price = calculated_price;
        // Calculate discount for record keeping
        let baseAirportPrice = config.price;
        if (isPickup) baseAirportPrice = baseAirportPrice * 2.25;
        if (isPremium) {
          corporateDiscount = baseAirportPrice * 0.05;
        }
      } else {
        // Fallback: calculate without zone positioning
        price = config.price;
        if (isPickup) {
          price = price * 2.25;
        }
        if (isPremium) {
          corporateDiscount = price * 0.05;
          price = price * 0.95;
        }
      }
    } else if (ride_type === "hourly") {
      if (!hourly_hours || !hourly_price) throw new Error("Kies een tijdsblok");
      price = hourly_price;
      rideDropoff = `Chauffeur ${hourly_hours} uur`;
      notes = `Per uur: ${hourly_hours}u boekingsblok (extra uren à €85/u)`;
      if (region) notes += ` | Regio: ${region}`;
    } else {
      // Standard or complex ride - use server-calculated price if available
      if (calculated_price && calculated_price >= 80) {
        price = calculated_price;
      } else {
        price = Math.max(80, price);
      }
      
      // Build notes for complex rides
      if (ride_type === "complex") {
        const parts = [];
        if (is_return_trip) {
          parts.push(`Retourrit (${return_wait_minutes || 15} min wacht)`);
          if (return_wait_cost && return_wait_cost > 0) {
            parts.push(`Retour wachtkosten: €${return_wait_cost}`);
          }
        }
        if (stops && stops.length > 0) parts.push(`${stops.length} tussenstop(s)`);
        const totalWait = stops?.reduce((sum: number, s: any) => sum + (s.wait_minutes || 0), 0) || 0;
        if (totalWait > 0) parts.push(`${totalWait} min wachttijd stops`);
        if (parts.length > 0) {
          notes = notes ? `${notes} | ${parts.join(" • ")}` : parts.join(" • ");
        }
      }

      // Night surcharge (22:00-06:00) - only if no server price was provided
      if (!calculated_price) {
        const pickupHour = new Date(pickup_time).getHours();
        if (pickupHour >= 22 || pickupHour < 6) {
          if (!isPremium) {
            price = price * 1.25;
            notes = notes ? `${notes} | Nachttoeslag` : "Nachttoeslag toegepast";
          }
        }
      }
    }

    // Enforce minimum €80
    if (price < 80) {
      throw new Error("Minimumtarief van toepassing. Ritten onder €80 zijn niet beschikbaar.");
    }

    // Determine estimated duration for calendar entry
    let estDurationMinutes = estimated_duration_minutes || null;
    if (!estDurationMinutes) {
      // Fallback durations by ride type
      if (ride_type === "hourly") estDurationMinutes = (hourly_hours || 2) * 60;
      else if (ride_type === "airport") estDurationMinutes = 90; // 1.5h default
      else estDurationMinutes = 60; // 1h default for standard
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
        pickup_lat: pickup_lat || null,
        pickup_lng: pickup_lng || null,
        dropoff_lat: dropoff_lat || null,
        dropoff_lng: dropoff_lng || null,
        estimated_distance_km: estimated_distance_km || null,
        estimated_duration_minutes: estDurationMinutes,
        stops: ride_type === "complex" && stops ? stops : [],
      })
      .select()
      .single();

    if (rideError) throw rideError;

    // Create calendar entry for planning reservation
    const bufferMinutes = 15;
    const startTime = new Date(pickup_time);
    const endTime = new Date(startTime.getTime() + (estDurationMinutes + bufferMinutes) * 60 * 1000);

    // Find an available vehicle to assign the calendar slot
    const { data: vehicles } = await supabase
      .from("vehicles")
      .select("id")
      .eq("status", "available")
      .limit(1);

    if (vehicles && vehicles.length > 0) {
      await supabase
        .from("calendar_entries")
        .insert({
          ride_id: ride.id,
          vehicle_id: vehicles[0].id,
          start_time: startTime.toISOString(),
          end_time: endTime.toISOString(),
          buffer_minutes: bufferMinutes,
          entry_type: "ride",
          notes: `Zakelijk: ${pickup_location} → ${rideDropoff}`,
        });
    }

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
