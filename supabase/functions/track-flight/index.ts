import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface FlightData {
  flight_iata: string;
  flight_status: string;
  departure: {
    airport: string;
    iata: string;
    scheduled: string;
    estimated: string | null;
    actual: string | null;
    delay: number | null;
  };
  arrival: {
    airport: string;
    iata: string;
    scheduled: string;
    estimated: string | null;
    actual: string | null;
    delay: number | null;
  };
  airline: {
    name: string;
    iata: string;
  };
}

interface AviationStackResponse {
  data: FlightData[];
}

interface TrackFlightRequest {
  flight_number: string;
  ride_id?: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get("AVIATIONSTACK_API_KEY");
    if (!apiKey) {
      console.error("AVIATIONSTACK_API_KEY not configured");
      return new Response(
        JSON.stringify({ error: "Flight tracking not configured" }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { flight_number, ride_id }: TrackFlightRequest = await req.json();

    if (!flight_number) {
      return new Response(
        JSON.stringify({ error: "Flight number is required" }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Clean flight number (remove spaces, make uppercase)
    const cleanFlightNumber = flight_number.replace(/\s+/g, '').toUpperCase();
    console.log("Tracking flight:", cleanFlightNumber);

    // Call AviationStack API
    const aviationResponse = await fetch(
      `https://api.aviationstack.com/v1/flights?access_key=${apiKey}&flight_iata=${cleanFlightNumber}`,
      { method: "GET" }
    );

    if (!aviationResponse.ok) {
      const errorText = await aviationResponse.text();
      console.error("AviationStack API error:", aviationResponse.status, errorText);
      return new Response(
        JSON.stringify({ error: "Failed to fetch flight data", details: errorText }),
        { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const aviationData: AviationStackResponse = await aviationResponse.json();
    console.log("AviationStack response received, flights found:", aviationData.data?.length || 0);

    if (!aviationData.data || aviationData.data.length === 0) {
      return new Response(
        JSON.stringify({ 
          error: "Flight not found",
          flight_number: cleanFlightNumber,
          message: "Controleer het vluchtnummer en probeer opnieuw"
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get the most relevant flight (first one, usually the most recent)
    const flight = aviationData.data[0];
    
    const flightInfo = {
      flight_number: cleanFlightNumber,
      flight_status: flight.flight_status,
      airline: flight.airline?.name || "Unknown",
      departure: {
        airport: flight.departure?.airport || "Unknown",
        iata: flight.departure?.iata || "",
        scheduled: flight.departure?.scheduled || null,
        estimated: flight.departure?.estimated || flight.departure?.scheduled || null,
        delay_minutes: flight.departure?.delay || null,
      },
      arrival: {
        airport: flight.arrival?.airport || "Unknown",
        iata: flight.arrival?.iata || "",
        scheduled: flight.arrival?.scheduled || null,
        estimated: flight.arrival?.estimated || flight.arrival?.scheduled || null,
        delay_minutes: flight.arrival?.delay || null,
      },
      is_delayed: (flight.arrival?.delay || 0) > 0,
      delay_minutes: flight.arrival?.delay || 0,
      last_checked: new Date().toISOString(),
    };

    console.log("Flight info processed:", {
      flight: cleanFlightNumber,
      status: flightInfo.flight_status,
      delay: flightInfo.delay_minutes,
    });

    // If ride_id is provided, update the ride with flight info
    if (ride_id) {
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
      const supabase = createClient(supabaseUrl, supabaseServiceKey);

      const { error: updateError } = await supabase
        .from("rides")
        .update({
          flight_number: cleanFlightNumber,
          flight_status: flightInfo.flight_status,
          flight_arrival_scheduled: flightInfo.arrival.scheduled,
          flight_arrival_estimated: flightInfo.arrival.estimated,
          flight_delay_minutes: flightInfo.delay_minutes,
          flight_last_checked: flightInfo.last_checked,
        })
        .eq("id", ride_id);

      if (updateError) {
        console.error("Error updating ride with flight info:", updateError);
      } else {
        console.log("Ride updated with flight info:", ride_id);
      }
    }

    return new Response(
      JSON.stringify(flightInfo),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error("Error tracking flight:", error);
    return new Response(
      JSON.stringify({ error: "Failed to track flight", details: String(error) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
