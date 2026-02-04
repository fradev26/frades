import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface Coordinates {
  lat: number;
  lng: number;
}

interface RouteRequest {
  pickup: Coordinates;
  dropoff: Coordinates;
  stops?: Coordinates[];
}

interface RouteSegment {
  from: string;
  to: string;
  distance_km: number;
  duration_min: number;
}

interface RouteResponse {
  distance_km: number;
  duration_minutes: number;
  segments: RouteSegment[];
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

// Fallback calculation using Haversine
function calculateFallback(coordinates: Coordinates[]): RouteResponse {
  console.log("Using fallback Haversine calculation");
  
  let totalDistance = 0;
  const segments: RouteSegment[] = [];
  
  for (let i = 0; i < coordinates.length - 1; i++) {
    const directDistance = haversineDistance(coordinates[i], coordinates[i + 1]);
    const roadDistance = directDistance * 1.3; // Add 30% for road routing
    const duration = (roadDistance / 50) * 60; // Assume 50 km/h average speed
    
    totalDistance += roadDistance;
    
    const fromLabel = i === 0 ? "pickup" : `stop_${i}`;
    const toLabel = i === coordinates.length - 2 ? "dropoff" : `stop_${i + 1}`;
    
    segments.push({
      from: fromLabel,
      to: toLabel,
      distance_km: Math.round(roadDistance * 10) / 10,
      duration_min: Math.round(duration),
    });
  }
  
  const totalDuration = segments.reduce((sum, seg) => sum + seg.duration_min, 0);
  
  return {
    distance_km: Math.round(totalDistance * 10) / 10,
    duration_minutes: Math.round(totalDuration * 1.2), // Add 20% buffer
    segments,
    is_estimate: true,
  };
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

    const { pickup, dropoff, stops = [] }: RouteRequest = await req.json();
    
    console.log("Calculate route request:", { pickup, dropoff, stops: stops.length });

    // Validate input
    if (!pickup?.lat || !pickup?.lng || !dropoff?.lat || !dropoff?.lng) {
      return new Response(
        JSON.stringify({ error: "Invalid coordinates provided" }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Build coordinates array: [pickup, ...stops, dropoff]
    // OpenRouteService uses [lng, lat] format!
    const coordinates: number[][] = [
      [pickup.lng, pickup.lat],
      ...stops.map(stop => [stop.lng, stop.lat]),
      [dropoff.lng, dropoff.lat],
    ];

    const allCoords: Coordinates[] = [pickup, ...stops, dropoff];

    const apiKey = Deno.env.get("OPENROUTESERVICE_API_KEY");
    
    if (!apiKey) {
      console.warn("OPENROUTESERVICE_API_KEY not set, using fallback calculation");
      const fallbackResult = calculateFallback(allCoords);
      return new Response(
        JSON.stringify(fallbackResult),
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
          coordinates,
          units: "km",
        }),
      }
    );

    if (!orsResponse.ok) {
      const errorText = await orsResponse.text();
      console.error("OpenRouteService API error:", orsResponse.status, errorText);
      
      // Fallback to Haversine calculation
      const fallbackResult = calculateFallback(allCoords);
      return new Response(
        JSON.stringify(fallbackResult),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const orsData = await orsResponse.json();
    console.log("OpenRouteService response received");

    // Parse the response
    const route = orsData.routes?.[0];
    if (!route) {
      console.error("No route found in ORS response");
      const fallbackResult = calculateFallback(allCoords);
      return new Response(
        JSON.stringify(fallbackResult),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Extract segments from the route
    const segments: RouteSegment[] = [];
    const routeSegments = route.segments || [];
    
    for (let i = 0; i < routeSegments.length; i++) {
      const seg = routeSegments[i];
      const fromLabel = i === 0 ? "pickup" : `stop_${i}`;
      const toLabel = i === routeSegments.length - 1 ? "dropoff" : `stop_${i + 1}`;
      
      // ORS returns distance in meters when units=km is set for the request
      // But the response still uses meters, so we need to convert
      const distanceKm = seg.distance > 1000 
        ? Math.round((seg.distance / 1000) * 10) / 10 
        : Math.round(seg.distance * 10) / 10;
      
      segments.push({
        from: fromLabel,
        to: toLabel,
        distance_km: distanceKm,
        duration_min: Math.round(seg.duration / 60), // Convert seconds to minutes
      });
    }

    // ORS summary distance might be in meters or km depending on version
    const summaryDistance = route.summary.distance;
    const distanceKm = summaryDistance > 1000 
      ? Math.round((summaryDistance / 1000) * 10) / 10
      : Math.round(summaryDistance * 10) / 10;

    const result: RouteResponse = {
      distance_km: distanceKm,
      duration_minutes: Math.round(route.summary.duration / 60),
      segments,
      is_estimate: false,
    };

    console.log("Route calculated:", result);

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error("Error calculating route:", error);
    return new Response(
      JSON.stringify({ error: "Failed to calculate route", details: String(error) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
