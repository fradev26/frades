import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface Coordinates {
  lat: number;
  lng: number;
}

interface TravelTimeRequest {
  from: Coordinates;
  to: Coordinates;
  buffer_minutes?: number;
  pickup_time?: string; // ISO string to calculate rush hour
}

interface TravelTimeResponse {
  distance_km: number;
  duration_minutes: number;
  duration_with_traffic: number;
  buffer_minutes: number;
  total_minutes: number;
  is_estimate: boolean;
  traffic_multiplier: number;
  is_rush_hour: boolean;
}

// Haversine formula for fallback distance calculation
function haversineDistance(coord1: Coordinates, coord2: Coordinates): number {
  const R = 6371; // Earth's radius in km
  const dLat = (coord2.lat - coord1.lat) * Math.PI / 180;
  const dLon = (coord2.lng - coord1.lng) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(coord1.lat * Math.PI / 180) * Math.cos(coord2.lat * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Check if time is during rush hour (7-9 AM or 4-7 PM on weekdays)
function isRushHour(date: Date): boolean {
  const day = date.getDay();
  const hour = date.getHours();
  
  // Skip weekends
  if (day === 0 || day === 6) return false;
  
  // Morning rush: 7-9 AM
  if (hour >= 7 && hour < 9) return true;
  
  // Evening rush: 4-7 PM
  if (hour >= 16 && hour < 19) return true;
  
  return false;
}

// Get traffic multiplier based on time
function getTrafficMultiplier(date: Date): number {
  if (isRushHour(date)) {
    return 1.35; // Add 35% for rush hour traffic
  }
  // Normal traffic buffer of 15%
  return 1.15;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    
    if (claimsError || !claimsData?.claims) {
      console.error("Authentication failed:", claimsError);
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Authenticated user:", claimsData.claims.sub);

    const { from, to, buffer_minutes = 15, pickup_time }: TravelTimeRequest = await req.json();
    
    console.log("Calculate travel time request:", { from, to, buffer_minutes, pickup_time });

    // Validate input
    if (!from?.lat || !from?.lng || !to?.lat || !to?.lng) {
      return new Response(
        JSON.stringify({ error: "Invalid coordinates provided" }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Determine traffic conditions based on pickup time
    const checkTime = pickup_time ? new Date(pickup_time) : new Date();
    const rushHour = isRushHour(checkTime);
    const trafficMultiplier = getTrafficMultiplier(checkTime);

    const apiKey = Deno.env.get("OPENROUTESERVICE_API_KEY");
    
    // Fallback calculation
    const calculateFallback = (): TravelTimeResponse => {
      const directDistance = haversineDistance(from, to);
      const roadDistance = directDistance * 1.3; // Add 30% for road routing
      const baseDuration = Math.round((roadDistance / 50) * 60); // 50 km/h average
      const durationWithTraffic = Math.round(baseDuration * trafficMultiplier);
      
      return {
        distance_km: Math.round(roadDistance * 10) / 10,
        duration_minutes: baseDuration,
        duration_with_traffic: durationWithTraffic,
        buffer_minutes,
        total_minutes: durationWithTraffic + buffer_minutes,
        is_estimate: true,
        traffic_multiplier: trafficMultiplier,
        is_rush_hour: rushHour,
      };
    };

    if (!apiKey) {
      console.warn("OPENROUTESERVICE_API_KEY not set, using fallback calculation");
      return new Response(
        JSON.stringify(calculateFallback()),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Call OpenRouteService Directions API
    const orsResponse = await fetch(
      "https://api.openrouteservice.org/v2/directions/driving-car",
      {
        method: "POST",
        headers: {
          "Authorization": apiKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          coordinates: [
            [from.lng, from.lat],
            [to.lng, to.lat],
          ],
          units: "km",
        }),
      }
    );

    if (!orsResponse.ok) {
      const errorText = await orsResponse.text();
      console.error("OpenRouteService API error:", orsResponse.status, errorText);
      return new Response(
        JSON.stringify(calculateFallback()),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const orsData = await orsResponse.json();
    const route = orsData.routes?.[0];
    
    if (!route) {
      console.error("No route found in ORS response");
      return new Response(
        JSON.stringify(calculateFallback()),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // ORS returns distance in meters
    const summaryDistance = route.summary.distance;
    const distance_km = summaryDistance > 1000 
      ? Math.round((summaryDistance / 1000) * 10) / 10
      : Math.round(summaryDistance * 10) / 10;
    const duration_minutes = Math.round(route.summary.duration / 60);
    
    // Apply traffic multiplier
    const durationWithTraffic = Math.round(duration_minutes * trafficMultiplier);

    const result: TravelTimeResponse = {
      distance_km,
      duration_minutes,
      duration_with_traffic: durationWithTraffic,
      buffer_minutes,
      total_minutes: durationWithTraffic + buffer_minutes,
      is_estimate: false,
      traffic_multiplier: trafficMultiplier,
      is_rush_hour: rushHour,
    };

    console.log("Travel time calculated:", result);

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error("Error calculating travel time:", error);
    return new Response(
      JSON.stringify({ error: "Failed to calculate travel time", details: String(error) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
