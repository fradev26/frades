import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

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
}

interface TravelTimeResponse {
  distance_km: number;
  duration_minutes: number;
  buffer_minutes: number;
  total_minutes: number;
  is_estimate: boolean;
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

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { from, to, buffer_minutes = 15 }: TravelTimeRequest = await req.json();
    
    console.log("Calculate travel time request:", { from, to, buffer_minutes });

    // Validate input
    if (!from?.lat || !from?.lng || !to?.lat || !to?.lng) {
      return new Response(
        JSON.stringify({ error: "Invalid coordinates provided" }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const apiKey = Deno.env.get("OPENROUTESERVICE_API_KEY");
    
    // Fallback calculation
    const calculateFallback = (): TravelTimeResponse => {
      const directDistance = haversineDistance(from, to);
      const roadDistance = directDistance * 1.3; // Add 30% for road routing
      const duration = Math.round((roadDistance / 50) * 60 * 1.2); // 50 km/h + 20% buffer
      
      return {
        distance_km: Math.round(roadDistance * 10) / 10,
        duration_minutes: duration,
        buffer_minutes,
        total_minutes: duration + buffer_minutes,
        is_estimate: true,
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

    const result: TravelTimeResponse = {
      distance_km,
      duration_minutes,
      buffer_minutes,
      total_minutes: duration_minutes + buffer_minutes,
      is_estimate: false,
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
